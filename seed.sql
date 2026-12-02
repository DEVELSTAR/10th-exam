-- Seed Data for UP Board Class 10 (NCERT) 60-Day Study Tracker
-- Run after schema.sql

-- Default Settings (60-day plan: Dec 2026 - Jan 2027)
INSERT IGNORE INTO study_settings (id, student_name, target_completion_date, exam_start_date, daily_goal_override)
VALUES (1, 'Ayan', '2027-01-31', '2027-02-15', NULL);

-- Seed 6 UP Board Class 10 Subjects
INSERT INTO subjects (id, name, color, status, sort_order) VALUES
  (1, 'Math', 'indigo', 'active', 1),
  (2, 'Science', 'emerald', 'active', 2),
  (3, 'Social Science', 'amber', 'active', 3),
  (4, 'Hindi', 'rose', 'active', 4),
  (5, 'English', 'sky', 'active', 5),
  (6, 'Drawing', 'purple', 'active', 6)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Seed Sample Lessons
INSERT INTO lessons (id, subject_id, chapter_number, title, status, priority) VALUES
  (1, 1, 1, 'Real Numbers', 'active', 'high'),
  (2, 1, 2, 'Polynomials', 'active', 'high'),
  (3, 1, 3, 'Pair of Linear Equations in Two Variables', 'active', 'medium'),
  (4, 2, 1, 'Chemical Reactions and Equations', 'active', 'high'),
  (5, 2, 2, 'Acids, Bases and Salts', 'active', 'high'),
  (6, 2, 3, 'Metals and Non-metals', 'active', 'medium'),
  (7, 2, 14, 'Sources of Energy (Optional/Low Weightage)', 'skipped', 'low'),
  (8, 2, 15, 'Our Environment (Quick Read / Skip)', 'skipped', 'low'),
  (9, 3, 1, 'The Rise of Nationalism in Europe', 'active', 'high'),
  (10, 4, 1, 'Surdas - Pad & Sahitya', 'active', 'medium'),
  (11, 5, 1, 'A Letter to God', 'active', 'medium'),
  (12, 6, 1, 'Smriti Chitra & Prakritik Drishya', 'active', 'medium')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Seed Question Types (Lesson 1 matches to-do.md example: 40 total, 20 done = 50%)
INSERT INTO question_types (id, lesson_id, name, total_questions, done_questions) VALUES
  (1, 1, 'MCQ', 15, 5),
  (2, 1, 'VSA', 10, 5),
  (3, 1, 'SA', 5, 5),
  (4, 1, 'LA', 5, 5),
  (5, 1, 'HOTS', 5, 0),

  (6, 2, 'MCQ', 15, 0),
  (7, 2, 'VSA', 10, 0),
  (8, 2, 'SA', 8, 0),
  (9, 2, 'LA', 4, 0),

  (10, 3, 'MCQ', 15, 0),
  (11, 3, 'SA', 10, 0),
  (12, 3, 'LA', 6, 0),

  (13, 4, 'MCQ', 15, 8),
  (14, 4, 'VSA', 10, 4),
  (15, 4, 'SA', 8, 2),
  (16, 4, 'LA', 4, 0),

  (17, 5, 'MCQ', 15, 0),
  (18, 5, 'VSA', 10, 0),
  (19, 5, 'SA', 8, 0),

  (20, 6, 'MCQ', 12, 0),
  (21, 6, 'SA', 8, 0),

  (22, 7, 'MCQ', 10, 0),
  (23, 7, 'SA', 5, 0),

  (24, 8, 'MCQ', 10, 0),

  (25, 9, 'MCQ', 15, 3),
  (26, 9, 'SA', 8, 0),
  (27, 9, 'LA', 4, 0),

  (28, 10, 'MCQ', 15, 5),
  (29, 10, 'SA', 8, 2),

  (30, 11, 'MCQ', 15, 6),
  (31, 11, 'SA', 8, 3),
  (32, 11, 'LA', 4, 0),

  (33, 12, 'Practice Sheets', 10, 2)
ON DUPLICATE KEY UPDATE total_questions = VALUES(total_questions);
