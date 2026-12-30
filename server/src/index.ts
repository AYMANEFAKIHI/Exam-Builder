import path from 'path';
import express from 'express';
import app from './app';
import { initDatabase } from './database/init';

const PORT = process.env.PORT || 5001;

// In production this server also serves the built client
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/^\/(?!api\/)/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));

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
