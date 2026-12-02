import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

function getTodayIST() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(now.getTime() + istOffset).toISOString().slice(0, 10);
}

// POST /api/questions
router.post('/', async (req, res) => {
  try {
    const { lesson_id, name, total_questions = 0, done_questions = 0 } = req.body;
    if (!lesson_id || !name || !name.trim()) {
      return res.status(400).json({ error: 'lesson_id and name are required' });
    }
    const tot = Math.max(0, Number(total_questions) || 0);
    const done = Math.min(tot, Math.max(0, Number(done_questions) || 0));

    const [result] = await pool.query(
      'INSERT INTO question_types (lesson_id, name, total_questions, done_questions) VALUES (?, ?, ?, ?)',
      [lesson_id, name.trim(), tot, done]
    );

    if (done > 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, question_type_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), result.insertId, done]
      );
    }

    const [[created]] = await pool.query('SELECT * FROM question_types WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    console.error('Error in POST /api/questions:', err);
    res.status(500).json({ error: 'Failed to create question type' });
  }
});

// PATCH /api/questions/:id
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [[existing]] = await pool.query('SELECT * FROM question_types WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Question type not found' });

    const newName = req.body.name ? req.body.name.trim() : existing.name;
    const newTotal = req.body.total_questions !== undefined
      ? Math.max(0, Number(req.body.total_questions))
      : Number(existing.total_questions);
    const rawDone = req.body.done_questions !== undefined
      ? Math.max(0, Number(req.body.done_questions))
      : Number(existing.done_questions);
    const newDone = Math.min(newTotal, rawDone);

    const delta = newDone - Number(existing.done_questions);

    await pool.query(
      'UPDATE question_types SET name = ?, total_questions = ?, done_questions = ? WHERE id = ?',
      [newName, newTotal, newDone, id]
    );

    if (delta !== 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, question_type_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), id, delta]
      );
    }

    const [[updated]] = await pool.query('SELECT * FROM question_types WHERE id = ?', [id]);
    res.json(updated);
  } catch (err) {
    console.error('Error in PATCH /api/questions/:id:', err);
    res.status(500).json({ error: 'Failed to update question type' });
  }
});

// POST /api/questions/:id/increment
router.post('/:id/increment', async (req, res) => {
  try {
    const { id } = req.params;
    const step = Number(req.body.delta ?? 1);
    const [[existing]] = await pool.query('SELECT * FROM question_types WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Question type not found' });

    const nextDone = Math.min(Number(existing.total_questions), Math.max(0, Number(existing.done_questions) + step));
    const actualDelta = nextDone - Number(existing.done_questions);

    await pool.query('UPDATE question_types SET done_questions = ? WHERE id = ?', [nextDone, id]);

    if (actualDelta !== 0) {
      await pool.query(
        'INSERT INTO daily_progress_logs (log_date, question_type_id, questions_delta) VALUES (?, ?, ?)',
        [getTodayIST(), id, actualDelta]
      );
    }

    const [[updated]] = await pool.query('SELECT * FROM question_types WHERE id = ?', [id]);
    res.json(updated);
  } catch (err) {
    console.error('Error in POST /api/questions/:id/increment:', err);
    res.status(500).json({ error: 'Failed to increment progress' });
  }
});

// DELETE /api/questions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM question_types WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error in DELETE /api/questions/:id:', err);
    res.status(500).json({ error: 'Failed to delete question type' });
  }
});

export default router;
