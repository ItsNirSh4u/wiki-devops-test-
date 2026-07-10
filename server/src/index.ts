import dotenv from 'dotenv';
import path from 'node:path';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import authRoutes from './routes/auth.js';
import wikiRoutes from './routes/wiki.js';
import uploadRoutes from './routes/upload.js';
import { User } from './models/User.js';
import { swaggerSpec } from './swagger.js';

dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wiki-devops';

const app = express();

app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
}));

app.use('/uploads', express.static(path.resolve(import.meta.dirname, '../../uploads')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

app.use('/api/auth', authRoutes);
app.use('/api/pages', wikiRoutes);
app.use('/api/upload', uploadRoutes);

if (process.env.NODE_ENV === 'production') {
  const clientDist = process.env.CLIENT_DIST_PATH || path.join(import.meta.dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

async function seedAdmin() {
  const count = await User.countDocuments();
  if (count === 0) {
    await User.create({ username: 'admin', password: 'admin' });
    console.log('Seeded admin user (admin / admin)');
  }
}

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
    await seedAdmin();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
