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
  private async callClassificationAPI(
    questionText: string,
    options: any,
    topics: Topic[]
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
          topics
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

    return await this.callClassificationAPI(questionText, options, topics);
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
        
        // Add delay between questions to avoid overwhelming the Edge Function
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`Error classifying question ${question.id}:`, error);
        console.log(`Skipping question ${i + 1}/${questions.length} due to error, continuing with next question...`);
        
        // Continue to next question instead of stopping the entire batch
        continue;
      }
    }
    
    console.log(`Batch classification completed. Successfully classified ${results.length}/${questions.length} questions.`);
    return results;
  }
}

export const geminiService = new GeminiService();