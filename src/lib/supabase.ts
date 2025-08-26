import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

export type Database = {
  public: {
    Tables: {
      exams: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      courses: {
        Row: {
          id: string;
          exam_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          exam_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          exam_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      subjects: {
        Row: {
          id: string;
          course_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
          slots: string | null;
          parts: string | null;
        };
        Insert: {
          id?: string;
          course_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          slots?: string | null;
          parts?: string | null;
        };
        Update: {
          id?: string;
          course_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          slots?: string | null;
          parts?: string | null;
        };
      };
      units: {
        Row: {
          id: string;
          subject_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
          slots: string | null;
          parts: string | null;
        };
        Insert: {
          id?: string;
          subject_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          slots?: string | null;
          parts?: string | null;
        };
        Update: {
          id?: string;
          subject_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          slots?: string | null;
          parts?: string | null;
        };
      };
      chapters: {
        Row: {
          id: string;
          unit_id: string | null;
          course_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
          notes: string | null;
          slots: string | null;
          parts: string | null;
        };
        Insert: {
          id?: string;
          unit_id?: string | null;
          course_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          notes?: string | null;
          slots?: string | null;
          parts?: string | null;
        };
        Update: {
          id?: string;
          unit_id?: string | null;
          course_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          notes?: string | null;
          slots?: string | null;
          parts?: string | null;
        };
      };
      topics: {
        Row: {
          id: string;
          chapter_id: string;
          name: string;
          description: string | null;
          weightage: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          chapter_id: string;
          name: string;
          description?: string | null;
          weightage?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          chapter_id?: string;
          name?: string;
          description?: string | null;
          weightage?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          course_id: string;
          question_statement: string;
          options: any;
          question_type: string;
          categorized: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      questions_topic_wise: {
        Row: {
          id: string;
          question_id: string;
          topic_id: string;
          topic_name: string;
          confidence_score: number;
          is_primary: boolean;
          question_statement: string;
          options: any;
          year: number | null;
          slot: string | null;
          part: string | null;
          correct_marks: number | null;
          incorrect_marks: number | null;
          skipped_marks: number | null;
          partial_marks: number | null;
          time_minutes: number | null;
          answer: string | null;
          solution: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          topic_id: string;
          topic_name?: string;
          confidence_score?: number;
          is_primary?: boolean;
          question_statement?: string;
          options?: any;
          year?: number | null;
          slot?: string | null;
          part?: string | null;
          correct_marks?: number | null;
          incorrect_marks?: number | null;
          skipped_marks?: number | null;
          partial_marks?: number | null;
          time_minutes?: number | null;
          answer?: string | null;
          solution?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      questions_chapter_wise: {
        Row: {
          id: string;
          question_id: string;
          chapter_id: string;
          chapter_name: string;
          question_statement: string;
          options: any;
          confidence_score: number;
          year: number | null;
          slot: string | null;
          part: string | null;
          correct_marks: number | null;
          incorrect_marks: number | null;
          skipped_marks: number | null;
          partial_marks: number | null;
          time_minutes: number | null;
          answer: string | null;
          solution: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          chapter_id: string;
          chapter_name: string;
          question_statement?: string;
          options?: any;
          confidence_score?: number;
          year?: number | null;
          slot?: string | null;
          part?: string | null;
          correct_marks?: number | null;
          incorrect_marks?: number | null;
          skipped_marks?: number | null;
          partial_marks?: number | null;
          time_minutes?: number | null;
          answer?: string | null;
          solution?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
};