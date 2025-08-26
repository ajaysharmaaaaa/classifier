import { supabase } from '../lib/supabase';

export class WeightageService {
  /**
   * Calculate and update weightage for all topics in a course
   */
  async calculateTopicWeightage(courseId: string): Promise<void> {
    try {
      // Get total questions for the course
      const { count: totalQuestions } = await supabase
        .from('questions')
        .select('*', { count: 'exact', head: true })
        .eq('course_id', courseId);

      if (!totalQuestions || totalQuestions === 0) {
        console.log('No questions found for course:', courseId);
        return;
      }

      // Get all topics for the course through the hierarchy
      const { data: subjects } = await supabase
        .from('subjects')
        .select('id')
        .eq('course_id', courseId);

      const subjectIds = subjects?.map(s => s.id) || [];
      
      if (subjectIds.length === 0) {
        console.log('No subjects found for course:', courseId);
        return;
      }

      const { data: units } = await supabase
        .from('units')
        .select('id')
        .in('subject_id', subjectIds);

      const unitIds = units?.map(u => u.id) || [];
      
      if (unitIds.length === 0) {
        console.log('No units found for course:', courseId);
        return;
      }

      const { data: chapters } = await supabase
        .from('chapters')
        .select('id')
        .in('unit_id', unitIds);

      const chapterIds = chapters?.map(c => c.id) || [];
      
      if (chapterIds.length === 0) {
        console.log('No chapters found for course:', courseId);
        return;
      }

      const { data: topics } = await supabase
        .from('topics')
        .select('id, name')
        .in('chapter_id', chapterIds);

      if (!topics || topics.length === 0) {
        console.log('No topics found for course:', courseId);
        return;
      }

      // Calculate weightage for each topic
      const weightageUpdates = [];

      for (const topic of topics) {
        // Count questions for this topic
        const { count: topicQuestions } = await supabase
          .from('questions_topic_wise')
          .select('*', { count: 'exact', head: true })
          .eq('topic_id', topic.id);

        const questionCount = topicQuestions || 0;
        const weightage = totalQuestions > 0 ? (questionCount / totalQuestions) * 100 : 0;

        weightageUpdates.push({
          id: topic.id,
          weightage: Math.round(weightage * 100) / 100 // Round to 2 decimal places
        });
      }

      // Update all topics with their calculated weightage
      for (const update of weightageUpdates) {
        const { error } = await supabase
          .from('topics')
          .update({ weightage: update.weightage })
          .eq('id', update.id);

        if (error) {
          console.error(`Error updating weightage for topic ${update.id}:`, error);
        }
      }

      console.log(`Successfully updated weightage for ${weightageUpdates.length} topics in course ${courseId}`);
      
    } catch (error) {
      console.error('Error calculating topic weightage:', error);
      throw error;
    }
  }

  /**
   * Get topics with their weightage for a course
   */
  async getTopicsWithWeightage(courseId: string) {
    try {
      // Get all topics for the course through the hierarchy
      const { data: subjects } = await supabase
        .from('subjects')
        .select('id')
        .eq('course_id', courseId);

      const subjectIds = subjects?.map(s => s.id) || [];
      
      if (subjectIds.length === 0) {
        return [];
      }

      const { data: units } = await supabase
        .from('units')
        .select('id')
        .in('subject_id', subjectIds);

      const unitIds = units?.map(u => u.id) || [];
      
      if (unitIds.length === 0) {
        return [];
      }

      const { data: chapters } = await supabase
        .from('chapters')
        .select('id, name')
        .in('unit_id', unitIds);

      const chapterIds = chapters?.map(c => c.id) || [];
      
      if (chapterIds.length === 0) {
        return [];
      }

      const { data: topics } = await supabase
        .from('topics')
        .select(`
          id,
          name,
          description,
          weightage,
          chapter_id,
          chapters!inner(name)
        `)
        .in('chapter_id', chapterIds)
        .order('weightage', { ascending: false });

      return topics || [];
    } catch (error) {
      console.error('Error fetching topics with weightage:', error);
      return [];
    }
  }
}

export const weightageService = new WeightageService();