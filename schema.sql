-- UP Board Class 10 (NCERT) 60-Day Study Tracker Schema
-- Compatible with MySQL 8.0 & cPanel phpMyAdmin

CREATE TABLE IF NOT EXISTS study_settings (
  id INT PRIMARY KEY DEFAULT 1,
  student_name VARCHAR(100) NOT NULL DEFAULT 'Brother',
  target_completion_date DATE NOT NULL DEFAULT '2027-01-31',
  exam_start_date DATE NOT NULL DEFAULT '2027-02-15',
  daily_goal_override INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  color VARCHAR(30) NOT NULL DEFAULT 'indigo',
  status ENUM('active', 'skipped') NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  chapter_number INT NOT NULL DEFAULT 1,
  title VARCHAR(200) NOT NULL,
  status ENUM('active', 'skipped') NOT NULL DEFAULT 'active',
  priority ENUM('high', 'medium', 'low') NOT NULL DEFAULT 'medium',
  total_questions INT NOT NULL DEFAULT 0,
  done_questions INT NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lessons_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

-- Optional sub-units for subjects like Math (e.g. Ex 1.1, Ex 1.2, Ex 1.3)
CREATE TABLE IF NOT EXISTS exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  total_questions INT NOT NULL DEFAULT 0,
  done_questions INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_exercises_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_progress_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  log_date DATE NOT NULL,
  lesson_id INT NULL,
  exercise_id INT NULL,
  questions_delta INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_date (log_date),
  CONSTRAINT fk_logs_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  CONSTRAINT fk_logs_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);
