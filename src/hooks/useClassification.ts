import { useState, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { GeminiService } from '../services/geminiService';
import { WeightageService } from '../services/weightageService';

export interface Question {
  id: string;
  question_statement: string;
  options?: string[];
  year?: number;
  slot?: string;
  part?: string;
  correct_marks?: number;
  incorrect_marks?: number;
  skipped_marks?: number;
  partial_marks?: number;
  time_minutes?: number;
  answer?: string;
  solution?: string;
  course_id: string;
}

export interface Topic {
  id: string;
  name: string;
  chapter_id: string;
  chapter_name: string;
  unit_id: string;
  unit_name: string;
  subject_id: string;
  subject_name: string;
}

export interface Classification {
  questionId: string;
  topicId: string;
  chapterId: string;
  confidence: number;
}

export interface ClassificationStats {
  totalQuestions: number;
  availableTopics: number;
  processed: number;
  successfullyClassified: number;
}

export interface ClassificationProgress {
  stats: ClassificationStats;
  isRunning: boolean;
  currentQuestion: number;
  totalQuestions: number;
  status: 'idle' | 'loading' | 'success' | 'error';
  error?: string;
}

export const useClassification = () => {
  const [progress, setProgress] = useState<ClassificationProgress>({
    stats: {
      totalQuestions: 0,
      availableTopics: 0,
      processed: 0,
      successfullyClassified: 0
    },
    isRunning: false,
    currentQuestion: 0,
    totalQuestions: 0,
    status: 'idle'
  });

  const isRunningRef = useRef(false);
  const geminiService = new GeminiService();
  const weightageService = new WeightageService();

  const loadStats = useCallback(async (courseId: string) => {
    try {
      console.log('Loading stats for course:', courseId);
      
      // Get total questions for the course
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id')
        .eq('course_id', courseId);

      if (questionsError) throw questionsError;
      console.log('Total questions found:', questions?.length || 0);

      // Get available topics for the course through the hierarchy
      const { data: topics, error: topicsError } = await supabase
        .from('subjects')
        .select(`
          id,
          units!inner(
            id,
            chapters!inner(
              id,
              topics(id)
            )
          )
        `)
        .eq('course_id', courseId);

      if (topicsError) throw topicsError;
      
      // Flatten topics from the hierarchy
      const allTopics = topics?.flatMap(subject => 
        subject.units.flatMap(unit => 
          unit.chapters.flatMap(chapter => 
            chapter.topics
          )
        )
      ) || [];
      
      console.log('Available topics found:', allTopics.length);

      // Get processed questions (those in questions_topic_wise)
      const { data: processed, error: processedError } = await supabase
        .from('questions_topic_wise')
        .select('question_id', { count: 'exact' })
        .in('question_id', (questions || []).map(q => q.id))
        .limit(1);

      if (processedError) throw processedError;
      console.log('Processed questions found:', processed?.length || 0);

      // Get successfully classified questions (those with valid topic assignments)
      const { data: classified, error: classifiedError } = await supabase
        .from('questions_topic_wise')
        .select('question_id', { count: 'exact' })
        .in('question_id', (questions || []).map(q => q.id))
        .not('topic_id', 'is', null)
        .limit(1);

      if (classifiedError) throw classifiedError;
      console.log('Successfully classified questions found:', classified?.length || 0);

      setProgress(prev => ({
        ...prev,
        stats: {
          totalQuestions: questions?.length || 0,
          availableTopics: allTopics.length,
          processed: processed?.length || 0,
          successfullyClassified: classified?.length || 0
        }
      }));

    } catch (error) {
      console.error('Error loading stats:', error);
      setProgress(prev => ({
        ...prev,
        stats: {
          totalQuestions: 0,
          availableTopics: 0,
          processed: 0,
          successfullyClassified: 0
        }
      }));
    }
  }, []);

  const getQuestionsForClassification = async (courseId: string): Promise<Question[]> => {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('course_id', courseId);

    if (error) throw error;
    return data || [];
  };

  const getTopicsWithHierarchy = async (courseId: string): Promise<Topic[]> => {
    const { data, error } = await supabase
      .from('topics')
      .select(`
        id,
        name,
        chapter_id,
        chapters!inner(
          id,
          name,
          unit_id,
          units!inner(
            id,
            name,
            subject_id,
            subjects!inner(
              id,
              name,
              course_id
            )
          )
        )
      `)
      .eq('chapters.units.subjects.course_id', courseId);

    if (error) throw error;

    return (data || []).map(topic => ({
      id: topic.id,
      name: topic.name,
      chapter_id: topic.chapter_id,
      chapter_name: topic.chapters.name,
      unit_id: topic.chapters.unit_id,
      unit_name: topic.chapters.units.name,
      subject_id: topic.chapters.units.subject_id,
      subject_name: topic.chapters.units.subjects.name
    }));
  };

  const startClassification = async (courseId: string) => {
    try {
      isRunningRef.current = true;
      setProgress(prev => ({
        ...prev,
        isRunning: true,
        currentQuestion: 0,
        totalQuestions: 0,
        status: 'loading'
      }));

      // Get questions and topics
      const questions = await getQuestionsForClassification(courseId);
      const topics = await getTopicsWithHierarchy(courseId);

      if (questions.length === 0) {
        throw new Error('No questions found for classification');
      }

      if (topics.length === 0) {
        throw new Error('No topics found for this course');
      }

      setProgress(prev => ({
        ...prev,
        totalQuestions: questions.length
      }));

      // Create questions map for efficient lookup
      const questionsMap = new Map(questions.map(q => [q.id, q]));

      // Classify questions in batches
      const batchSize = 5;
      const allClassifications: Classification[] = [];

      for (let i = 0; i < questions.length && isRunningRef.current; i += batchSize) {
        const batch = questions.slice(i, i + batchSize);
        
        setProgress(prev => ({
          ...prev,
          currentQuestion: i + 1
        }));

        try {
          const batchResults = await geminiService.batchClassifyQuestions(batch, topics);
          
          if (batchResults.length === 0) {
            console.log(`No questions were successfully classified in this batch, continuing...`);
            continue;
          }
          
          // Convert results to classifications
          const batchClassifications = batchResults.map(result => ({
            questionId: result.questionId,
            topicId: result.classification.topicId,
            chapterId: topics.find(t => t.id === result.classification.topicId)?.chapter_id || '',
            confidence: result.classification.confidence
          }));

          allClassifications.push(...batchClassifications);
        } catch (error) {
          console.error(`Error classifying batch ${Math.floor(i / batchSize) + 1}:`, error);
          // Continue with next batch instead of failing completely
        }

        // Small delay between batches to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (!isRunningRef.current) {
        setProgress(prev => ({
          ...prev,
          isRunning: false,
          status: 'idle'
        }));
        return;
      }

      if (allClassifications.length === 0) {
        throw new Error('No questions were successfully classified');
      }

      // Save classifications to database
      const classificationsToInsert = allClassifications.map(c => {
        const question = questionsMap.get(c.questionId);
        const topic = topics.find(t => t.id === c.topicId);
        return {
          question_id: c.questionId,
          topic_id: c.topicId,
          topic_name: topic?.name || '',
          is_primary: true,
          confidence_score: c.confidence,
          question_statement: question?.question_statement || '',
          options: question?.options || null,
          year: question?.year || null,
          slot: question?.slot || null,
          part: question?.part || null,
          correct_marks: question?.correct_marks || null,
          incorrect_marks: question?.incorrect_marks || null,
          skipped_marks: question?.skipped_marks || null,
          partial_marks: question?.partial_marks || null,
          time_minutes: question?.time_minutes || null,
          answer: question?.answer || null,
          solution: question?.solution || null,
          question_type: 'MCQ'
        };
      });

      const chapterClassificationsToInsert = allClassifications.map(c => {
        const question = questionsMap.get(c.questionId);
        const topic = topics.find(t => t.id === c.topicId);
        return {
          question_id: c.questionId,
          chapter_id: c.chapterId,
          chapter_name: topic?.chapter_name || '',
          confidence_score: c.confidence,
          question_statement: question?.question_statement || '',
          options: question?.options || null,
          year: question?.year || null,
          slot: question?.slot || null,
          part: question?.part || null,
          correct_marks: question?.correct_marks || null,
          incorrect_marks: question?.incorrect_marks || null,
          skipped_marks: question?.skipped_marks || null,
          partial_marks: question?.partial_marks || null,
          time_minutes: question?.time_minutes || null,
          answer: question?.answer || null,
          solution: question?.solution || null
        };
      });

      // Clear existing classifications
      await supabase
        .from('questions_topic_wise')
        .delete()
        .in('question_id', questions.map(q => q.id));

      await supabase
        .from('questions_chapter_wise')
        .delete()
        .in('question_id', questions.map(q => q.id));

      // Insert new classifications
      const { error: topicError } = await supabase
        .from('questions_topic_wise')
        .insert(classificationsToInsert);

      if (topicError) throw topicError;

      const { error: chapterError } = await supabase
        .from('questions_chapter_wise')
        .insert(chapterClassificationsToInsert);

      if (chapterError) throw chapterError;

      // Calculate and update topic weightage
      await weightageService.calculateTopicWeightage(courseId);

      // Reload stats
      await loadStats(courseId);

      setProgress(prev => ({
        ...prev,
        isRunning: false,
        currentQuestion: questions.length,
        status: 'success'
      }));

    } catch (error) {
      console.error('Classification error:', error);
      setProgress(prev => ({
        ...prev,
        isRunning: false,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }));
      throw error;
    } finally {
      isRunningRef.current = false;
    }
  };

  const stopClassification = () => {
    isRunningRef.current = false;
    setProgress(prev => ({
      ...prev,
      isRunning: false,
      status: 'idle'
    }));
  };

  const resetClassification = async (courseId: string) => {
    try {
      setProgress(prev => ({
        ...prev,
        status: 'loading'
      }));

      // Get all questions for this course
      const { data: questions, error: questionsError } = await supabase
        .from('questions')
        .select('id')
        .eq('course_id', courseId);

      if (questionsError) throw questionsError;

      if (questions && questions.length > 0) {
        // Clear existing classifications
        await supabase
          .from('questions_topic_wise')
          .delete()
          .in('question_id', questions.map(q => q.id));

        await supabase
          .from('questions_chapter_wise')
          .delete()
          .in('question_id', questions.map(q => q.id));

        // Reset topic weightage
        await supabase
          .from('topics')
          .update({ weightage: null })
          .in('chapter_id', 
            await supabase
              .from('chapters')
              .select('id')
              .eq('course_id', courseId)
              .then(({ data }) => data?.map(c => c.id) || [])
          );
      }

      // Reload stats
      await loadStats(courseId);

      setProgress(prev => ({
        ...prev,
        currentQuestion: 0,
        totalQuestions: 0,
        status: 'idle'
      }));

    } catch (error) {
      console.error('Reset error:', error);
      setProgress(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'Reset failed'
      }));
    }
  };

  return {
    progress,
    loadStats,
    startClassification,
    stopClassification,
    resetClassification
  };
};