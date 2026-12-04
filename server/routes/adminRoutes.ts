import { Router, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { db, getSettingsMap } from '../db.ts';
import { hashPassword, type AuthenticatedRequest, type UserRole } from '../auth.ts';
import { requireAuth, requireAdmin } from '../middleware.ts';

const router = Router();

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

router.use(requireAuth, requireAdmin);

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw || '') as T;
  } catch {
    return fallback;
  }
}

function normalizeRole(roleInput: any): UserRole {
  const r = String(roleInput || 'operative').toLowerCase().trim();
  if (r === 'admin') return 'admin';
  if (r === 'guest') return 'guest';
  return 'operative';
}

/**
 * GET /api/admin/overview
 */
router.get('/overview', (_req: AuthenticatedRequest, res: Response) => {
  const settings = getSettingsMap();

  const puzzlesRaw = db
    .prepare('SELECT * FROM puzzles ORDER BY display_order ASC, id ASC')
    .all() as Array<Record<string, any>>;

  const puzzles = puzzlesRaw.map((p) => ({
    id: p.id,
    title: p.title,
    puzzleType: p.puzzle_type,
    difficulty: p.difficulty,
    description: p.description,
    instructions: p.instructions,
    imageUrl: p.image_url,
    audioUrl: p.audio_url,
    videoUrl: p.video_url,
    attachments: safeParseJson(p.attachments_json, []),
    acceptedAnswers: safeParseJson<string[]>(p.accepted_answers_json, []),
    hints: safeParseJson<string[]>(p.hints_json, []),
    hintUnlockMode: p.hint_unlock_mode,
    hintAttemptsThreshold: p.hint_attempts_threshold,
    successMessage: p.success_message,
    explanation: p.explanation,
    nextClueText: p.next_clue_text,
    unlocksSectionId: p.unlocks_section_id,
    sectionId: p.section_id,
    requiresSectionId: p.requires_section_id || null,
    assignedUserIds: safeParseJson<number[]>(p.assigned_user_ids_json, []).map(Number),
    widgetConfig: safeParseJson<Record<string, any>>(p.widget_config_json, {}),
    isHiddenInitially: Boolean(p.is_hidden_initially),
    visibleAfterSectionId: p.visible_after_section_id || null,
    revealsSectionIds: safeParseJson<number[]>(p.reveals_section_ids_json, []).map(Number),
    revealsPuzzleIds: safeParseJson<number[]>(p.reveals_puzzle_ids_json, []).map(Number),
    displayOrder: p.display_order,
    isActive: Boolean(p.is_active),
    firstSolvedByName: p.first_solved_by_name,
    firstSolvedAt: p.first_solved_at,
  }));

  const sectionsRaw = db
    .prepare('SELECT * FROM sections ORDER BY display_order ASC, id ASC')
    .all() as Array<Record<string, any>>;

  const sections = sectionsRaw.map((s) => {
    const rawConsensus = safeParseJson<
      Array<{ userId: number; username: string; passwordPlain?: string }>
    >(s.consensus_keys_json, []);

    return {
      id: s.id,
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      teaserImageUrl: s.teaser_image_url || '',
      unlockMode: s.unlock_mode,
      unlockScope: s.unlock_scope,
      hasPassword: Boolean(s.password_hash && s.password_hash.length > 0),
      passwordPlainHint: s.password_plain_hint || '',
      assignedUserIds: safeParseJson<number[]>(s.assigned_user_ids_json, []).map(Number),
      consensusKeys: rawConsensus.map((k) => ({
        userId: Number(k.userId),
        username: k.username,
        passwordPlain: k.passwordPlain || '',
      })),
      visibilityMode: s.visibility_mode || 'always_visible',
      visibleAfterSectionId: s.visible_after_section_id || null,
      visibleAfterPuzzleId: s.visible_after_puzzle_id || null,
      revealScope: s.reveal_scope || 'global',
      missionStatusOnUnlock: s.mission_status_on_unlock || '',
      embeddedPuzzleIds: puzzlesRaw
        .filter((p) => Number(p.section_id) === Number(s.id))
        .map((p) => Number(p.id)),
      content: s.content,
      additionalClues: safeParseJson(s.additional_clues_json, []),
      imageUrl: s.image_url,
      images: safeParseJson<string[]>(s.images_json, []),
      videoUrl: s.video_url,
      attachments: safeParseJson(s.attachments_json, []),
      displayOrder: s.display_order,
      isVisible: Boolean(s.is_visible),
      isGloballyUnlocked: Boolean(s.is_globally_unlocked),
      firstUnlockedByName: s.first_unlocked_by_name,
      firstUnlockedAt: s.first_unlocked_at,
      firstUnlockMethod: s.first_unlock_method,
    };
  });

  const usersRaw = db
    .prepare(
      'SELECT id, username, role, avatar_badge, preview_mode, created_at, last_active_at FROM users ORDER BY role ASC, created_at ASC'
    )
    .all() as Array<{
    id: number;
    username: string;
    role: string;
    avatar_badge: string;
    preview_mode: number;
    created_at: string;
    last_active_at: string;
  }>;

  const participants = usersRaw.map((u) => {
    const solvedPuzzles = db
      .prepare(
        'SELECT upp.puzzle_id as id, p.title, upp.solved_at, upp.failed_attempts FROM user_puzzle_progress upp JOIN puzzles p ON p.id = upp.puzzle_id WHERE upp.user_id = ? AND upp.is_solved = 1'
      )
      .all(u.id);

    const failedPuzzles = db
      .prepare(
        'SELECT upp.puzzle_id as id, p.title, upp.failed_attempts FROM user_puzzle_progress upp JOIN puzzles p ON p.id = upp.puzzle_id WHERE upp.user_id = ? AND upp.is_solved = 0 AND upp.failed_attempts > 0'
      )
      .all(u.id);

    const unlockedSections = db
      .prepare(
        'SELECT usu.section_id as id, s.title, usu.unlock_method, usu.unlocked_at FROM user_section_unlocks usu JOIN sections s ON s.id = usu.section_id WHERE usu.user_id = ?'
      )
      .all(u.id);

    return {
      id: u.id,
      username: u.username,
      role: normalizeRole(u.role),
      avatarBadge: u.avatar_badge,
      createdAt: u.created_at,
      lastActiveAt: u.last_active_at,
      solvedPuzzles,
      failedPuzzles,
      unlockedSections,
    };
  });

  const activityLogs = db
    .prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 40')
    .all();

  res.json({
    settings,
    puzzles,
    sections,
    participants,
    activityLogs,
  });
});

/**
 * PUT /api/admin/settings
 */
router.put('/settings', (req: AuthenticatedRequest, res: Response) => {
  const updates = req.body || {};
  const upsert = db.prepare('INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)');

  const allowedKeys = [
    'site_title',
    'group_name',
    'agency_name',
    'site_codename',
    'intro_message',
    'mission_briefing_subtext',
    'mission_status_label',
    'countdown_enabled',
    'countdown_date',
    'countdown_heading',
    'countdown_completed_message',
    'visual_theme',
    'group_invite_code',
    'show_demo_credentials',
    'footer_text',
    'ui_texts_json',
  ];

  for (const key of allowedKeys) {
    if (updates[key] !== undefined) {
      if (key === 'ui_texts_json' && typeof updates[key] === 'object') {
        upsert.run(key, JSON.stringify(updates[key]));
      } else {
        upsert.run(key, String(updates[key]));
      }
    }
  }

  // Keep site_codename in sync if only group_name was updated and site_codename wasn't explicitly set
  if (updates.group_name !== undefined && updates.site_codename === undefined) {
    upsert.run('site_codename', String(updates.group_name).trim().toUpperCase());
  }

  if (updates.new_admin_password && String(updates.new_admin_password).trim().length >= 4) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(String(updates.new_admin_password).trim()),
      req.user!.id
    );
  }

  res.json({
    message: 'Website-instellingen succesvol opgeslagen.',
    settings: getSettingsMap(),
  });
});

/**
 * POST /api/admin/puzzles
 */
router.post('/puzzles', (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  if (!b.title || !String(b.title).trim()) {
    res.status(400).json({ error: 'Puzzle title is required.' });
    return;
  }

  const answers: string[] = Array.isArray(b.acceptedAnswers)
    ? b.acceptedAnswers.map((a: string) => String(a).trim()).filter(Boolean)
    : String(b.acceptedAnswers || '')
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

  if (answers.length === 0) {
    res.status(400).json({ error: 'At least one accepted answer is required.' });
    return;
  }

  const hints: string[] = Array.isArray(b.hints)
    ? b.hints.map((h: string) => String(h).trim()).filter(Boolean)
    : [];

  const assignedUserIds: number[] = Array.isArray(b.assignedUserIds)
    ? b.assignedUserIds.map(Number).filter(Boolean)
    : [];
  const revealsSectionIds: number[] = Array.isArray(b.revealsSectionIds)
    ? b.revealsSectionIds.map(Number).filter(Boolean)
    : [];
  const revealsPuzzleIds: number[] = Array.isArray(b.revealsPuzzleIds)
    ? b.revealsPuzzleIds.map(Number).filter(Boolean)
    : [];

  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(display_order), 0) as m FROM puzzles').get() as { m: number }
  ).m;

  const result = db
    .prepare(
      `INSERT INTO puzzles (
        title, puzzle_type, difficulty, description, instructions,
        image_url, audio_url, video_url, attachments_json,
        accepted_answers_json, hints_json, hint_unlock_mode, hint_attempts_threshold,
        success_message, explanation, next_clue_text,
        unlocks_section_id, section_id, requires_section_id, assigned_user_ids_json,
        widget_config_json, is_hidden_initially, visible_after_section_id,
        reveals_section_ids_json, reveals_puzzle_ids_json,
        display_order, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.title).trim(),
      String(b.puzzleType || 'Riddle'),
      String(b.difficulty || 'Level 2 // Field Operative'),
      String(b.description || ''),
      String(b.instructions || ''),
      String(b.imageUrl || ''),
      String(b.audioUrl || ''),
      String(b.videoUrl || ''),
      JSON.stringify(Array.isArray(b.attachments) ? b.attachments : []),
      JSON.stringify(answers),
      JSON.stringify(hints),
      b.hintUnlockMode === 'after_attempts' ? 'after_attempts' : 'immediate',
      Number(b.hintAttemptsThreshold) || 2,
      String(b.successMessage || 'ACCESS GRANTED. Protocol solved!'),
      String(b.explanation || ''),
      String(b.nextClueText || ''),
      b.unlocksSectionId ? Number(b.unlocksSectionId) : null,
      b.sectionId ? Number(b.sectionId) : null,
      b.requiresSectionId ? Number(b.requiresSectionId) : null,
      JSON.stringify(assignedUserIds),
      JSON.stringify(b.widgetConfig && typeof b.widgetConfig === 'object' ? b.widgetConfig : {}),
      b.isHiddenInitially ? 1 : 0,
      b.visibleAfterSectionId ? Number(b.visibleAfterSectionId) : null,
      JSON.stringify(revealsSectionIds),
      JSON.stringify(revealsPuzzleIds),
      b.displayOrder !== undefined ? Number(b.displayOrder) : maxOrder + 1,
      b.isActive === false ? 0 : 1
    );

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    message: 'Protocol created and published.',
  });
});

/**
 * PUT /api/admin/puzzles/:id
 */
router.put('/puzzles/:id', (req: AuthenticatedRequest, res: Response) => {
  const puzzleId = Number(req.params.id);
  const b = req.body || {};

  const existing = db.prepare('SELECT id FROM puzzles WHERE id = ?').get(puzzleId);
  if (!existing) {
    res.status(404).json({ error: 'Puzzle not found.' });
    return;
  }

  const answers: string[] = Array.isArray(b.acceptedAnswers)
    ? b.acceptedAnswers.map((a: string) => String(a).trim()).filter(Boolean)
    : String(b.acceptedAnswers || '')
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

  if (answers.length === 0) {
    res.status(400).json({ error: 'At least one accepted answer is required.' });
    return;
  }

  const hints: string[] = Array.isArray(b.hints)
    ? b.hints.map((h: string) => String(h).trim()).filter(Boolean)
    : [];

  const assignedUserIds: number[] = Array.isArray(b.assignedUserIds)
    ? b.assignedUserIds.map(Number).filter(Boolean)
    : [];
  const revealsSectionIds: number[] = Array.isArray(b.revealsSectionIds)
    ? b.revealsSectionIds.map(Number).filter(Boolean)
    : [];
  const revealsPuzzleIds: number[] = Array.isArray(b.revealsPuzzleIds)
    ? b.revealsPuzzleIds.map(Number).filter(Boolean)
    : [];

  db.prepare(
    `UPDATE puzzles SET
      title = ?, puzzle_type = ?, difficulty = ?, description = ?, instructions = ?,
      image_url = ?, audio_url = ?, video_url = ?, attachments_json = ?,
      accepted_answers_json = ?, hints_json = ?, hint_unlock_mode = ?, hint_attempts_threshold = ?,
      success_message = ?, explanation = ?, next_clue_text = ?,
      unlocks_section_id = ?, section_id = ?, requires_section_id = ?, assigned_user_ids_json = ?,
      widget_config_json = ?, is_hidden_initially = ?, visible_after_section_id = ?,
      reveals_section_ids_json = ?, reveals_puzzle_ids_json = ?,
      display_order = ?, is_active = ?
    WHERE id = ?`
  ).run(
    String(b.title).trim(),
    String(b.puzzleType || 'Riddle'),
    String(b.difficulty || 'Level 2 // Field Operative'),
    String(b.description || ''),
    String(b.instructions || ''),
    String(b.imageUrl || ''),
    String(b.audioUrl || ''),
    String(b.videoUrl || ''),
    JSON.stringify(Array.isArray(b.attachments) ? b.attachments : []),
    JSON.stringify(answers),
    JSON.stringify(hints),
    b.hintUnlockMode === 'after_attempts' ? 'after_attempts' : 'immediate',
    Number(b.hintAttemptsThreshold) || 2,
    String(b.successMessage || 'ACCESS GRANTED. Protocol solved!'),
    String(b.explanation || ''),
    String(b.nextClueText || ''),
    b.unlocksSectionId ? Number(b.unlocksSectionId) : null,
    b.sectionId ? Number(b.sectionId) : null,
    b.requiresSectionId ? Number(b.requiresSectionId) : null,
    JSON.stringify(assignedUserIds),
    JSON.stringify(b.widgetConfig && typeof b.widgetConfig === 'object' ? b.widgetConfig : {}),
    b.isHiddenInitially ? 1 : 0,
    b.visibleAfterSectionId ? Number(b.visibleAfterSectionId) : null,
    JSON.stringify(revealsSectionIds),
    JSON.stringify(revealsPuzzleIds),
    Number(b.displayOrder) || 0,
    b.isActive === false ? 0 : 1,
    puzzleId
  );

  res.json({ message: 'Protocol updated successfully.' });
});

/**
 * DELETE /api/admin/puzzles/:id
 */
router.delete('/puzzles/:id', (req: AuthenticatedRequest, res: Response) => {
  const puzzleId = Number(req.params.id);
  db.prepare('DELETE FROM puzzles WHERE id = ?').run(puzzleId);
  res.json({ message: 'Protocol deleted.' });
});

function buildConsensusKeysPayload(
  rawKeys: Array<{ userId: number; username: string; passwordPlain: string }> | undefined
) {
  if (!Array.isArray(rawKeys)) return [];
  return rawKeys
    .filter((k) => k && k.userId && String(k.passwordPlain || '').trim().length > 0)
    .map((k) => {
      const cleanPass = String(k.passwordPlain).trim();
      return {
        userId: Number(k.userId),
        username: String(k.username || ''),
        passwordPlain: cleanPass,
        passwordHash: hashPassword(cleanPass, true),
      };
    });
}

/**
 * POST /api/admin/sections
 */
router.post('/sections', (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  if (!b.title || !String(b.title).trim()) {
    res.status(400).json({ error: 'Section title is required.' });
    return;
  }

  const rawPassword = String(b.password || '').trim();
  const passwordHash = rawPassword ? hashPassword(rawPassword, true) : '';

  const unlockScope =
    b.unlockScope === 'global'
      ? 'global'
      : b.unlockScope === 'consensus'
      ? 'consensus'
      : 'individual';

  const consensusKeys = buildConsensusKeysPayload(b.consensusKeys);
  const assignedUserIds: number[] = Array.isArray(b.assignedUserIds)
    ? b.assignedUserIds.map(Number).filter(Boolean)
    : [];

  let passwordHint = rawPassword
    ? `Password set (${rawPassword})`
    : 'No direct password configured';
  if (unlockScope === 'consensus' && consensusKeys.length > 0) {
    passwordHint = `Consensus Keys (${consensusKeys
      .map((k) => `${k.username}: ${k.passwordPlain}`)
      .join(' | ')})`;
  }

  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(display_order), 0) as m FROM sections').get() as { m: number }
  ).m;

  const unlockMode = b.unlockMode || 'both';
  const isGloballyUnlocked = unlockMode === 'always_unlocked' || b.isGloballyUnlocked ? 1 : 0;
  const visibilityMode =
    b.visibilityMode === 'hidden_until_unlocked' || b.visibilityMode === 'hidden_until_revealed'
      ? b.visibilityMode
      : 'always_visible';
  const revealScope = b.revealScope === 'individual' ? 'individual' : 'global';

  const result = db
    .prepare(
      `INSERT INTO sections (
        title, subtitle, description, teaser_image_url, unlock_mode, unlock_scope,
        password_hash, password_plain_hint, assigned_user_ids_json, consensus_keys_json,
        visibility_mode, visible_after_section_id, visible_after_puzzle_id, reveal_scope,
        mission_status_on_unlock,
        content, additional_clues_json,
        image_url, images_json, video_url, attachments_json,
        display_order, is_visible, is_globally_unlocked
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.title).trim(),
      String(b.subtitle || ''),
      String(b.description || ''),
      String(b.teaserImageUrl || ''),
      unlockMode,
      unlockScope,
      passwordHash,
      passwordHint,
      JSON.stringify(assignedUserIds),
      JSON.stringify(consensusKeys),
      visibilityMode,
      b.visibleAfterSectionId ? Number(b.visibleAfterSectionId) : null,
      b.visibleAfterPuzzleId ? Number(b.visibleAfterPuzzleId) : null,
      revealScope,
      String(b.missionStatusOnUnlock || '').trim(),
      String(b.content || ''),
      JSON.stringify(Array.isArray(b.additionalClues) ? b.additionalClues : []),
      String(b.imageUrl || ''),
      JSON.stringify(Array.isArray(b.images) ? b.images : []),
      String(b.videoUrl || ''),
      JSON.stringify(Array.isArray(b.attachments) ? b.attachments : []),
      b.displayOrder !== undefined ? Number(b.displayOrder) : maxOrder + 1,
      b.isVisible === false ? 0 : 1,
      isGloballyUnlocked
    );

  const newSectionId = Number(result.lastInsertRowid);
  if (Array.isArray(b.embeddedPuzzleIds)) {
    const eIds = b.embeddedPuzzleIds.map(Number).filter(Boolean);
    for (const pid of eIds) {
      db.prepare('UPDATE puzzles SET section_id = ? WHERE id = ?').run(newSectionId, pid);
    }
  }

  res.status(201).json({
    id: newSectionId,
    message: 'Dossier section created.',
  });
});

/**
 * PUT /api/admin/sections/:id
 */
router.put('/sections/:id', (req: AuthenticatedRequest, res: Response) => {
  const sectionId = Number(req.params.id);
  const b = req.body || {};

  const existing = db
    .prepare(
      'SELECT id, password_hash, password_plain_hint, consensus_keys_json FROM sections WHERE id = ?'
    )
    .get(sectionId) as
    | {
        id: number;
        password_hash: string;
        password_plain_hint: string;
        consensus_keys_json: string;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Section not found.' });
    return;
  }

  let passwordHash = existing.password_hash;
  let passwordHint = existing.password_plain_hint;

  if (b.password !== undefined && String(b.password).trim().length > 0) {
    const rawPass = String(b.password).trim();
    passwordHash = hashPassword(rawPass, true);
    passwordHint = `Password set (${rawPass})`;
  } else if (b.clearPassword === true) {
    passwordHash = '';
    passwordHint = 'No direct password';
  }

  const unlockMode = b.unlockMode || 'both';
  const unlockScope =
    b.unlockScope === 'global'
      ? 'global'
      : b.unlockScope === 'consensus'
      ? 'consensus'
      : 'individual';

  const assignedUserIds: number[] = Array.isArray(b.assignedUserIds)
    ? b.assignedUserIds.map(Number).filter(Boolean)
    : [];

  const consensusKeys =
    b.consensusKeys !== undefined
      ? buildConsensusKeysPayload(b.consensusKeys)
      : safeParseJson(existing.consensus_keys_json, []);

  if (unlockScope === 'consensus' && consensusKeys.length > 0) {
    passwordHint = `Consensus Keys (${consensusKeys
      .map((k: any) => `${k.username}: ${k.passwordPlain}`)
      .join(' | ')})`;
  }

  const isGloballyUnlocked =
    unlockMode === 'always_unlocked' ? 1 : b.isGloballyUnlocked ? 1 : 0;
  const visibilityMode =
    b.visibilityMode === 'hidden_until_unlocked' || b.visibilityMode === 'hidden_until_revealed'
      ? b.visibilityMode
      : 'always_visible';
  const revealScope = b.revealScope === 'individual' ? 'individual' : 'global';

  db.prepare(
    `UPDATE sections SET
      title = ?, subtitle = ?, description = ?, teaser_image_url = ?, unlock_mode = ?, unlock_scope = ?,
      password_hash = ?, password_plain_hint = ?, assigned_user_ids_json = ?, consensus_keys_json = ?,
      visibility_mode = ?, visible_after_section_id = ?, visible_after_puzzle_id = ?, reveal_scope = ?,
      mission_status_on_unlock = ?,
      content = ?, additional_clues_json = ?,
      image_url = ?, images_json = ?, video_url = ?, attachments_json = ?,
      display_order = ?, is_visible = ?, is_globally_unlocked = ?
    WHERE id = ?`
  ).run(
    String(b.title).trim(),
    String(b.subtitle || ''),
    String(b.description || ''),
    String(b.teaserImageUrl || ''),
    unlockMode,
    unlockScope,
    passwordHash,
    passwordHint,
    JSON.stringify(assignedUserIds),
    JSON.stringify(consensusKeys),
    visibilityMode,
    b.visibleAfterSectionId ? Number(b.visibleAfterSectionId) : null,
    b.visibleAfterPuzzleId ? Number(b.visibleAfterPuzzleId) : null,
    revealScope,
    String(b.missionStatusOnUnlock || '').trim(),
    String(b.content || ''),
    JSON.stringify(Array.isArray(b.additionalClues) ? b.additionalClues : []),
    String(b.imageUrl || ''),
    JSON.stringify(Array.isArray(b.images) ? b.images : []),
    String(b.videoUrl || ''),
    JSON.stringify(Array.isArray(b.attachments) ? b.attachments : []),
    Number(b.displayOrder) || 0,
    b.isVisible === false ? 0 : 1,
    isGloballyUnlocked,
    sectionId
  );

  if (Array.isArray(b.embeddedPuzzleIds)) {
    // Clear existing puzzles embedded in this section and set the newly selected ones
    db.prepare('UPDATE puzzles SET section_id = NULL WHERE section_id = ?').run(sectionId);
    const eIds = b.embeddedPuzzleIds.map(Number).filter(Boolean);
    for (const pid of eIds) {
      db.prepare('UPDATE puzzles SET section_id = ? WHERE id = ?').run(sectionId, pid);
    }
  }

  res.json({ message: 'Dossier section updated.' });
});

/**
 * DELETE /api/admin/sections/:id
 */
router.delete('/sections/:id', (req: AuthenticatedRequest, res: Response) => {
  const sectionId = Number(req.params.id);
  db.prepare('UPDATE puzzles SET unlocks_section_id = NULL WHERE unlocks_section_id = ?').run(
    sectionId
  );
  db.prepare('UPDATE puzzles SET section_id = NULL WHERE section_id = ?').run(sectionId);
  db.prepare('UPDATE puzzles SET requires_section_id = NULL WHERE requires_section_id = ?').run(
    sectionId
  );
  db.prepare('DELETE FROM sections WHERE id = ?').run(sectionId);
  res.json({ message: 'Dossier section deleted.' });
});

/**
 * POST /api/admin/sections/:id/reset-global
 */
router.post('/sections/:id/reset-global', (req: AuthenticatedRequest, res: Response) => {
  const sectionId = Number(req.params.id);
  db.prepare(
    `UPDATE sections SET
      is_globally_unlocked = CASE WHEN unlock_mode = 'always_unlocked' THEN 1 ELSE 0 END,
      first_unlocked_by_user_id = NULL,
      first_unlocked_by_name = NULL,
      first_unlocked_at = NULL,
      first_unlock_method = NULL
    WHERE id = ?`
  ).run(sectionId);
  db.prepare('DELETE FROM user_section_unlocks WHERE section_id = ?').run(sectionId);
  db.prepare(
    `DELETE FROM activity_logs
     WHERE target_id = ?
       AND event_type IN ('SECTION_UNLOCKED', 'GLOBAL_SECTION_UNLOCKED', 'CONSENSUS_SECTION_UNLOCKED', 'CONSENSUS_KEY_VERIFIED')`
  ).run(sectionId);
  res.json({ message: 'Dossierslot, eerste-oplosser en bijbehorende logboekregels zijn gereset.' });
});

/**
 * POST /api/admin/participants
 * Create a user account with role: 'admin' | 'operative' | 'guest'
 */
router.post('/participants', (req: AuthenticatedRequest, res: Response) => {
  const { username, password, role } = req.body || {};
  if (!username || !password) {
    res.status(400).json({ error: 'Account Name and Password are required.' });
    return;
  }
  const cleanName = String(username).trim();
  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Account Name must be at least 2 characters.' });
    return;
  }
  if (String(password).trim().length < 4) {
    res.status(400).json({ error: 'Password must be at least 4 characters.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE')
    .get(cleanName);
  if (existing) {
    res.status(409).json({ error: 'An account with that name already exists.' });
    return;
  }

  const normalizedRole = normalizeRole(role);

  const result = db
    .prepare(
      'INSERT INTO users (username, password_hash, role, avatar_badge) VALUES (?, ?, ?, ?)'
    )
    .run(cleanName, hashPassword(String(password).trim()), normalizedRole, 'toad-operative');

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    message: `Account "${cleanName}" created with role [${normalizedRole.toUpperCase()}].`,
  });
});

/**
 * PUT /api/admin/participants/:id
 * Allows Admin to change a user's password and/or role ('admin' | 'operative' | 'guest').
 */
router.put('/participants/:id', (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = Number(req.params.id);
  const { password, role, username } = req.body || {};

  const existing = db
    .prepare('SELECT id, username, role FROM users WHERE id = ?')
    .get(targetUserId) as { id: number; username: string; role: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (username && String(username).trim().length >= 2) {
    db.prepare('UPDATE users SET username = ? WHERE id = ?').run(
      String(username).trim(),
      targetUserId
    );
  }

  if (role !== undefined) {
    const newRole = normalizeRole(role);
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(newRole, targetUserId);
  }

  if (password && String(password).trim().length > 0) {
    if (String(password).trim().length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters long.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(String(password).trim()),
      targetUserId
    );
  }

  res.json({
    message: `Account "${existing.username}" updated successfully.`,
  });
});

/**
 * POST /api/admin/participants/:id/reset
 */
router.post('/participants/:id/reset', (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = Number(req.params.id);
  const targetUser = db
    .prepare('SELECT username FROM users WHERE id = ?')
    .get(targetUserId) as { username: string } | undefined;

  db.prepare('DELETE FROM user_puzzle_progress WHERE user_id = ?').run(targetUserId);
  db.prepare('DELETE FROM user_section_unlocks WHERE user_id = ?').run(targetUserId);

  if (targetUser) {
    db.prepare(
      'DELETE FROM activity_logs WHERE user_id = ? OR username = ? COLLATE NOCASE'
    ).run(targetUserId, targetUser.username);
  } else {
    db.prepare('DELETE FROM activity_logs WHERE user_id = ?').run(targetUserId);
  }

  db.prepare(
    'UPDATE puzzles SET first_solved_by_user_id = NULL, first_solved_by_name = NULL, first_solved_at = NULL WHERE first_solved_by_user_id = ?'
  ).run(targetUserId);

  db.prepare(
    `UPDATE sections SET
      is_globally_unlocked = CASE WHEN unlock_mode = 'always_unlocked' THEN 1 ELSE 0 END,
      first_unlocked_by_user_id = NULL,
      first_unlocked_by_name = NULL,
      first_unlocked_at = NULL,
      first_unlock_method = NULL
    WHERE first_unlocked_by_user_id = ? OR unlock_scope = 'consensus'`
  ).run(targetUserId);

  res.json({ message: 'Voortgang en chronologisch logboek van deze speler zijn volledig gereset.' });
});

/**
 * POST /api/admin/activity-logs/clear
 * Clears all entries from the chronological activity logbook.
 */
router.post('/activity-logs/clear', (_req: AuthenticatedRequest, res: Response) => {
  db.prepare('DELETE FROM activity_logs').run();
  res.json({ message: 'Het volledige chronologische logboek is gewist.' });
});

/**
 * DELETE /api/admin/participants/:id
 */
router.delete('/participants/:id', (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = Number(req.params.id);
  if (targetUserId === req.user!.id) {
    res.status(400).json({ error: 'Je kunt je eigen actieve Admin-account niet verwijderen.' });
    return;
  }

  const targetUser = db
    .prepare('SELECT username FROM users WHERE id = ?')
    .get(targetUserId) as { username: string } | undefined;

  if (targetUser) {
    db.prepare(
      'DELETE FROM activity_logs WHERE user_id = ? OR username = ? COLLATE NOCASE'
    ).run(targetUserId, targetUser.username);
  } else {
    db.prepare('DELETE FROM activity_logs WHERE user_id = ?').run(targetUserId);
  }

  db.prepare(
    'UPDATE puzzles SET first_solved_by_user_id = NULL, first_solved_by_name = NULL, first_solved_at = NULL WHERE first_solved_by_user_id = ?'
  ).run(targetUserId);

  db.prepare(
    `UPDATE sections SET
      first_unlocked_by_user_id = NULL,
      first_unlocked_by_name = NULL,
      first_unlocked_at = NULL,
      first_unlock_method = NULL
    WHERE first_unlocked_by_user_id = ?`
  ).run(targetUserId);

  db.prepare('DELETE FROM users WHERE id = ?').run(targetUserId);
  res.json({ message: 'Account en bijbehorende logboekregels zijn verwijderd.' });
});

/**
 * POST /api/admin/upload
 */
router.post('/upload', upload.single('file'), (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded.' });
    return;
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  const sizeKb = Math.round(req.file.size / 1024);
  res.json({
    url: fileUrl,
    name: req.file.originalname,
    size: sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
    mimeType: req.file.mimetype,
  });
});

export default router;
