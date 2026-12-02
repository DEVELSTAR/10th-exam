import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { testConnection } from './config/db.js';
import dashboardRoutes from './routes/dashboard.js';
import subjectsRoutes from './routes/subjects.js';
import lessonsRoutes from './routes/lessons.js';
import questionsRoutes from './routes/questions.js';
import aiRoutes, { getGeminiApiKey } from './routes/ai.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'UP Board 10th Exam Tracker API',
    gemini_configured: Boolean(getGeminiApiKey()),
    gemini_model: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  });
});

app.get('/api/db-status', async (req, res) => {
  const ok = await testConnection();
  res.json({
    connected: ok,
    host: process.env.DB_HOST || '127.0.0.1',
    database: process.env.DB_NAME || 'tenth_exam_db',
  });
});

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/subjects', subjectsRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/ai', aiRoutes);

// Serve built React frontend in production / cPanel single-port mode
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
          <head><title>UP Board 10th Tracker API</title></head>
          <body style="font-family:sans-serif;text-align:center;padding:50px;">
            <h2>UP Board 10th Exam Tracker API is Running</h2>
            <p>Run <code>npm run build</code> or start Vite dev server on port 5173.</p>
          </body>
        </html>
      `);
    }
  });
});

app.listen(PORT, async () => {
  console.log(`[10th-Exam Server] Listening on port ${PORT}`);
  await testConnection();
});
