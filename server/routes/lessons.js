import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

function getTodayIST() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(now.getTime() + istOffset).toISOString().slice(0, 10);
}

// POST /api/lessons
router.post('/', async (req, res) => {
  try {
    const {
      subject_id,
      title,
      chapter_number = 1,
      status = 'active',
      priority = 'medium',
      total_questions = 0,
      done_questions = 0,
      notes = null,
    } = req.body;

    if (!subject_id || !title || !title.trim()) {
      return res.status(400).json({ error: 'subject_id and title are required' });
    }

    const tot = Math.max(0, Number(total_questions) || 0);
    const done = Math.min(tot, Math.max(0, Number(done_questions) || 0));

    const [result] = await pool.query(
      `INSERT INTO lessons (subject_id, chapter_number, title, status, priority, total_questions, done_questions, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [subject_id, Number(chapter_number) || 1, title.trim(), status === 'skipped' ? 'skipped' : 'active', priority, tot, done, notes]
    );

    if (done > 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, lesson_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), result.insertId, done]
      );
    }

    const [[created]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    console.error('Error in POST /api/lessons:', err);
    res.status(500).json({ error: 'Failed to create lesson' });
  }
});

// PATCH /api/lessons/:id
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [[existing]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Lesson not found' });

    const { title, chapter_number, status, priority, notes, total_questions, done_questions } = req.body;
    const newTotal = total_questions !== undefined
      ? Math.max(0, Number(total_questions))
      : Number(existing.total_questions);
    const rawDone = done_questions !== undefined
      ? Math.max(0, Number(done_questions))
      : Number(existing.done_questions);
    const newDone = Math.min(newTotal, rawDone);
    const delta = newDone - Number(existing.done_questions);

    await pool.query(
      `UPDATE lessons
       SET title = COALESCE(?, title),
           chapter_number = COALESCE(?, chapter_number),
           status = COALESCE(?, status),
           priority = COALESCE(?, priority),
           total_questions = ?,
           done_questions = ?,
           notes = COALESCE(?, notes)
       WHERE id = ?`,
      [
        title ? title.trim() : null,
        chapter_number !== undefined ? Number(chapter_number) : null,
        status || null,
        priority || null,
        newTotal,
        newDone,
        notes !== undefined ? notes : null,
        id,
      ]
    );

    if (delta !== 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, lesson_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), id, delta]
      );
    }

    const [[updated]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [id]);
    res.json(updated);
  } catch (err) {
    console.error('Error in PATCH /api/lessons/:id:', err);
    res.status(500).json({ error: 'Failed to update lesson' });
  }
});

// POST /api/lessons/:id/increment
router.post('/:id/increment', async (req, res) => {
  try {
    const { id } = req.params;
    const step = Number(req.body.delta ?? 1);
    const [[existing]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Lesson not found' });

    const nextDone = Math.min(Number(existing.total_questions), Math.max(0, Number(existing.done_questions) + step));
    const actualDelta = nextDone - Number(existing.done_questions);

    await pool.query('UPDATE lessons SET done_questions = ? WHERE id = ?', [nextDone, id]);

    if (actualDelta !== 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, lesson_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), id, actualDelta]
      );
    }

    const [[updated]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [id]);
    res.json(updated);
  } catch (err) {
    console.error('Error in POST /api/lessons/:id/increment:', err);
    res.status(500).json({ error: 'Failed to increment lesson progress' });
  }
});

// DELETE /api/lessons/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM lessons WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error in DELETE /api/lessons/:id:', err);
    res.status(500).json({ error: 'Failed to delete lesson' });
  }
});

export default router;
