import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// POST /api/lessons
router.post('/', async (req, res) => {
  try {
    const {
      subject_id,
      title,
      chapter_number = 1,
      status = 'active',
      priority = 'medium',
      notes = null,
      create_default_types = false,
    } = req.body;

    if (!subject_id || !title || !title.trim()) {
      return res.status(400).json({ error: 'subject_id and title are required' });
    }

    const [result] = await pool.query(
      'INSERT INTO lessons (subject_id, chapter_number, title, status, priority, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [subject_id, Number(chapter_number) || 1, title.trim(), status === 'skipped' ? 'skipped' : 'active', priority, notes]
    );

    const lessonId = result.insertId;

    if (create_default_types) {
      const defaults = [
        ['MCQ', 15, 0],
        ['VSA', 10, 0],
        ['SA', 5, 0],
        ['LA', 5, 0],
        ['HOTS', 5, 0],
      ];
      for (const [qName, tot, done] of defaults) {
        await pool.query(
          'INSERT INTO question_types (lesson_id, name, total_questions, done_questions) VALUES (?, ?, ?, ?)',
          [lessonId, qName, tot, done]
        );
      }
    }

    const [[created]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [lessonId]);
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
    const { title, chapter_number, status, priority, notes } = req.body;
    await pool.query(
      `UPDATE lessons
       SET title = COALESCE(?, title),
           chapter_number = COALESCE(?, chapter_number),
           status = COALESCE(?, status),
           priority = COALESCE(?, priority),
           notes = COALESCE(?, notes)
       WHERE id = ?`,
      [
        title ? title.trim() : null,
        chapter_number !== undefined ? Number(chapter_number) : null,
        status || null,
        priority || null,
        notes !== undefined ? notes : null,
        id,
      ]
    );
    const [[updated]] = await pool.query('SELECT * FROM lessons WHERE id = ?', [id]);
    if (!updated) return res.status(404).json({ error: 'Lesson not found' });
    res.json(updated);
  } catch (err) {
    console.error('Error in PATCH /api/lessons/:id:', err);
    res.status(500).json({ error: 'Failed to update lesson' });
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
