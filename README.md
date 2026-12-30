# ExamBuilder

A web app for teachers to write, lay out and export exams, with an AI assistant that suggests questions. The interface works in French, English and Arabic.

**Live:** https://exam-builder-orpin.vercel.app · **Case study:** https://www.aymanefakihi.com/projects/exambuilder

![ExamBuilder](https://www.aymanefakihi.com/projects/exambuilder.png)

## Features

- Drag-and-drop editor with 29 block types and a live A4 preview
- AI assistant that writes questions, reviews an exam and drafts its answer key
- Question bank, templates, saved versions and read-only share links
- PDF and Word export

## How it is built

| Part | Technology |
|---|---|
| Client | React, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, TypeScript |
| Database | MySQL (TiDB Cloud in production) |
| AI | Groq, called from the server only |
| Hosting | Vercel: the static client plus the API as one function |

## Security choices

- The AI key stays on the server. The browser only talks to this API.
- Exams, versions and scores are checked against their owner on every request.
- Each user gets 30 AI requests a day. The check and the count are one database update, so parallel requests cannot exceed it.

## Run it locally

You need Node.js and a MySQL database.

```bash
npm run install:all
npm run dev
```

Create a `.env` file at the root first. [START.md](START.md) (in French) lists the variables and explains deployment. The tables are created when the server starts.

## Known limits

- There are no automated tests yet.
- One person can still open several accounts.
