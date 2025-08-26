/*
  # Add weightage column to topics table

  1. Schema Changes
    - Add `weightage` column to `topics` table as decimal(5,2) to store percentage values
    - Default value is 0.00
    - Allow values from 0.00 to 100.00

  2. Purpose
    - Store the percentage of questions from each topic relative to total course questions
    - Calculated based on questions_topic_wise data
*/

-- Add weightage column to topics table
ALTER TABLE topics 
ADD COLUMN IF NOT EXISTS weightage DECIMAL(5,2) DEFAULT 0.00;

-- Add comment to explain the column
COMMENT ON COLUMN topics.weightage IS 'Percentage of total course questions that belong to this topic';

-- Create index for better performance when querying by weightage
CREATE INDEX IF NOT EXISTS idx_topics_weightage ON topics(weightage DESC);