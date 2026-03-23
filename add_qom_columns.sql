-- Migration: Add QOM Standard columns to patient_video table
-- Run: psql -U postgres -d ptms_UAT -f add_qom_columns.sql

-- 1. Add QOM Score column (Overall Quality of Movement Score)
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS qom_score NUMERIC(5,2);

-- 2. Add Compensatory Movement column (JSONB)
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS compensatory_movement JSONB;

-- 3. Add Alignment column (JSONB)
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS alignment JSONB;

-- 4. Add Movement Type column (Isolated vs Combined)
ALTER TABLE patient_video
ADD COLUMN IF NOT EXISTS movement_type VARCHAR(20) DEFAULT 'isolated';

-- Add comments
COMMENT ON COLUMN patient_video.qom_score IS 'Overall Quality of Movement Score (0-100)';
COMMENT ON COLUMN patient_video.compensatory_movement IS 'Compensatory movement detection: { detected, type, severity, score, events }';
COMMENT ON COLUMN patient_video.alignment IS 'Alignment assessment: { score, alignment, issues }';
COMMENT ON COLUMN patient_video.movement_type IS 'Movement type: isolated (single joint) or combined (multi-joint)';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_video_qom_score ON patient_video(qom_score);
CREATE INDEX IF NOT EXISTS idx_patient_video_movement_type ON patient_video(movement_type);

-- Verify columns added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'patient_video'
  AND column_name IN ('qom_score', 'compensatory_movement', 'alignment', 'movement_type')
ORDER BY ordinal_position;

-- Show sample query for QOM analysis
-- SELECT 
--   id,
--   body_part,
--   qom_score,
--   criteria_scores,
--   compensatory_movement,
--   alignment,
--   movement_type,
--   upload_date
-- FROM patient_video
-- WHERE qom_score IS NOT NULL
-- ORDER BY upload_date DESC
-- LIMIT 10;
