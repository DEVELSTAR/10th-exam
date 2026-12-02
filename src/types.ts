export type ItemStatus = 'active' | 'skipped';
export type LessonPriority = 'high' | 'medium' | 'low';

export interface Exercise {
  id: number;
  lesson_id: number;
  name: string;
  total_questions: number;
  done_questions: number;
  left_questions: number;
  percent: number;
}

export interface Lesson {
  id: number;
  subject_id: number;
  chapter_number: number;
  title: string;
  status: ItemStatus;
  priority: LessonPriority;
  notes: string | null;
  exercises: Exercise[];
  has_exercises: boolean;
  total_questions: number;
  done_questions: number;
  left_questions: number;
  percent: number;
}

export interface Subject {
  id: number;
  name: string;
  color: string;
  status: ItemStatus;
  sort_order: number;
  lessons: Lesson[];
  active_lessons_count: number;
  skipped_lessons_count: number;
  active_total: number;
  active_done: number;
  active_left: number;
  skipped_total: number;
  percent: number;
}

export interface DashboardSummary {
  today: string;
  settings: {
    student_name: string;
    target_completion_date: string;
    exam_start_date: string;
    daily_goal_override: number | null;
  };
  days_left_to_target: number;
  days_left_to_exam: number;
  active_total: number;
  active_done: number;
  active_left: number;
  overall_percent: number;
  skipped_total: number;
  active_lessons: number;
  skipped_lessons: number;
  daily_target: number;
  computed_daily_target: number;
  done_today: number;
  left_today: number;
  subjects: Array<{
    id: number;
    name: string;
    color: string;
    status: ItemStatus;
    active_lessons: number;
    skipped_lessons: number;
    active_total: number;
    active_done: number;
    active_left: number;
    skipped_total: number;
    percent: number;
  }>;
}

export interface TodayPlanTask {
  item_type: 'exercise' | 'lesson';
  item_id: number;
  exercise_name: string | null;
  total_questions: number;
  done_questions: number;
  left_questions: number;
  suggested_today: number;
  lesson_id: number;
  chapter_number: number;
  lesson_title: string;
  lesson_priority: LessonPriority;
  subject_id: number;
  subject_name: string;
  subject_color: string;
}

export interface TodayPlanResponse {
  today: string;
  target_completion_date: string;
  days_left_to_target: number;
  daily_target: number;
  computed_daily_target: number;
  done_today: number;
  left_today: number;
  active_total: number;
  active_done: number;
  active_left: number;
  skipped_total: number;
  recommended_today: TodayPlanTask[];
  skipped_subjects: Array<{ id: number; name: string; color: string }>;
  skipped_lessons: Array<{
    id: number;
    chapter_number: number;
    title: string;
    subject_id: number;
    subject_name: string;
    subject_color: string;
    total_questions: number;
  }>;
  recent_logs: Array<{ log_date: string; count: number }>;
}
