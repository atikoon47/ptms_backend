-- Migration: Add criteria_scores column to patient_video table
-- Run: psql -U postgres -d ptms_UAT -f add_criteria_scores_column.sql

-- Add criteria_scores column (JSONB)
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS criteria_scores JSONB;

-- Add comment
COMMENT ON COLUMN patient_video.criteria_scores IS 'AI criteria scores: { form_accuracy, smoothness, balance, consistency }';

-- Verify
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_video'
  AND column_name = 'criteria_scores';
