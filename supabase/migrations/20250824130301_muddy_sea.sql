/*
  # Add Question Columns to Topic-wise Table

  1. Schema Changes
    - Add year, slot, part columns to questions_topic_wise
    - Add marking scheme columns (correct_marks, incorrect_marks, skipped_marks, partial_marks)
    - Add time_minutes, answer, solution columns
  
  2. Data Migration
    - Update existing records with data from questions table
    - Maintain referential integrity
*/

-- Add new columns to questions_topic_wise table
ALTER TABLE questions_topic_wise 
ADD COLUMN IF NOT EXISTS year integer,
ADD COLUMN IF NOT EXISTS slot text,
ADD COLUMN IF NOT EXISTS part text,
ADD COLUMN IF NOT EXISTS correct_marks real,
ADD COLUMN IF NOT EXISTS incorrect_marks real,
ADD COLUMN IF NOT EXISTS skipped_marks real,
ADD COLUMN IF NOT EXISTS partial_marks real,
ADD COLUMN IF NOT EXISTS time_minutes real,
ADD COLUMN IF NOT EXISTS answer text,
ADD COLUMN IF NOT EXISTS solution text;

-- Update existing records with data from questions table
UPDATE questions_topic_wise 
SET 
  year = q.year,
  slot = q.slot,
  part = q.part,
  correct_marks = q.correct_marks,
  incorrect_marks = q.incorrect_marks,
  skipped_marks = q.skipped_marks,
  partial_marks = q.partial_marks,
  time_minutes = q.time_minutes,
  answer = q.answer,
  solution = q.solution
FROM questions q
WHERE questions_topic_wise.question_id = q.id;

-- Add the same columns to questions_chapter_wise table for consistency
ALTER TABLE questions_chapter_wise 
ADD COLUMN IF NOT EXISTS year integer,
ADD COLUMN IF NOT EXISTS slot text,
ADD COLUMN IF NOT EXISTS part text,
ADD COLUMN IF NOT EXISTS correct_marks real,
ADD COLUMN IF NOT EXISTS incorrect_marks real,
ADD COLUMN IF NOT EXISTS skipped_marks real,
ADD COLUMN IF NOT EXISTS partial_marks real,
ADD COLUMN IF NOT EXISTS time_minutes real,
ADD COLUMN IF NOT EXISTS answer text,
ADD COLUMN IF NOT EXISTS solution text;

-- Update existing records in questions_chapter_wise with data from questions table
UPDATE questions_chapter_wise 
SET 
  year = q.year,
  slot = q.slot,
  part = q.part,
  correct_marks = q.correct_marks,
  incorrect_marks = q.incorrect_marks,
  skipped_marks = q.skipped_marks,
  partial_marks = q.partial_marks,
  time_minutes = q.time_minutes,
  answer = q.answer,
  solution = q.solution
FROM questions q
WHERE questions_chapter_wise.question_id = q.id;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_questions_topic_wise_year ON questions_topic_wise(year);
CREATE INDEX IF NOT EXISTS idx_questions_topic_wise_slot ON questions_topic_wise(slot);
CREATE INDEX IF NOT EXISTS idx_questions_topic_wise_part ON questions_topic_wise(part);

CREATE INDEX IF NOT EXISTS idx_questions_chapter_wise_year ON questions_chapter_wise(year);
CREATE INDEX IF NOT EXISTS idx_questions_chapter_wise_slot ON questions_chapter_wise(slot);
CREATE INDEX IF NOT EXISTS idx_questions_chapter_wise_part ON questions_chapter_wise(part);