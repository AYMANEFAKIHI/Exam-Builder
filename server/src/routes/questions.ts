import { Router, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import crypto from 'crypto';

const router = Router();
router.use(authenticateToken);

// ── GET /api/question-bank ─────────────────────────────────────────────────
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, component, tags, difficulty, subject, usage_count, created_at
       FROM question_bank
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.userId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── GET /api/question-bank/:id ─────────────────────────────────────────────
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM question_bank WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── POST /api/question-bank ────────────────────────────────────────────────
router.post('/', async (req: AuthRequest, res: Response) => {
  const { component, tags = [], difficulty = 'medium', subject = '' } = req.body;
  if (!component) return res.status(400).json({ success: false, error: 'component is required' });

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO question_bank (id, user_id, component, tags, difficulty, subject, usage_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, NOW())`,
      [id, req.userId, JSON.stringify(component), JSON.stringify(tags), difficulty, subject]
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM question_bank WHERE id = ?', [id]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── POST /api/question-bank/bulk ───────────────────────────────────────────
// Save multiple components at once (from exam editor)
router.post('/bulk', async (req: AuthRequest, res: Response) => {
  const { items } = req.body; // [{ component, tags, difficulty, subject }]
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ success: false, error: 'items array required' });

  try {
    const ids: string[] = [];
    for (const item of items) {
      const id = crypto.randomUUID();
      await pool.query(
        `INSERT INTO question_bank (id, user_id, component, tags, difficulty, subject, usage_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, NOW())`,
        [id, req.userId, JSON.stringify(item.component), JSON.stringify(item.tags || []), item.difficulty || 'medium', item.subject || '']
      );
      ids.push(id);
    }
    res.status(201).json({ success: true, data: { created: ids.length, ids } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── PUT /api/question-bank/:id ─────────────────────────────────────────────
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { tags, difficulty, subject, component } = req.body;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM question_bank WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });

    const updates: string[] = [];
    const values: any[] = [];
    if (tags !== undefined)      { updates.push('tags = ?');      values.push(JSON.stringify(tags)); }
    if (difficulty !== undefined) { updates.push('difficulty = ?'); values.push(difficulty); }
    if (subject !== undefined)   { updates.push('subject = ?');   values.push(subject); }
    if (component !== undefined) { updates.push('component = ?'); values.push(JSON.stringify(component)); }

    if (updates.length === 0)
      return res.status(400).json({ success: false, error: 'Nothing to update' });

    values.push(id);
    await pool.query(`UPDATE question_bank SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query<RowDataPacket[]>('SELECT * FROM question_bank WHERE id = ?', [id]);
    res.json({ success: true, data: updated[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── POST /api/question-bank/:id/use ───────────────────────────────────────
// Increment usage count when component is added to an exam
router.post('/:id/use', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await pool.query(
      'UPDATE question_bank SET usage_count = usage_count + 1 WHERE id = ?',
      [id]
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── DELETE /api/question-bank/:id ─────────────────────────────────────────
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM question_bank WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── DELETE /api/question-bank (bulk) ──────────────────────────────────────
router.delete('/', async (req: AuthRequest, res: Response) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0)
    return res.status(400).json({ success: false, error: 'ids array required' });
  try {
    await pool.query(
      `DELETE FROM question_bank WHERE id IN (${ids.map(() => '?').join(',')}) AND user_id = ?`,
      [...ids, req.userId]
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
