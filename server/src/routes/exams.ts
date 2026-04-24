import { Router, Response } from 'express';
import crypto from 'crypto';
import { pool } from '../database/connection';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const router = Router();

const parseExam = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  components: typeof row.components === 'string' ? JSON.parse(row.components) : (row.components || []),
  totalPoints: parseFloat(row.total_points || '0'),
  tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// GET /api/exams
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [rows] = await conn.execute('SELECT * FROM exams WHERE user_id = ? ORDER BY updated_at DESC', [req.userId]) as any[];
    res.json({ success: true, data: (rows as any[]).map(parseExam) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to get exams' });
  } finally {
    if (conn) conn.release();
  }
});

// GET /api/exams/:id
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [rows] = await conn.execute('SELECT * FROM exams WHERE id = ? AND user_id = ?', [req.params.id, req.userId]) as any[];
    if ((rows as any[]).length === 0) return res.status(404).json({ success: false, error: 'Exam not found' });
    res.json({ success: true, data: parseExam((rows as any[])[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to get exam' });
  } finally {
    if (conn) conn.release();
  }
});

// POST /api/exams
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    const { title, components = [], tags = [] } = req.body;
    const totalPoints = components.reduce((sum: number, c: any) => sum + (c.points || 0), 0);
    const id = crypto.randomUUID();

    conn = await pool.getConnection();
    await conn.execute(
      'INSERT INTO exams (id, user_id, title, components, total_points, tags) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.userId, title, JSON.stringify(components), totalPoints, JSON.stringify(tags)]
    );

    const [rows] = await conn.execute('SELECT * FROM exams WHERE id = ?', [id]) as any[];
    res.status(201).json({ success: true, data: parseExam((rows as any[])[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to create exam' });
  } finally {
    if (conn) conn.release();
  }
});

// PUT /api/exams/:id
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    const { title, components, tags } = req.body;
    const sets: string[] = [];
    const vals: any[] = [];

    if (title !== undefined) { sets.push('title = ?'); vals.push(title); }
    if (components !== undefined) {
      const tp = components.reduce((s: number, c: any) => s + (c.points || 0), 0);
      sets.push('components = ?', 'total_points = ?');
      vals.push(JSON.stringify(components), tp);
    }
    if (tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(tags)); }

    if (sets.length === 0) return res.status(400).json({ success: false, error: 'Nothing to update' });

    vals.push(req.params.id, req.userId);
    conn = await pool.getConnection();
    await conn.execute(`UPDATE exams SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, vals);

    const [rows] = await conn.execute('SELECT * FROM exams WHERE id = ?', [req.params.id]) as any[];
    if ((rows as any[]).length === 0) return res.status(404).json({ success: false, error: 'Exam not found' });
    res.json({ success: true, data: parseExam((rows as any[])[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to update exam' });
  } finally {
    if (conn) conn.release();
  }
});

// DELETE /api/exams/:id
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [result] = await conn.execute('DELETE FROM exams WHERE id = ? AND user_id = ?', [req.params.id, req.userId]) as any[];
    if ((result as any).affectedRows === 0) return res.status(404).json({ success: false, error: 'Exam not found' });
    res.json({ success: true, message: 'Exam deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to delete exam' });
  } finally {
    if (conn) conn.release();
  }
});

export default router;
