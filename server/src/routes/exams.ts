import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { pool } from '../database/connection';
import { AuthRequest, authenticateToken } from '../middleware/auth';
import { requireExamOwner } from '../middleware/examOwner';

const router = Router();

const parseExam = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  components: typeof row.components === 'string' ? JSON.parse(row.components) : (row.components || []),
  totalPoints: parseFloat(row.total_points || '0'),
  tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
  shareToken: row.share_token,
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

    const [rows] = await conn.execute('SELECT * FROM exams WHERE id = ? AND user_id = ?', [req.params.id, req.userId]) as any[];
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

// ─── Share / Public link ──────────────────────────────────────────────────────

// POST /api/exams/:id/share  → generate or return a share token
router.post('/:id/share', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, user_id, share_token FROM exams WHERE id = ?', [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    if (rows[0].user_id !== req.userId) return res.status(403).json({ success: false, error: 'Forbidden' });

    let token = rows[0].share_token;
    if (!token) {
      token = crypto.randomUUID();
      await pool.query('UPDATE exams SET share_token = ? WHERE id = ?', [token, id]);
    }

    res.json({ success: true, data: { shareToken: token } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// DELETE /api/exams/:id/share  → revoke the share link
router.delete('/:id/share', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT user_id FROM exams WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Not found' });
    if (rows[0].user_id !== req.userId) return res.status(403).json({ success: false, error: 'Forbidden' });
    await pool.query('UPDATE exams SET share_token = NULL WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/public/exam/:token  → read-only exam view (no auth)
router.get('/public/:token', async (req: Request, res: Response) => {
  const { token } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, title, components, total_points, tags FROM exams WHERE share_token = ?', [token]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Link expired or invalid' });
    const exam = rows[0];
    res.json({
      success: true,
      data: {
        id: exam.id,
        title: exam.title,
        components: typeof exam.components === 'string' ? JSON.parse(exam.components) : exam.components,
        totalPoints: exam.total_points,
        tags: typeof exam.tags === 'string' ? JSON.parse(exam.tags) : exam.tags,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/exams/:id/scores  → load saved student scores
router.get('/:id/scores', authenticateToken, requireExamOwner, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, student_name, score, created_at FROM exam_scores WHERE exam_id = ? ORDER BY created_at ASC',
      [id]
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/exams/:id/scores  → save student scores (replaces all)
router.post('/:id/scores', authenticateToken, requireExamOwner, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { students } = req.body; // [{ name, score }]
  if (!Array.isArray(students)) return res.status(400).json({ success: false, error: 'students array required' });
  try {
    // Delete existing then re-insert
    await pool.query('DELETE FROM exam_scores WHERE exam_id = ?', [id]);
    if (students.length > 0) {
      const values = students.map((s: { name: string; score: number }) => [
        crypto.randomUUID(), id, s.name, s.score
      ]);
      await pool.query(
        'INSERT INTO exam_scores (id, exam_id, student_name, score) VALUES ?',
        [values]
      );
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});
