import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import dotenv from 'dotenv';
import { initDatabase } from './db.ts';
import { attachUser } from './middleware.ts';
import authRoutes from './routes/authRoutes.ts';
import publicRoutes from './routes/publicRoutes.ts';
import puzzleRoutes from './routes/puzzleRoutes.ts';
import sectionRoutes from './routes/sectionRoutes.ts';
import adminRoutes from './routes/adminRoutes.ts';

dotenv.config();

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(cookieParser());
app.use(attachUser);

// Serve uploaded files
const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/puzzles', puzzleRoutes);
app.use('/api/sections', sectionRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ONLINE', syndicate: 'ZIPFELKRÖTENFROSCH' });
});

// Serve production frontend if built
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  let lanIp = 'localhost';
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        lanIp = net.address;
        break;
      }
    }
  }
  console.log(`\n🐸 [SYNDICATE TERMINAL ONLINE] Operation Zipfelkrötenfrosch API listening on:`);
  console.log(`   ➜ Local PC:      http://localhost:${PORT}`);
  console.log(`   ➜ Phone / LAN:   http://${lanIp}:${PORT} (or http://${lanIp}:5173 in dev mode)\n`);
});

export default app;
