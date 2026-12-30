-- Run these SQL commands once in your MySQL database
-- to enable sharing and versioning features

-- 1. Add share_token column to exams table
ALTER TABLE exams
  ADD COLUMN IF NOT EXISTS share_token VARCHAR(36) NULL UNIQUE;

-- 2. Create exam_versions table
CREATE TABLE IF NOT EXISTS exam_versions (
  id           CHAR(36)     PRIMARY KEY,
  exam_id      CHAR(36)     NOT NULL,
  label        VARCHAR(200) NOT NULL,
  components   LONGTEXT     NOT NULL,
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

-- Index for fast lookup by exam
CREATE INDEX IF NOT EXISTS idx_versions_exam_id ON exam_versions(exam_id);
