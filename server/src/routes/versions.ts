import { Router, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requireExamOwner } from '../middleware/examOwner';
import crypto from 'crypto';

const router = Router();

// Older versions were stored JSON-encoded more than once: unwrap until it is the array.
const parseComponents = (value: any): any[] => {
  while (typeof value === 'string') value = JSON.parse(value);
  return value;
};

// POST /api/exams/:id/versions  → save current state as a named version
router.post('/:id/versions', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { label } = req.body; // e.g. "v2 - Session printemps"
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT user_id, title, components FROM exams WHERE id = ?', [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    if (rows[0].user_id !== req.userId) return res.status(403).json({ success: false, error: 'Forbidden' });

    const versionId = crypto.randomUUID();
    const versionLabel = label || `Version du ${new Date().toLocaleDateString('fr-FR')}`;

    await pool.query(
      `INSERT INTO exam_versions (id, exam_id, label, components, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [versionId, id, versionLabel, JSON.stringify(parseComponents(rows[0].components))]
    );

    res.status(201).json({ success: true, data: { id: versionId, label: versionLabel } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/exams/:id/versions  → list all versions
router.get('/:id/versions', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT user_id FROM exams WHERE id = ?', [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    if (rows[0].user_id !== req.userId) return res.status(403).json({ success: false, error: 'Forbidden' });

    const [versions] = await pool.query<RowDataPacket[]>(
      'SELECT id, label, created_at FROM exam_versions WHERE exam_id = ? ORDER BY created_at DESC',
      [id]
    );
    res.json({ success: true, data: versions });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/exams/:id/versions/:versionId/restore  → restore a version
router.post('/:id/versions/:versionId/restore', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id, versionId } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT user_id FROM exams WHERE id = ?', [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    if (rows[0].user_id !== req.userId) return res.status(403).json({ success: false, error: 'Forbidden' });

    const [vRows] = await pool.query<RowDataPacket[]>(
      'SELECT components FROM exam_versions WHERE id = ? AND exam_id = ?', [versionId, id]
    );
    if (!vRows.length) return res.status(404).json({ success: false, error: 'Version not found' });
    const components = parseComponents(vRows[0].components);

    await pool.query(
      'UPDATE exams SET components = ?, total_points = ?, updated_at = NOW() WHERE id = ?',
      [JSON.stringify(components), components.reduce((sum, c) => sum + (c.points || 0), 0), id]
    );

    res.json({ success: true, message: 'Version restored' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// DELETE /api/exams/:id/versions/:versionId
router.delete('/:id/versions/:versionId', authenticateToken, requireExamOwner, async (req: AuthRequest, res: Response) => {
  const { id, versionId } = req.params;
  try {
    await pool.query('DELETE FROM exam_versions WHERE id = ? AND exam_id = ?', [versionId, id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
