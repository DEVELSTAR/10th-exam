import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/subjects - full tree of subjects -> lessons -> optional exercises
router.get('/', async (req, res) => {
  try {
    const [subjects] = await pool.query('SELECT * FROM subjects ORDER BY sort_order ASC, id ASC');
    const [lessons] = await pool.query('SELECT * FROM lessons ORDER BY chapter_number ASC, id ASC');
    const [exercises] = await pool.query('SELECT * FROM exercises ORDER BY id ASC');

    const exByLesson = new Map();
    for (const ex of exercises) {
      if (!exByLesson.has(ex.lesson_id)) exByLesson.set(ex.lesson_id, []);
      const total = Number(ex.total_questions);
      const done = Number(ex.done_questions);
      exByLesson.get(ex.lesson_id).push({
        ...ex,
        left_questions: Math.max(0, total - done),
        percent: total > 0 ? Math.round((done / total) * 100) : 0,
      });
    }

    const lBySubject = new Map();
    for (const l of lessons) {
      if (!lBySubject.has(l.subject_id)) lBySubject.set(l.subject_id, []);
      const exList = exByLesson.get(l.id) || [];
      const hasExercises = exList.length > 0;
      const totalQ = hasExercises
        ? exList.reduce((acc, ex) => acc + Number(ex.total_questions), 0)
        : Number(l.total_questions || 0);
      const doneQ = hasExercises
        ? exList.reduce((acc, ex) => acc + Number(ex.done_questions), 0)
        : Number(l.done_questions || 0);

      lBySubject.get(l.subject_id).push({
        ...l,
        exercises: exList,
        has_exercises: hasExercises,
        total_questions: totalQ,
        done_questions: doneQ,
        left_questions: Math.max(0, totalQ - doneQ),
        percent: totalQ > 0 ? Math.round((doneQ / totalQ) * 100) : 0,
      });
    }

    const result = subjects.map((s) => {
      const lessonList = lBySubject.get(s.id) || [];
      const activeLessons = lessonList.filter((l) => l.status === 'active' && s.status === 'active');
      const skippedLessons = lessonList.filter((l) => l.status === 'skipped' || s.status === 'skipped');
      const activeTotal = activeLessons.reduce((acc, l) => acc + l.total_questions, 0);
      const activeDone = activeLessons.reduce((acc, l) => acc + l.done_questions, 0);
      const skippedTotal = skippedLessons.reduce((acc, l) => acc + l.total_questions, 0);

      return {
        ...s,
        lessons: lessonList,
        active_lessons_count: activeLessons.length,
        skipped_lessons_count: skippedLessons.length,
        active_total: activeTotal,
        active_done: activeDone,
        active_left: Math.max(0, activeTotal - activeDone),
        skipped_total: skippedTotal,
        percent: activeTotal > 0 ? Math.round((activeDone / activeTotal) * 100) : 0,
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/subjects:', err);
    res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

// POST /api/subjects
router.post('/', async (req, res) => {
  try {
    const { name, color = 'indigo', status = 'active' } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Subject name is required' });
    }
    const [[maxRow]] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM subjects');
    const [result] = await pool.query(
      'INSERT INTO subjects (name, color, status, sort_order) VALUES (?, ?, ?, ?)',
      [name.trim(), color, status === 'skipped' ? 'skipped' : 'active', Number(maxRow.max_order) + 1]
    );
    const [[created]] = await pool.query('SELECT * FROM subjects WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    console.error('Error in POST /api/subjects:', err);
    res.status(500).json({ error: 'Failed to create subject' });
  }
});

// PATCH /api/subjects/:id
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color, status } = req.body;
    await pool.query(
      `UPDATE subjects
       SET name = COALESCE(?, name),
           color = COALESCE(?, color),
           status = COALESCE(?, status)
       WHERE id = ?`,
      [name ? name.trim() : null, color || null, status || null, id]
    );
    const [[updated]] = await pool.query('SELECT * FROM subjects WHERE id = ?', [id]);
    if (!updated) return res.status(404).json({ error: 'Subject not found' });
    res.json(updated);
  } catch (err) {
    console.error('Error in PATCH /api/subjects/:id:', err);
    res.status(500).json({ error: 'Failed to update subject' });
  }
});

// DELETE /api/subjects/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM subjects WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error in DELETE /api/subjects/:id:', err);
    res.status(500).json({ error: 'Failed to delete subject' });
  }
});

export default router;
