-- Seed Data for UP Board Class 10 (NCERT) 60-Day Study Tracker
-- Run after schema.sql

-- Default Settings (60-day plan: Dec 2026 - Jan 2027)
INSERT IGNORE INTO study_settings (id, student_name, target_completion_date, exam_start_date, daily_goal_override)
VALUES (1, 'Brother', '2027-01-31', '2027-02-15', NULL);

-- Seed 6 UP Board Class 10 Subjects
INSERT INTO subjects (id, name, color, status, sort_order) VALUES
  (1, 'Math', 'indigo', 'active', 1),
  (2, 'Science', 'emerald', 'active', 2),
  (3, 'Social Science', 'amber', 'active', 3),
  (4, 'Hindi', 'rose', 'active', 4),
  (5, 'English', 'sky', 'active', 5),
  (6, 'Drawing', 'purple', 'active', 6)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Seed Lessons
-- Math lessons have 0 here because their totals come from the exercises table (1.1, 1.2, etc.)
-- Other subjects track total_questions & done_questions directly on the lesson
INSERT INTO lessons (id, subject_id, chapter_number, title, status, priority, total_questions, done_questions) VALUES
  (1, 1, 1, 'Real Numbers', 'active', 'high', 0, 0),
  (2, 1, 2, 'Polynomials', 'active', 'high', 0, 0),
  (3, 1, 3, 'Pair of Linear Equations in Two Variables', 'active', 'medium', 0, 0),

  (4, 2, 1, 'Chemical Reactions and Equations', 'active', 'high', 20, 10),
  (5, 2, 2, 'Acids, Bases and Salts', 'active', 'high', 18, 4),
  (6, 2, 3, 'Metals and Non-metals', 'active', 'medium', 16, 0),
  (7, 2, 14, 'Sources of Energy (Optional / Skip)', 'skipped', 'low', 12, 0),
  (8, 2, 15, 'Our Environment (Quick Read / Skip)', 'skipped', 'low', 10, 0),

  (9, 3, 1, 'The Rise of Nationalism in Europe', 'active', 'high', 15, 3),
  (10, 4, 1, 'Surdas - Pad & Sahitya', 'active', 'medium', 14, 5),
  (11, 5, 1, 'A Letter to God', 'active', 'medium', 15, 6),
  (12, 6, 1, 'Smriti Chitra & Prakritik Drishya', 'active', 'medium', 10, 2)
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Seed Math Exercises (1.1, 1.2, 2.1, etc.)
INSERT INTO exercises (id, lesson_id, name, total_questions, done_questions) VALUES
  (1, 1, 'Ex 1.1', 7, 7),
  (2, 1, 'Ex 1.2', 7, 5),
  (3, 1, 'Ex 1.3', 3, 0),
  (4, 1, 'Ex 1.4', 3, 0),

  (5, 2, 'Ex 2.1', 6, 3),
  (6, 2, 'Ex 2.2', 12, 0),
  (7, 2, 'Ex 2.3', 5, 0),

  (8, 3, 'Ex 3.1', 7, 0),
  (9, 3, 'Ex 3.2', 7, 0),
  (10, 3, 'Ex 3.3', 10, 0)
ON DUPLICATE KEY UPDATE total_questions = VALUES(total_questions);
