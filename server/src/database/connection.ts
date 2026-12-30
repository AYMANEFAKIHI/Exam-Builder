import mysql from 'mysql2/promise';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';

// Try multiple paths for .env
const possibleEnvPaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
];

for (const envPath of possibleEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

// TIDB_* values are set by the TiDB Cloud integration on Vercel
const { env } = process;

export const pool = mysql.createPool({
  host: env.TIDB_HOST || env.DB_HOST || 'localhost',
  port: parseInt(env.TIDB_PORT || env.DB_PORT || '3306'),
  database: env.TIDB_DATABASE || env.DB_NAME || 'exam_builder',
  user: env.TIDB_USER || env.DB_USER || 'root',
  password: env.TIDB_PASSWORD || env.DB_PASSWORD || '',
  ssl: env.TIDB_HOST || env.DB_SSL === 'true' ? {} : undefined, // most hosted MySQL services need it
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
