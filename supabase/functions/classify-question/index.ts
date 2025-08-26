import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface Topic {
  id: string;
  name: string;
  description: string | null;
  chapter_name: string;
  unit_name: string;
  subject_name: string;
}

interface ClassificationRequest {
  questionText: string;
  options: any;
  topics: Topic[];
}

// Move API keys to Edge Function for centralized management
const geminiApiKeys = [
  'AIzaSyBGs6lGKZbq9WhuqYH2O9rh6QHWARQMPOQ',
  'AIzaSyAAk-o1ZQIxHos0ixXdm59qt8jOOEsc_0M',
  'AIzaSyBZcxKcFkMLUBXtYRp5UHoXwGB5mQ1MJVI',
  'AIzaSyDc60zrn69_ofEXMdU4gCOT5QUphrPgiBM',
  'AIzaSyAmh6oy770fHumwmpE7_tyT1cjwiV4jtcA',
  'AIzaSyAIb8_yMe4eBJi0zM-ltIr36VpbIYBrduE',
  'AIzaSyDtYCBEUhsJQoOYtT8AUOHGlicNYyyvdZw',
  'AIzaSyD4C7drU0i3yg9vCx_UyN1kgYaNWnV3K4E',
  'AIzaSyCLaG3KK6BpziM1Uj57Ja9GfnOnqi1o4s8',
  'AIzaSyBHBIe0n4-7tCjfPsRVgNYgUQOznFHfMHw'
];

let currentKeyIndex = 0;

function getNextApiKey(): string {
  const key = geminiApiKeys[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % geminiApiKeys.length;
  return key;
}

async function callGeminiAPI(prompt: string, apiKey: string): Promise<any> {
  const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    })
  })

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`)
  }

  return await response.json()
}

async function classifyWithRetry(prompt: string, topics: Topic[]): Promise<any> {
  let lastError: Error | null = null;
  const maxRetries = geminiApiKeys.length;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const apiKey = getNextApiKey();
    
    try {
      console.log(`Attempting classification with API key ${attempt + 1}/${maxRetries}`);
      const data = await callGeminiAPI(prompt, apiKey);
      console.log(`Successfully classified with API key ${attempt + 1}`);
      
      const geminiResponse = data.candidates[0]?.content?.parts[0]?.text || ''
      
      // Extract JSON from response
      const jsonMatch = geminiResponse.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No valid JSON response from Gemini')
      }
      
      const result = JSON.parse(jsonMatch[0])
      
      // Find the topic ID by name
      const matchingTopic = topics.find(t => t.name === result.topicName)
      if (!matchingTopic) {
        // Fallback to first topic with low confidence
        return {
          topicId: topics[0]?.id || '',
          confidence: 0.3,
          reasoning: `Topic "${result.topicName}" not found, using fallback`
        }
      }
      
      return {
        topicId: matchingTopic.id,
        confidence: result.confidence || 0.8,
        reasoning: result.reasoning || 'AI classification'
      }
      
    } catch (error) {
      console.warn(`API key ${attempt + 1} failed:`, error.message);
      lastError = error;
      
      // If it's a rate limit error (429), wait before trying next key
      if (error.message.includes('429')) {
        console.log(`Rate limit hit, waiting before trying next key...`);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }
  
  // If all keys failed, throw the last error
  throw new Error(`All ${maxRetries} API keys exhausted. Last error: ${lastError?.message || 'Unknown error'}`);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { questionText, options, topics }: ClassificationRequest = await req.json()

    // Group topics by subject for better organization
    const topicsBySubject = topics.reduce((acc, topic) => {
      if (!acc[topic.subject_name]) {
        acc[topic.subject_name] = {};
      }
      if (!acc[topic.subject_name][topic.unit_name]) {
        acc[topic.subject_name][topic.unit_name] = {};
      }
      if (!acc[topic.subject_name][topic.unit_name][topic.chapter_name]) {
        acc[topic.subject_name][topic.unit_name][topic.chapter_name] = [];
      }
      acc[topic.subject_name][topic.unit_name][topic.chapter_name].push(topic);
      return acc;
    }, {} as Record<string, Record<string, Record<string, Topic[]>>>);

    // Create hierarchical topic list
    let hierarchicalTopicsList = '';
    Object.entries(topicsBySubject).forEach(([subject, units]) => {
      hierarchicalTopicsList += `\n**SUBJECT: ${subject}**\n`;
      Object.entries(units).forEach(([unit, chapters]) => {
        hierarchicalTopicsList += `  UNIT: ${unit}\n`;
        Object.entries(chapters).forEach(([chapter, chapterTopics]) => {
          hierarchicalTopicsList += `    CHAPTER: ${chapter}\n`;
          chapterTopics.forEach(topic => {
            hierarchicalTopicsList += `      - TOPIC: ${topic.name}${topic.description ? ` (${topic.description})` : ''}\n`;
          });
        });
      });
    });
    
    const prompt = `You are an expert AI assistant that classifies educational questions into the most appropriate topic using a hierarchical approach.

QUESTION TO CLASSIFY:
"${questionText}"

OPTIONS: ${JSON.stringify(options)}

AVAILABLE TOPICS (Organized Hierarchically):
${hierarchicalTopicsList}

CLASSIFICATION INSTRUCTIONS:
1. First, identify which SUBJECT this question belongs to based on the core knowledge domain
2. Then, identify the most relevant UNIT within that subject
3. Next, identify the most specific CHAPTER within that unit
4. Finally, select the most precise TOPIC within that chapter

IMPORTANT GUIDELINES:
- Choose the MOST SPECIFIC and RELEVANT topic, not just the first one that seems related
- Consider the exact knowledge/skill being tested in the question
- The topic should directly relate to what a student needs to know to answer this question
- If multiple topics seem relevant, choose the one that is most central to the question's core concept

Respond in the following JSON format:
{
  "topicName": "exact topic name from the list above",
  "confidence": 0.95,
  "reasoning": "Brief explanation of why this specific topic was chosen, including the hierarchical path (Subject -> Unit -> Chapter -> Topic)"
}

Only respond with valid JSON. Choose the most appropriate topic from the hierarchical list provided.`

    const result = await classifyWithRetry(prompt, topics);
    
    return new Response(
      JSON.stringify(result),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )

  } catch (error) {
    console.error('Classification error:', error)
    
    return new Response(
      JSON.stringify({
        error: 'Classification failed',
        message: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})