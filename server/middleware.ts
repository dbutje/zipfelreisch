import type { Response, NextFunction } from 'express';
import { db } from './db.ts';
import { verifySessionToken, type AuthenticatedRequest, type UserRole } from './auth.ts';

export function attachUser(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  try {
    let token = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.syndicate_token) {
      token = req.cookies.syndicate_token;
    }

    if (token) {
      const payload = verifySessionToken(token);
      if (payload) {
        const userRow = db
          .prepare('SELECT id, username, role, preview_mode FROM users WHERE id = ?')
          .get(payload.userId) as
          | { id: number; username: string; role: UserRole; preview_mode: number }
          | undefined;

        if (userRow) {
          req.user = {
            id: userRow.id,
            username: userRow.username,
            role: userRow.role,
            previewMode: Boolean(userRow.preview_mode),
          };
        }
      }
    }
  } catch {
    // Ignore invalid tokens and leave req.user undefined
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please log in to the Syndicate terminal.' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Director clearance required. Unauthorized access attempt logged.' });
    return;
  }
  next();
}
