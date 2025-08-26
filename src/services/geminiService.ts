interface Topic {
  id: string;
  name: string;
  description: string | null;
  chapter_name: string;
  unit_name: string;
  subject_name: string;
}

interface ClassificationResult {
  topicId: string;
  confidence: number;
  reasoning: string;
}

export class GeminiService {
  private geminiApiKeys = [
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
  
  private currentKeyIndex = 0;

  private getNextApiKey(): string {
    const key = this.geminiApiKeys[this.currentKeyIndex];
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.geminiApiKeys.length;
    return key;
  }

  private async callClassificationAPI(
    questionText: string,
    options: any,
    topics: Topic[],
    geminiApiKey: string
  ): Promise<ClassificationResult> {
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/classify-question`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          questionText,
          options,
          topics,
          geminiApiKey
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(result.message || 'Classification API error');
      }

      return {
        topicId: result.topicId,
        confidence: result.confidence || 0.8,
        reasoning: result.reasoning || 'AI classification'
      };
    } catch (error) {
      console.error('Error calling classification API:', error);
      throw error;
    }
  }

  async classifyQuestion(
    questionText: string, 
    options: any, 
    topics: Topic[]
  ): Promise<ClassificationResult> {
    if (!topics || topics.length === 0) {
      throw new Error('No topics available for classification');
    }

    // Try each API key until one works
    let lastError: Error | null = null;
    const maxRetries = this.geminiApiKeys.length;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const apiKey = this.getNextApiKey();
      
      try {
        console.log(`Attempting classification with API key ${attempt + 1}/${maxRetries}`);
        const result = await this.callClassificationAPI(questionText, options, topics, apiKey);
        console.log(`Successfully classified with API key ${attempt + 1}`);
        return result;
      } catch (error) {
        console.warn(`API key ${attempt + 1} failed:`, error.message);
        console.log(`Skipping API key ${attempt + 1}, trying next key...`);
        lastError = error;
        
        // Add delay before trying next key to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
    
    // If all keys failed for this question, throw error to skip this question
    throw new Error(`All ${maxRetries} API keys exhausted for this question. Last error: ${lastError?.message || 'Unknown error'}`);
  }

  async batchClassifyQuestions(
    questions: Array<{id: string, question_statement: string, options: any}>,
    topics: Topic[]
  ): Promise<Array<{questionId: string, classification: ClassificationResult}>> {
    const results = [];
    
    if (!topics || topics.length === 0) {
      throw new Error('No topics available for classification');
    }
    
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      
      try {
        console.log(`Classifying question ${i + 1}/${questions.length}`);
        
        const classification = await this.classifyQuestion(
          question.question_statement,
          question.options,
          topics
        );
        
        results.push({
          questionId: question.id,
          classification
        });
        
        console.log(`Successfully classified question ${i + 1}/${questions.length}`);
        
        // Add delay between questions to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`Error classifying question ${question.id}:`, error);
        console.log(`Skipping question ${i + 1}/${questions.length} due to API limits, continuing with next question...`);
        
        // Continue to next question instead of stopping the entire batch
        continue;
      }
    }
    
    console.log(`Batch classification completed. Successfully classified ${results.length}/${questions.length} questions.`);
    return results;
  }
}

export const geminiService = new GeminiService();