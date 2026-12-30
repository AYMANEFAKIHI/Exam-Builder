import { Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../database/connection';
import { AuthRequest } from './auth';

// For /:id/... routes on data attached to an exam. Use after authenticateToken.
export const requireExamOwner = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM exams WHERE id = ? AND user_id = ?', [req.params.id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Exam not found' });
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
