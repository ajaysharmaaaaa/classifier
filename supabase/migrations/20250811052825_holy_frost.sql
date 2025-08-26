/*
  # Add topic_name to questions_topic_wise and create questions_chapter_wise table

  1. Schema Changes
    - Add `topic_name` column to `questions_topic_wise` table
    - Create `questions_chapter_wise` table with chapter information
    - Add indexes for performance

  2. Data Population
    - Update existing records in `questions_topic_wise` with topic names
    - Populate `questions_chapter_wise` with data from `questions_topic_wise`

  3. Security
    - Enable RLS on new table
    - Add appropriate policies
*/

-- Add topic_name column to questions_topic_wise
ALTER TABLE questions_topic_wise 
ADD COLUMN IF NOT EXISTS topic_name text;

-- Update existing records with topic names
UPDATE questions_topic_wise 
SET topic_name = topics.name
FROM topics 
WHERE questions_topic_wise.topic_id = topics.id
AND questions_topic_wise.topic_name IS NULL;

-- Create questions_chapter_wise table
CREATE TABLE IF NOT EXISTS questions_chapter_wise (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid REFERENCES questions(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES chapters(id) ON DELETE CASCADE,
  chapter_name text NOT NULL,
  question_statement text,
  options text[],
  confidence_score numeric(3,2) DEFAULT 1.0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_questions_chapter_wise_question_id 
ON questions_chapter_wise(question_id);

CREATE INDEX IF NOT EXISTS idx_questions_chapter_wise_chapter_id 
ON questions_chapter_wise(chapter_id);

-- Enable RLS
ALTER TABLE questions_chapter_wise ENABLE ROW LEVEL SECURITY;

-- Add RLS policies
CREATE POLICY "Allow public read access to questions_chapter_wise"
  ON questions_chapter_wise
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to questions_chapter_wise"
  ON questions_chapter_wise
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to questions_chapter_wise"
  ON questions_chapter_wise
  FOR UPDATE
  TO public
  USING (true);

CREATE POLICY "Allow public delete access to questions_chapter_wise"
  ON questions_chapter_wise
  FOR DELETE
  TO public
  USING (true);

-- Populate questions_chapter_wise with existing data
INSERT INTO questions_chapter_wise (
  question_id, 
  chapter_id, 
  chapter_name, 
  question_statement, 
  options, 
  confidence_score
)
SELECT DISTINCT
  qtw.question_id,
  t.chapter_id,
  c.name as chapter_name,
  qtw.question_statement,
  qtw.options,
  qtw.confidence_score
FROM questions_topic_wise qtw
JOIN topics t ON qtw.topic_id = t.id
JOIN chapters c ON t.chapter_id = c.id
ON CONFLICT DO NOTHING;