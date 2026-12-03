import { Router, type Response } from 'express';
import { db, getSettingsMap } from '../db.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { requireAuth } from '../middleware.ts';
import {
  buildVisibilityContext,
  isSectionVisibleToUser,
  isPuzzleVisibleToUser,
} from '../visibility.ts';

const router = Router();

function safeParseIds(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(Number).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function isAssignedToUser(assignedJson: string, userId: number): boolean {
  const ids = safeParseIds(assignedJson);
  return ids.length === 0 || ids.includes(userId);
}

function getPublicSafeSettings(settings: Record<string, string>) {
  const showDemo = settings.show_demo_credentials === 'true';
  const groupName =
    (settings.group_name && settings.group_name.trim()) ||
    (settings.site_codename && settings.site_codename.trim()) ||
    'Syndicate Zipfelkrötenfrosch';
  const agencyName =
    (settings.agency_name && settings.agency_name.trim()) ||
    'Directoraat der Inlichtingendienst';

  let uiTexts: Record<string, string> = {};
  try {
    const parsed = JSON.parse(settings.ui_texts_json || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      uiTexts = parsed;
    }
  } catch {
    uiTexts = {};
  }

  return {
    site_title: settings.site_title || 'OPERATIE: ONBEKEND',
    group_name: groupName,
    agency_name: agencyName,
    site_codename: settings.site_codename || groupName.toUpperCase(),
    intro_message:
      settings.intro_message ||
      'Er is een geheime opdracht voorbereid. Jouw doel is om de bestemming te achterhalen. Alle informatie is geheim. Toegang moet worden verdiend.',
    mission_briefing_subtext: settings.mission_briefing_subtext || '',
    mission_status_label: settings.mission_status_label || 'ACTIEF ONDERZOEK // FASE I',
    countdown_enabled: settings.countdown_enabled === 'true',
    countdown_date: settings.countdown_date || '',
    countdown_heading: settings.countdown_heading || 'TIJD TOT VERTREK',
    countdown_completed_message:
      settings.countdown_completed_message ||
      'DE OPERATIE IS BEGONNEN. VERZAMEL OP DE AANGEWEZEN COÖRDINATEN.',
    visual_theme: settings.visual_theme || 'zipfel_syndicate',
    footer_text:
      settings.footer_text || `GEHEIME TERMINAL // ${agencyName.toUpperCase()}`,
    show_demo_credentials: showDemo,
    ui_texts: uiTexts,
    demo_hint: showDemo
      ? {
          friendUsername: 'AgentKroete',
          friendPassword: 'zipfel123',
          secondFriendUsername: 'AgentLukas',
          secondFriendPassword: 'zipfel123',
          adminUsername: process.env.ADMIN_USERNAME || 'Director',
          adminPassword: process.env.ADMIN_PASSWORD || 'zipfel-admin',
        }
      : null,
  };
}

/**
 * GET /api/public/bootstrap
 * Returns public branding & theme configuration before or after login.
 */
router.get('/bootstrap', (_req: AuthenticatedRequest, res: Response) => {
  const settings = getSettingsMap();
  res.json({
    settings: getPublicSafeSettings(settings),
  });
});

/**
 * GET /api/public/dashboard
 * Returns full mission status, progress indicators, recent syndicate breakthroughs, and operative leaderboard.
 */
router.get('/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const settings = getSettingsMap();

  const allVisibleSections = db
    .prepare(
      'SELECT id, title, unlock_mode, unlock_scope, is_visible, is_globally_unlocked, assigned_user_ids_json, visibility_mode, visible_after_section_id, visible_after_puzzle_id, reveal_scope, first_unlocked_by_name, first_unlocked_at FROM sections WHERE is_visible = 1 ORDER BY display_order ASC, id ASC'
    )
    .all() as Array<any>;

  const visCtx = buildVisibilityContext(userId);

  // Filter sections visible to this user
  const visibleSections = allVisibleSections.filter((s) =>
    isSectionVisibleToUser(s, userId, visCtx)
  );

  const userSectionUnlockIds = new Set(
    (
      db
        .prepare('SELECT section_id FROM user_section_unlocks WHERE user_id = ?')
        .all(userId) as Array<{ section_id: number }>
    ).map((r) => r.section_id)
  );

  let unlockedSectionsCount = 0;
  let globallyUnlockedSectionsCount = 0;

  for (const sec of visibleSections) {
    const isUnlocked =
      sec.unlock_mode === 'always_unlocked' ||
      ((sec.unlock_scope === 'global' || sec.unlock_scope === 'consensus') &&
        sec.is_globally_unlocked === 1) ||
      (sec.unlock_scope === 'individual' && userSectionUnlockIds.has(sec.id));

    if (isUnlocked) unlockedSectionsCount++;
    if (
      (sec.unlock_scope === 'global' || sec.unlock_scope === 'consensus') &&
      (sec.is_globally_unlocked === 1 || sec.unlock_mode === 'always_unlocked')
    ) {
      globallyUnlockedSectionsCount++;
    }
  }

  // Active puzzles accessible to this user
  const allActivePuzzles = db
    .prepare(
      'SELECT id, title, is_active, assigned_user_ids_json, is_hidden_initially, visible_after_section_id, first_solved_by_name, first_solved_at FROM puzzles WHERE is_active = 1 ORDER BY display_order ASC, id ASC'
    )
    .all() as Array<any>;

  const activePuzzles = allActivePuzzles.filter((p) =>
    isPuzzleVisibleToUser(p, userId, visCtx)
  );

  const solvedPuzzleIds = new Set(
    (
      db
        .prepare('SELECT puzzle_id FROM user_puzzle_progress WHERE user_id = ? AND is_solved = 1')
        .all(userId) as Array<{ puzzle_id: number }>
    ).map((r) => r.puzzle_id)
  );

  let solvedPuzzlesCount = 0;
  for (const p of activePuzzles) {
    if (solvedPuzzleIds.has(p.id)) solvedPuzzlesCount++;
  }

  const totalMilestones = visibleSections.length + activePuzzles.length;
  const completedMilestones = unlockedSectionsCount + solvedPuzzlesCount;
  const overallProgressPercent =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const activityLogs = db
    .prepare(
      'SELECT id, username, event_type, target_title, details, is_first_blood, created_at FROM activity_logs ORDER BY id DESC LIMIT 20'
    )
    .all();

  const participants = db
    .prepare(
      "SELECT id, username, role, avatar_badge, created_at, last_active_at FROM users WHERE role IN ('operative', 'guest', 'participant') OR id = ? ORDER BY created_at ASC"
    )
    .all(userId) as Array<{
    id: number;
    username: string;
    role: string;
    avatar_badge: string;
    created_at: string;
    last_active_at: string;
  }>;

  const leaderboard = participants
    .map((u) => {
      const userPuzzles = allActivePuzzles.filter((p) =>
        isAssignedToUser(p.assigned_user_ids_json, u.id)
      );
      const userSolvedSet = new Set(
        (
          db
            .prepare(
              'SELECT puzzle_id FROM user_puzzle_progress WHERE user_id = ? AND is_solved = 1'
            )
            .all(u.id) as Array<{ puzzle_id: number }>
        ).map((r) => r.puzzle_id)
      );
      const solvedCount = userPuzzles.filter((p) => userSolvedSet.has(p.id)).length;

      const indivUnlocks = new Set(
        (
          db
            .prepare('SELECT section_id FROM user_section_unlocks WHERE user_id = ?')
            .all(u.id) as Array<{ section_id: number }>
        ).map((r) => r.section_id)
      );

      const userSections = allVisibleSections.filter((s) =>
        isAssignedToUser(s.assigned_user_ids_json, u.id)
      );
      let userSectionsUnlocked = 0;
      for (const sec of userSections) {
        if (
          sec.unlock_mode === 'always_unlocked' ||
          ((sec.unlock_scope === 'global' || sec.unlock_scope === 'consensus') &&
            sec.is_globally_unlocked === 1) ||
          (sec.unlock_scope === 'individual' && indivUnlocks.has(sec.id))
        ) {
          userSectionsUnlocked++;
        }
      }

      const firstBloodPuzzles = (
        db
          .prepare('SELECT COUNT(*) as c FROM puzzles WHERE first_solved_by_user_id = ? AND is_active = 1')
          .get(u.id) as { c: number }
      ).c;

      const firstBloodSections = (
        db
          .prepare('SELECT COUNT(*) as c FROM sections WHERE first_unlocked_by_user_id = ? AND is_visible = 1')
          .get(u.id) as { c: number }
      ).c;

      return {
        id: u.id,
        username: u.username,
        role: u.role,
        avatarBadge: u.avatar_badge,
        solvedPuzzlesCount: solvedCount,
        unlockedSectionsCount: userSectionsUnlocked,
        firstBloodCount: firstBloodPuzzles + firstBloodSections,
        lastActiveAt: u.last_active_at,
      };
    })
    .sort((a, b) => {
      if (b.solvedPuzzlesCount !== a.solvedPuzzlesCount) return b.solvedPuzzlesCount - a.solvedPuzzlesCount;
      if (b.firstBloodCount !== a.firstBloodCount) return b.firstBloodCount - a.firstBloodCount;
      return b.unlockedSectionsCount - a.unlockedSectionsCount;
    });

  res.json({
    settings: getPublicSafeSettings(settings),
    stats: {
      totalSections: visibleSections.length,
      unlockedSectionsCount,
      globallyUnlockedSectionsCount,
      totalPuzzles: activePuzzles.length,
      solvedPuzzlesCount,
      overallProgressPercent,
    },
    activityLogs,
    leaderboard,
  });
});

export default router;
