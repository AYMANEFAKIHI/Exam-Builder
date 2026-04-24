import { Router, Response } from 'express';
import crypto from 'crypto';
import { pool } from '../database/connection';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const router = Router();

const parseQ = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  component: typeof row.component === 'string' ? JSON.parse(row.component) : row.component,
  tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
  difficulty: row.difficulty,
  subject: row.subject,
  usageCount: row.usage_count,
  createdAt: row.created_at,
});

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [rows] = await conn.execute('SELECT * FROM question_bank WHERE user_id = ? ORDER BY created_at DESC', [req.userId]) as any[];
    res.json({ success: true, data: (rows as any[]).map(parseQ) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to get questions' });
  } finally {
    if (conn) conn.release();
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    const { component, tags = [], difficulty, subject } = req.body;
    const id = crypto.randomUUID();
    conn = await pool.getConnection();
    await conn.execute(
      'INSERT INTO question_bank (id, user_id, component, tags, difficulty, subject) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.userId, JSON.stringify(component), JSON.stringify(tags), difficulty || null, subject || null]
    );
    const [rows] = await conn.execute('SELECT * FROM question_bank WHERE id = ?', [id]) as any[];
    res.status(201).json({ success: true, data: parseQ((rows as any[])[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to add question' });
  } finally {
    if (conn) conn.release();
  }
});

router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [result] = await conn.execute('DELETE FROM question_bank WHERE id = ? AND user_id = ?', [req.params.id, req.userId]) as any[];
    if ((result as any).affectedRows === 0) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, message: 'Question deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to delete question' });
  } finally {
    if (conn) conn.release();
  }
});

router.post('/:id/use', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.execute('UPDATE question_bank SET usage_count = usage_count + 1 WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to update usage' });
  } finally {
    if (conn) conn.release();
  }
});

export default router;
