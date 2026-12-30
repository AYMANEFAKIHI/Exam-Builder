import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../database/connection';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '24h';

// POST /api/auth/register
router.post('/register', async (req, res: Response) => {
  let conn;
  try {
    const { email, password, firstName, lastName, institution } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    conn = await pool.getConnection();

    const [existing] = await conn.execute('SELECT id FROM users WHERE email = ?', [email]) as any[];
    if ((existing as any[]).length > 0) {
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await conn.execute(
      'INSERT INTO users (id, email, password_hash, first_name, last_name, institution) VALUES (?, ?, ?, ?, ?, ?)',
      [id, email, passwordHash, firstName, lastName, institution || null]
    );

    const [rows] = await conn.execute(
      'SELECT id, email, first_name, last_name, institution, created_at FROM users WHERE id = ?',
      [id]
    ) as any[];
    const user = (rows as any[])[0];

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES } as any);

    res.status(201).json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, institution: user.institution, createdAt: user.created_at },
        token,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'Registration failed' });
  } finally {
    if (conn) conn.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res: Response) => {
  let conn;
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    conn = await pool.getConnection();
    const [rows] = await conn.execute('SELECT * FROM users WHERE email = ?', [email]) as any[];

    if ((rows as any[]).length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const user = (rows as any[])[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES } as any);

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, institution: user.institution, createdAt: user.created_at },
        token,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Login failed' });
  } finally {
    if (conn) conn.release();
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res: Response) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, error: 'Token required' });
  try {
    // An expired token can be renewed for 7 days, then the user signs in again.
    const decoded = jwt.verify(token, JWT_SECRET, { clockTolerance: 7 * 24 * 3600 }) as { userId: string };
    const newToken = jwt.sign({ userId: decoded.userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES } as any);
    res.json({ success: true, data: { token: newToken } });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const [rows] = await conn.execute(
      'SELECT id, email, first_name, last_name, institution, created_at FROM users WHERE id = ?',
      [req.userId]
    ) as any[];

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const user = (rows as any[])[0];
    res.json({
      success: true,
      data: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, institution: user.institution, createdAt: user.created_at },
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ success: false, error: 'Failed to get user' });
  } finally {
    if (conn) conn.release();
  }
});

export default router;
