import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { checkHealth } from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import topicRoutes from './routes/topicRoutes.js';
import classRoutes from './routes/classRoutes.js';
import zoomRoutes from './routes/zoomRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import parentRoutes from './routes/parentRoutes.js';
import { createLearningTables } from './scripts/create_learning_tables.js';

// Auto-create learning tables on startup
createLearningTables().catch(err => console.error('Learning tables init error:', err));

const app = express();

// Ensure local upload storage exists and expose statically
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Standard middlewares
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json({ limit: '55mb' }));
app.use(express.urlencoded({ limit: '55mb', extended: true }));

// Request logging in development
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.url.startsWith('/api')) {
      console.log(`[${req.method}] ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Database health check
app.get('/api/health', async (req, res) => {
  const health = await checkHealth();
  res.status(health.connected ? 200 : 500).json(health);
});

// API Routes mounting
app.use('/api', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/zoom', zoomRoutes);
app.use('/api', adminRoutes);
app.use('/api/lessons', learningRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/parent', parentRoutes);

// 404 handler for unhandled /api calls
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global centralized error handling middleware
app.use((err, req, res, _next) => {
  console.error('API Error:', err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

export default app;
