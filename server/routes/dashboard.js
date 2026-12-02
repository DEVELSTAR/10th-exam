import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

function daysBetween(startStr, endStr) {
  const start = new Date(`${startStr}T00:00:00+05:30`);
  const end = new Date(`${endStr}T00:00:00+05:30`);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

function getTodayIST() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffset);
  return ist.toISOString().slice(0, 10);
}

// GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  try {
    const [[settings]] = await pool.query('SELECT * FROM study_settings WHERE id = 1');
    const today = getTodayIST();
    const targetDate = settings?.target_completion_date || '2027-01-31';
    const examDate = settings?.exam_start_date || '2027-02-15';

    const daysLeftToTarget = daysBetween(today, targetDate);
    const daysLeftToExam = daysBetween(today, examDate);

    const [rows] = await pool.query(`
      SELECT
        s.id AS subject_id,
        s.name AS subject_name,
        s.color AS subject_color,
        s.status AS subject_status,
        l.id AS lesson_id,
        l.status AS lesson_status,
        COALESCE(SUM(qt.total_questions), 0) AS total_questions,
        COALESCE(SUM(qt.done_questions), 0) AS done_questions
      FROM subjects s
      LEFT JOIN lessons l ON l.subject_id = s.id
      LEFT JOIN question_types qt ON qt.lesson_id = l.id
      GROUP BY s.id, l.id
      ORDER BY s.sort_order ASC, s.id ASC
    `);

    const subjectMap = new Map();
    let activeTotal = 0;
    let activeDone = 0;
    let skippedTotal = 0;
    let activeLessons = 0;
    let skippedLessons = 0;

    for (const r of rows) {
      if (!subjectMap.has(r.subject_id)) {
        subjectMap.set(r.subject_id, {
          id: r.subject_id,
          name: r.subject_name,
          color: r.subject_color,
          status: r.subject_status,
          active_lessons: 0,
          skipped_lessons: 0,
          active_total: 0,
          active_done: 0,
          skipped_total: 0,
        });
      }
      const subj = subjectMap.get(r.subject_id);
      if (r.lesson_id) {
        const isSkipped = r.subject_status === 'skipped' || r.lesson_status === 'skipped';
        const tot = Number(r.total_questions || 0);
        const done = Number(r.done_questions || 0);
        if (isSkipped) {
          subj.skipped_lessons += 1;
          subj.skipped_total += tot;
          skippedLessons += 1;
          skippedTotal += tot;
        } else {
          subj.active_lessons += 1;
          subj.active_total += tot;
          subj.active_done += done;
          activeLessons += 1;
          activeTotal += tot;
          activeDone += done;
        }
      }
    }

    const activeLeft = Math.max(0, activeTotal - activeDone);
    const computedDailyTarget = activeLeft === 0 ? 0 : Math.ceil(activeLeft / daysLeftToTarget);
    const dailyTarget = settings?.daily_goal_override ? Number(settings.daily_goal_override) : computedDailyTarget;

    const [[todayRow]] = await pool.query(
      'SELECT COALESCE(SUM(questions_delta), 0) AS done_today FROM daily_progress_logs WHERE log_date = ?',
      [today]
    );
    const doneToday = Math.max(0, Number(todayRow?.done_today || 0));

    const subjects = Array.from(subjectMap.values()).map((s) => ({
      ...s,
      active_left: Math.max(0, s.active_total - s.active_done),
      percent: s.active_total > 0 ? Math.round((s.active_done / s.active_total) * 100) : 0,
    }));

    res.json({
      today,
      settings: {
        student_name: settings?.student_name || 'Brother',
        target_completion_date: targetDate,
        exam_start_date: examDate,
        daily_goal_override: settings?.daily_goal_override || null,
      },
      days_left_to_target: daysLeftToTarget,
      days_left_to_exam: daysLeftToExam,
      active_total: activeTotal,
      active_done: activeDone,
      active_left: activeLeft,
      overall_percent: activeTotal > 0 ? Math.round((activeDone / activeTotal) * 100) : 0,
      skipped_total: skippedTotal,
      active_lessons: activeLessons,
      skipped_lessons: skippedLessons,
      daily_target: dailyTarget,
      computed_daily_target: computedDailyTarget,
      done_today: doneToday,
      left_today: Math.max(0, dailyTarget - doneToday),
      subjects,
    });
  } catch (err) {
    console.error('Error in GET /api/dashboard/summary:', err);
    res.status(500).json({ error: 'Failed to load dashboard summary' });
  }
});

// GET /api/dashboard/today - DB-driven Daily Target & Action Plan
router.get('/today', async (req, res) => {
  try {
    const [[settings]] = await pool.query('SELECT * FROM study_settings WHERE id = 1');
    const today = getTodayIST();
    const targetDate = settings?.target_completion_date || '2027-01-31';
    const daysLeftToTarget = daysBetween(today, targetDate);

    // Fetch all question types with lesson & subject context
    const [allRows] = await pool.query(`
      SELECT
        qt.id AS question_type_id,
        qt.name AS question_type_name,
        qt.total_questions,
        qt.done_questions,
        l.id AS lesson_id,
        l.chapter_number,
        l.title AS lesson_title,
        l.status AS lesson_status,
        l.priority AS lesson_priority,
        s.id AS subject_id,
        s.name AS subject_name,
        s.color AS subject_color,
        s.status AS subject_status
      FROM question_types qt
      JOIN lessons l ON qt.lesson_id = l.id
      JOIN subjects s ON l.subject_id = s.id
      ORDER BY
        FIELD(l.priority, 'high', 'medium', 'low'),
        s.sort_order ASC,
        l.chapter_number ASC,
        qt.id ASC
    `);

    let activeTotal = 0;
    let activeDone = 0;
    let skippedTotal = 0;
    const pendingTasks = [];

    for (const r of allRows) {
      const isSkipped = r.subject_status === 'skipped' || r.lesson_status === 'skipped';
      const tot = Number(r.total_questions);
      const done = Number(r.done_questions);
      if (isSkipped) {
        skippedTotal += tot;
      } else {
        activeTotal += tot;
        activeDone += done;
        if (tot > done) {
          pendingTasks.push({
            ...r,
            left_questions: tot - done,
          });
        }
      }
    }

    const activeLeft = Math.max(0, activeTotal - activeDone);
    const computedDailyTarget = activeLeft === 0 ? 0 : Math.ceil(activeLeft / daysLeftToTarget);
    const dailyTarget = settings?.daily_goal_override ? Number(settings.daily_goal_override) : computedDailyTarget;

    const [[todayRow]] = await pool.query(
      'SELECT COALESCE(SUM(questions_delta), 0) AS done_today FROM daily_progress_logs WHERE log_date = ?',
      [today]
    );
    const doneToday = Math.max(0, Number(todayRow?.done_today || 0));
    const leftToday = Math.max(0, dailyTarget - doneToday);

    // Allocate today's recommended questions from pendingTasks up to leftToday (or dailyTarget)
    let budget = leftToday > 0 ? leftToday : dailyTarget;
    const recommendedToday = [];
    for (const task of pendingTasks) {
      if (budget <= 0 && recommendedToday.length >= 4) break;
      const suggestedCount = budget > 0 ? Math.min(task.left_questions, Math.max(1, Math.min(budget, 10))) : 0;
      recommendedToday.push({
        ...task,
        suggested_today: suggestedCount,
      });
      budget -= suggestedCount;
      if (recommendedToday.length >= 12) break;
    }

    // Skipped lessons and subjects for transparency ("what can be skipped / not to prepare")
    const [skippedSubjects] = await pool.query(
      `SELECT id, name, color FROM subjects WHERE status = 'skipped' ORDER BY sort_order ASC`
    );
    const [skippedLessons] = await pool.query(`
      SELECT
        l.id, l.chapter_number, l.title, l.subject_id,
        s.name AS subject_name, s.color AS subject_color,
        COALESCE(SUM(qt.total_questions), 0) AS total_questions
      FROM lessons l
      JOIN subjects s ON l.subject_id = s.id
      LEFT JOIN question_types qt ON qt.lesson_id = l.id
      WHERE l.status = 'skipped' OR s.status = 'skipped'
      GROUP BY l.id
      ORDER BY s.sort_order ASC, l.chapter_number ASC
    `);

    // Last 7 days activity
    const [recentLogs] = await pool.query(`
      SELECT log_date, SUM(questions_delta) AS count
      FROM daily_progress_logs
      WHERE log_date >= DATE_SUB(?, INTERVAL 6 DAY)
      GROUP BY log_date
      ORDER BY log_date ASC
    `, [today]);

    res.json({
      today,
      target_completion_date: targetDate,
      days_left_to_target: daysLeftToTarget,
      daily_target: dailyTarget,
      computed_daily_target: computedDailyTarget,
      done_today: doneToday,
      left_today: leftToday,
      active_total: activeTotal,
      active_done: activeDone,
      active_left: activeLeft,
      skipped_total: skippedTotal,
      recommended_today: recommendedToday,
      skipped_subjects: skippedSubjects,
      skipped_lessons: skippedLessons,
      recent_logs: recentLogs,
    });
  } catch (err) {
    console.error('Error in GET /api/dashboard/today:', err);
    res.status(500).json({ error: 'Failed to load today plan' });
  }
});

// PUT /api/dashboard/settings
router.put('/settings', async (req, res) => {
  try {
    const { student_name, target_completion_date, exam_start_date, daily_goal_override } = req.body;
    await pool.query(
      `UPDATE study_settings
       SET student_name = COALESCE(?, student_name),
           target_completion_date = COALESCE(?, target_completion_date),
           exam_start_date = COALESCE(?, exam_start_date),
           daily_goal_override = ?
       WHERE id = 1`,
      [
        student_name || null,
        target_completion_date || null,
        exam_start_date || null,
        daily_goal_override === '' || daily_goal_override === null || daily_goal_override === undefined
          ? null
          : Number(daily_goal_override),
      ]
    );
    const [[updated]] = await pool.query('SELECT * FROM study_settings WHERE id = 1');
    res.json(updated);
  } catch (err) {
    console.error('Error in PUT /api/dashboard/settings:', err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

export default router;
