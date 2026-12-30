import { pool } from './connection';

export const initDatabase = async () => {
  const conn = await pool.getConnection();
  try {
    console.log('🔄 Initializing MySQL database...');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id CHAR(36) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        institution VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exams (
        id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        components LONGTEXT NOT NULL,
        total_points DECIMAL(10,2) DEFAULT 0,
        tags LONGTEXT DEFAULT NULL,
        share_token VARCHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY unique_share_token (share_token),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Add share_token if table already exists without it
    await conn.query(`
      ALTER TABLE exams ADD COLUMN IF NOT EXISTS share_token VARCHAR(36) NULL;
    `).catch(() => {});

    await conn.query(`
      CREATE TABLE IF NOT EXISTS question_bank (
        id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        component LONGTEXT NOT NULL,
        tags LONGTEXT NOT NULL,
        difficulty VARCHAR(20) DEFAULT NULL,
        subject VARCHAR(100) DEFAULT NULL,
        usage_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS templates (
        id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT DEFAULT NULL,
        header_component LONGTEXT NOT NULL,
        is_public TINYINT(1) DEFAULT 0,
        usage_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exam_versions (
        id CHAR(36) NOT NULL,
        exam_id CHAR(36) NOT NULL,
        label VARCHAR(200) NOT NULL,
        components LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exam_scores (
        id CHAR(36) NOT NULL,
        exam_id CHAR(36) NOT NULL,
        student_name VARCHAR(200) NOT NULL,
        score DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // AI requests per user and per UTC day (routes/ai.ts)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS ai_usage (
        user_id CHAR(36) NOT NULL,
        day DATE NOT NULL,
        requests INT NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, day),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log('✅ Database ready');
  } catch (error) {
    console.error('❌ Database init failed:', error);
    throw error;
  } finally {
    conn.release();
  }
};
