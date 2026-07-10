import type { Request, Response, NextFunction } from 'express';

declare module 'express-session' {
  interface SessionData {
    isAuthenticated?: boolean;
    user?: { id: string; username: string };
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.isAuthenticated) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
}
