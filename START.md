# Exam Builder — MySQL 8.0 Edition

## First time setup

### 1. Create the MySQL database
Open MySQL Workbench or your MySQL client and run:
```sql
CREATE DATABASE exam_builder CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
That's it — the tables are created automatically when the server starts.

### 2. Check your .env (already configured)
The `.env` file in the root folder already has your settings:
```
DB_HOST=localhost
DB_PORT=3307
DB_NAME=exam_builder
DB_USER=root
DB_PASSWORD=root123
```

### 3. Install dependencies (only once)
```bash
npm run install:all
```

### 4. Run everything
```bash
npm run dev
```

This starts:
- **Backend** on http://localhost:5000  
- **Frontend** on http://localhost:5173  

Open http://localhost:5173 in your browser. Register a new account and start building exams!

---

## Project structure
```
exam-builder/
├── .env                  ← your database & JWT config
├── package.json          ← root: "npm run dev" starts both
├── server/               ← Express + MySQL2 backend
│   └── src/
│       ├── index.ts
│       ├── database/     ← connection + auto table creation
│       ├── middleware/    ← JWT auth
│       └── routes/       ← auth, exams, questions, templates
└── client/               ← React + Vite frontend
    └── src/
        ├── types.ts       ← all shared TypeScript types
        ├── lib/api.ts     ← axios client (proxied via Vite)
        ├── store/         ← zustand state (auth, exams)
        └── pages/         ← Login, Register, Dashboard, etc.
```
