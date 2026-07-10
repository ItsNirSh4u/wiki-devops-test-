import { Router } from 'express';
import type { Request, Response } from 'express';
import { User } from '../models/User.js';

const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const user = await User.findOne({ username: username.toLowerCase().trim() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    req.session.isAuthenticated = true;
    req.session.user = { id: user._id.toString(), username: user.username };
    res.json({ authenticated: true, username: user.username });
  } catch {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, password, adminPassword } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }
    if (adminPassword !== process.env.EDITOR_PASSWORD) {
      return res.status(403).json({ error: 'Invalid admin password' });
    }
    const existing = await User.findOne({ username: username.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    const user = new User({ username: username.toLowerCase().trim(), password });
    await user.save();
    res.status(201).json({ message: 'User created', username: user.username });
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/logout', (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.json({ authenticated: false });
  });
});

router.get('/me', (req: Request, res: Response) => {
  res.json({
    authenticated: !!req.session.isAuthenticated,
    username: req.session.user?.username || null,
  });
});

export default router;
