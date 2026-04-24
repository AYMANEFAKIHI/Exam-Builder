import { Router, Response } from 'express';
import crypto from 'crypto';
import { pool } from '../database/connection';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const router = Router();

const parseT = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  description: row.description,
  headerComponent: typeof row.header_component === 'string' ? JSON.parse(row.header_component) : row.header_component,
  isPublic: !!row.is_public,
  usageCount: row.usage_count,
  createdAt: row.created_at,
});

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [rows] = await conn.execute('SELECT * FROM templates WHERE user_id = ? OR is_public = 1 ORDER BY created_at DESC', [req.userId]) as any[];
    res.json({ success: true, data: (rows as any[]).map(parseT) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to get templates' });
  } finally {
    if (conn) conn.release();
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    const { name, description, headerComponent, isPublic = false } = req.body;
    const id = crypto.randomUUID();
    conn = await pool.getConnection();
    await conn.execute(
      'INSERT INTO templates (id, user_id, name, description, header_component, is_public) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.userId, name, description || null, JSON.stringify(headerComponent), isPublic ? 1 : 0]
    );
    const [rows] = await conn.execute('SELECT * FROM templates WHERE id = ?', [id]) as any[];
    res.status(201).json({ success: true, data: parseT((rows as any[])[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to create template' });
  } finally {
    if (conn) conn.release();
  }
});

router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [result] = await conn.execute('DELETE FROM templates WHERE id = ? AND user_id = ?', [req.params.id, req.userId]) as any[];
    if ((result as any).affectedRows === 0) return res.status(404).json({ success: false, error: 'Template not found' });
    res.json({ success: true, message: 'Template deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to delete template' });
  } finally {
    if (conn) conn.release();
  }
});

router.post('/:id/use', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.execute('UPDATE templates SET usage_count = usage_count + 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to update usage' });
  } finally {
    if (conn) conn.release();
  }
});

export default router;
