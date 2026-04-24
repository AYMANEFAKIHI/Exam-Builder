import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';

// Try multiple possible .env locations (handles Windows path quirks)
const possibleEnvPaths = [
  path.resolve(__dirname, '../../.env'),       // ts-node: src/ -> server/ -> root
  path.resolve(__dirname, '../../../.env'),    // compiled dist/: dist/ -> server/ -> root
  path.resolve(process.cwd(), '.env'),         // running from root
  path.resolve(process.cwd(), '../.env'),      // running from server/
];

let envLoaded = false;
for (const envPath of possibleEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    console.log(`✅ Loaded .env from: ${envPath}`);
    envLoaded = true;
    break;
  }
}
if (!envLoaded) {
  console.warn('⚠️  No .env file found! Using defaults.');
}

import express from 'express';
import cors from 'cors';
import { initDatabase } from './database/init';
import authRoutes from './routes/auth';
import examRoutes from './routes/exams';
import questionRoutes from './routes/questions';
import templateRoutes from './routes/templates';

const app = express();
const PORT = process.env.PORT || 5000;

console.log('📋 DB Config:', {
  host: process.env.DB_HOST || '(not set)',
  port: process.env.DB_PORT || '(not set)',
  database: process.env.DB_NAME || '(not set)',
  user: process.env.DB_USER || '(not set)',
  password: process.env.DB_PASSWORD ? '***' : '❌ NOT SET',
});

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/question-bank', questionRoutes);
app.use('/api/templates', templateRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const start = async () => {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

start();
