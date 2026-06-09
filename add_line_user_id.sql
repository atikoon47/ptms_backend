-- ============================================================
-- Migration: Add line_user_id to patient and pt tables
-- Reference: ptms_final.sql (patient table line 47-57, pt table line 59-64)
-- Purpose: Store LINE User ID for LINE Messaging notifications
-- ============================================================

-- Add line_user_id to patient table
ALTER TABLE patient ADD COLUMN IF NOT EXISTS line_user_id VARCHAR(50);
CREATE UNIQUE INDEX IF NOT EXISTS idx_patient_line_user_id
  ON patient (line_user_id) WHERE line_user_id IS NOT NULL;

-- Add line_user_id to pt table
ALTER TABLE pt ADD COLUMN IF NOT EXISTS line_user_id VARCHAR(50);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pt_line_user_id
  ON pt (line_user_id) WHERE line_user_id IS NOT NULL;
