import { Router, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import crypto from 'crypto';

const router = Router();

// ── GET /api/templates ─────────────────────────────────────────────────────
// Returns own templates + all public templates
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, user_id, name, description, header_component, is_public, usage_count, created_at
       FROM templates
       WHERE user_id = ? OR is_public = 1
       ORDER BY is_public ASC, usage_count DESC, created_at DESC`,
      [req.userId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── GET /api/templates/public ──────────────────────────────────────────────
// Public only (no auth required)
router.get('/public', async (_req, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, name, description, header_component, usage_count, created_at
       FROM templates WHERE is_public = 1
       ORDER BY usage_count DESC, created_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── GET /api/templates/:id ─────────────────────────────────────────────────
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM templates WHERE id = ? AND (user_id = ? OR is_public = 1)',
      [id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── POST /api/templates ────────────────────────────────────────────────────
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { name, description = '', headerComponent, isPublic = false } = req.body;
  if (!name || !headerComponent)
    return res.status(400).json({ success: false, error: 'name and headerComponent are required' });

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO templates (id, user_id, name, description, header_component, is_public, usage_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, NOW())`,
      [id, req.userId, name, description, JSON.stringify(headerComponent), isPublic ? 1 : 0]
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM templates WHERE id = ?', [id]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── PUT /api/templates/:id ─────────────────────────────────────────────────
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, description, headerComponent, isPublic, usageCount } = req.body;

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM templates WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (!rows.length) return res.status(403).json({ success: false, error: 'Forbidden' });

    const updates: string[] = [];
    const values: any[] = [];
    if (name !== undefined)            { updates.push('name = ?');             values.push(name); }
    if (description !== undefined)     { updates.push('description = ?');      values.push(description); }
    if (headerComponent !== undefined) { updates.push('header_component = ?'); values.push(JSON.stringify(headerComponent)); }
    if (isPublic !== undefined)        { updates.push('is_public = ?');        values.push(isPublic ? 1 : 0); }
    if (usageCount !== undefined)      { updates.push('usage_count = ?');      values.push(usageCount); }

    if (updates.length === 0)
      return res.status(400).json({ success: false, error: 'Nothing to update' });

    values.push(id);
    await pool.query(`UPDATE templates SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query<RowDataPacket[]>('SELECT * FROM templates WHERE id = ?', [id]);
    res.json({ success: true, data: updated[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── POST /api/templates/:id/use ────────────────────────────────────────────
// Increment usage when a template is applied to an exam
router.post('/:id/use', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await pool.query(
      'UPDATE templates SET usage_count = usage_count + 1 WHERE id = ?', [id]
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// ── DELETE /api/templates/:id ──────────────────────────────────────────────
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM templates WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, error: 'Not found or not yours' });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
