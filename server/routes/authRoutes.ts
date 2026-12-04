import { Router, type Response } from 'express';
import { db } from '../db.ts';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  type AuthenticatedRequest,
  type UserRole,
} from '../auth.ts';
import { requireAuth, requireAdmin } from '../middleware.ts';

const router = Router();

/**
 * POST /api/auth/login
 * Authenticate an existing user (Admin, Operative, or Guest) by username and password.
 */
router.post('/login', (req: AuthenticatedRequest, res: Response) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    res.status(400).json({ error: 'Vul zowel je gebruikersnaam als wachtwoord in.' });
    return;
  }

  const cleanUsername = String(username).trim();
  const userRow = db
    .prepare(
      'SELECT id, username, password_hash, role, avatar_badge, preview_mode FROM users WHERE username = ? COLLATE NOCASE'
    )
    .get(cleanUsername) as
    | {
        id: number;
        username: string;
        password_hash: string;
        role: UserRole;
        avatar_badge: string;
        preview_mode: number;
      }
    | undefined;

  if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
    res.status(401).json({ error: 'Ongeldige gebruikersnaam of wachtwoord. Toegang geweigerd.' });
    return;
  }

  db.prepare("UPDATE users SET last_active_at = datetime('now') WHERE id = ?").run(userRow.id);

  const token = createSessionToken({
    id: userRow.id,
    username: userRow.username,
    role: userRow.role,
  });

  res.cookie('syndicate_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 30,
  });

  res.json({
    token,
    user: {
      id: userRow.id,
      username: userRow.username,
      role: userRow.role,
      avatarBadge: userRow.avatar_badge,
      previewMode: Boolean(userRow.preview_mode),
    },
  });
});

/**
 * POST /api/auth/register
 * Disabled for public visitors: Only the Admin user can create accounts via the Admin Panel.
 */
router.post('/register', (_req: AuthenticatedRequest, res: Response) => {
  res.status(403).json({
    error: 'Zelf registreren is uitgeschakeld. Accounts worden uitsluitend aangemaakt door de beheerder.',
  });
});

/**
 * POST /api/auth/change-password
 * Allows any logged-in user (Friend/Operative, Guest, or Admin) to change their own password.
 */
router.post('/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Vul zowel je huidige wachtwoord als een nieuw wachtwoord in.' });
    return;
  }

  if (String(newPassword).trim().length < 4) {
    res.status(400).json({ error: 'Het nieuwe wachtwoord moet minimaal 4 tekens bevatten.' });
    return;
  }

  const userRow = db
    .prepare('SELECT id, password_hash FROM users WHERE id = ?')
    .get(req.user!.id) as { id: number; password_hash: string } | undefined;

  if (!userRow || !verifyPassword(String(currentPassword), userRow.password_hash)) {
    res.status(401).json({ error: 'Het huidige wachtwoord klopt niet.' });
    return;
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hashPassword(String(newPassword).trim()),
    userRow.id
  );

  res.json({ message: 'Je wachtwoord is succesvol gewijzigd.' });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (_req: AuthenticatedRequest, res: Response) => {
  res.clearCookie('syndicate_token');
  res.json({ success: true });
});

/**
 * GET /api/auth/me
 */
router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userRow = db
    .prepare('SELECT id, username, role, avatar_badge, preview_mode, created_at FROM users WHERE id = ?')
    .get(req.user!.id) as {
    id: number;
    username: string;
    role: UserRole;
    avatar_badge: string;
    preview_mode: number;
    created_at: string;
  };

  res.json({
    user: {
      id: userRow.id,
      username: userRow.username,
      role: userRow.role,
      avatarBadge: userRow.avatar_badge,
      previewMode: Boolean(userRow.preview_mode),
      createdAt: userRow.created_at,
    },
  });
});

/**
 * POST /api/auth/preview-mode
 * Admin-only endpoint to toggle Visitor Preview Mode or reset the admin's preview progress.
 */
router.post('/preview-mode', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { enabled, resetProgress } = req.body || {};
  const adminId = req.user!.id;

  if (typeof enabled === 'boolean') {
    db.prepare('UPDATE users SET preview_mode = ? WHERE id = ?').run(enabled ? 1 : 0, adminId);
  }

  if (resetProgress) {
    db.prepare('DELETE FROM user_puzzle_progress WHERE user_id = ?').run(adminId);
    db.prepare('DELETE FROM user_section_unlocks WHERE user_id = ?').run(adminId);
    db.prepare('DELETE FROM activity_logs WHERE user_id = ?').run(adminId);
    db.prepare(
      'UPDATE puzzles SET first_solved_by_user_id = NULL, first_solved_by_name = NULL, first_solved_at = NULL WHERE first_solved_by_user_id = ?'
    ).run(adminId);
    db.prepare(
      "UPDATE sections SET is_globally_unlocked = CASE WHEN unlock_mode = 'always_unlocked' THEN 1 ELSE 0 END, first_unlocked_by_user_id = NULL, first_unlocked_by_name = NULL, first_unlocked_at = NULL, first_unlock_method = NULL WHERE first_unlocked_by_user_id = ?"
    ).run(adminId);
  }

  const updated = db.prepare('SELECT preview_mode FROM users WHERE id = ?').get(adminId) as {
    preview_mode: number;
  };

  res.json({
    previewMode: Boolean(updated.preview_mode),
    message: resetProgress
      ? 'Voorbeeldvoortgang en test-ontgrendelingen zijn gereset.'
      : `Bezoekersvoorbeeld ${updated.preview_mode ? 'geactiveerd' : 'gedeactiveerd'}.`,
  });
});

export default router;
