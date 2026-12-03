import { Router, type Response } from 'express';
import { db } from '../db.ts';
import { verifyPassword, type AuthenticatedRequest } from '../auth.ts';
import { requireAuth } from '../middleware.ts';
import {
  buildVisibilityContext,
  isSectionVisibleToUser,
  isPuzzleVisibleToUser,
} from '../visibility.ts';

const router = Router();

interface ConsensusKeyEntry {
  userId: number;
  username: string;
  passwordPlain?: string;
  passwordHash: string;
}

interface RawSectionRow {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  teaser_image_url: string;
  unlock_mode: 'always_unlocked' | 'password' | 'puzzle' | 'both';
  unlock_scope: 'individual' | 'global' | 'consensus';
  password_hash: string;
  password_plain_hint: string;
  assigned_user_ids_json: string;
  consensus_keys_json: string;
  visibility_mode: string;
  visible_after_section_id: number | null;
  visible_after_puzzle_id: number | null;
  reveal_scope: string;
  mission_status_on_unlock: string;
  content: string;
  additional_clues_json: string;
  image_url: string;
  images_json: string;
  video_url: string;
  attachments_json: string;
  display_order: number;
  is_visible: number;
  is_globally_unlocked: number;
  first_unlocked_by_user_id: number | null;
  first_unlocked_by_name: string | null;
  first_unlocked_at: string | null;
  first_unlock_method: string | null;
}

function safeParseArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getRequiredConsensusOperatives(sec: RawSectionRow): Array<{
  userId: number;
  username: string;
  passwordHash: string;
}> {
  const configuredKeys = safeParseArray<ConsensusKeyEntry>(sec.consensus_keys_json);
  const allUsers = db
    .prepare("SELECT id, username, role FROM users WHERE role IN ('operative', 'participant')")
    .all() as Array<{ id: number; username: string; role: string }>;
  const existingUsersMap = new Map(allUsers.map((u) => [u.id, u]));

  if (configuredKeys.length > 0) {
    // Filter to users that exist in the database
    const valid = configuredKeys
      .filter((k) => k.userId && k.passwordHash)
      .map((k) => {
        const dbUser = existingUsersMap.get(Number(k.userId));
        return {
          userId: Number(k.userId),
          username: dbUser?.username || k.username || `Operative #${k.userId}`,
          passwordHash: k.passwordHash,
        };
      });
    if (valid.length > 0) return valid;
  }

  // Fallback: all operatives (or assigned users if specified) using section.password_hash
  const assignedIds = safeParseArray<number>(sec.assigned_user_ids_json).map(Number);
  const targetUsers =
    assignedIds.length > 0
      ? allUsers.filter((u) => assignedIds.includes(u.id))
      : allUsers;

  return targetUsers.map((u) => ({
    userId: u.id,
    username: u.username,
    passwordHash: sec.password_hash,
  }));
}

function computeConsensusStatus(sec: RawSectionRow, currentUserId: number) {
  if (sec.unlock_scope !== 'consensus') return null;

  const requiredOperatives = getRequiredConsensusOperatives(sec);
  const sectionUnlocks = db
    .prepare('SELECT user_id, unlocked_at FROM user_section_unlocks WHERE section_id = ?')
    .all(sec.id) as Array<{ user_id: number; unlocked_at: string }>;
  const unlockedUserMap = new Map(sectionUnlocks.map((r) => [r.user_id, r.unlocked_at]));

  const operatives = requiredOperatives.map((op) => ({
    userId: op.userId,
    username: op.username,
    hasVerified: unlockedUserMap.has(op.userId),
    verifiedAt: unlockedUserMap.get(op.userId) || null,
  }));

  const verifiedCount = operatives.filter((o) => o.hasVerified).length;
  const requiredCount = operatives.length;

  return {
    requiredCount,
    verifiedCount,
    currentUserVerified: unlockedUserMap.has(currentUserId),
    isComplete: requiredCount > 0 && verifiedCount >= requiredCount,
    operatives,
  };
}

function formatSectionForUser(
  sec: RawSectionRow,
  currentUserId: number,
  userUnlock: { unlock_method: string; unlocked_at: string } | undefined,
  linkedPuzzles: Array<{ id: number; title: string; isSolved: boolean }>,
  embeddedPuzzles: Array<{ id: number; title: string; isSolved: boolean }>
) {
  const assignedUserIds = safeParseArray<number>(sec.assigned_user_ids_json).map(Number);
  const isPersonalized = assignedUserIds.length > 0;
  const consensusStatus = computeConsensusStatus(sec, currentUserId);

  let isUnlocked = false;
  if (sec.unlock_mode === 'always_unlocked') {
    isUnlocked = true;
  } else if (sec.unlock_scope === 'consensus') {
    isUnlocked = Boolean(sec.is_globally_unlocked) || Boolean(consensusStatus?.isComplete);
  } else if (sec.unlock_scope === 'global') {
    isUnlocked = Boolean(sec.is_globally_unlocked) || Boolean(userUnlock);
  } else {
    isUnlocked = Boolean(userUnlock);
  }

  const hasConsensusKeys =
    sec.unlock_scope === 'consensus' &&
    safeParseArray<ConsensusKeyEntry>(sec.consensus_keys_json).length > 0;

  const canUsePassword =
    (sec.unlock_mode === 'password' || sec.unlock_mode === 'both' || sec.unlock_scope === 'consensus') &&
    (Boolean(sec.password_hash && sec.password_hash.length > 0) || hasConsensusKeys);

  return {
    id: sec.id,
    title: sec.title,
    subtitle: sec.subtitle,
    description: sec.description,
    teaserImageUrl: sec.teaser_image_url || null,
    unlockMode: sec.unlock_mode,
    unlockScope: sec.unlock_scope,
    isPersonalized,
    assignedUserIds,
    consensusStatus,
    canUsePassword,
    isUnlocked,
    isGloballyUnlocked: Boolean(sec.is_globally_unlocked),
    userUnlockedAt: userUnlock?.unlocked_at || null,
    userUnlockMethod: userUnlock?.unlock_method || null,
    firstUnlockedByName: sec.first_unlocked_by_name,
    firstUnlockedAt: sec.first_unlocked_at,
    firstUnlockMethod: sec.first_unlock_method,
    displayOrder: sec.display_order,
    linkedPuzzles,
    // Strictly protected payload: ONLY sent when isUnlocked === true!
    content: isUnlocked ? sec.content : null,
    additionalClues: isUnlocked
      ? safeParseArray<{ label: string; value: string }>(sec.additional_clues_json)
      : [],
    imageUrl: isUnlocked ? sec.image_url : null,
    images: isUnlocked ? safeParseArray<string>(sec.images_json) : [],
    videoUrl: isUnlocked ? sec.video_url : null,
    attachments: isUnlocked
      ? safeParseArray<{ name: string; url: string; size?: string }>(sec.attachments_json)
      : [],
    embeddedPuzzles: isUnlocked ? embeddedPuzzles : [],
  };
}

/**
 * GET /api/sections
 * Returns visible sections accessible to the current user.
 */
router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;

  const allSections = db
    .prepare('SELECT * FROM sections WHERE is_visible = 1 ORDER BY display_order ASC, id ASC')
    .all() as unknown as RawSectionRow[];

  const visCtx = buildVisibilityContext(userId);

  // Filter sections by personalized assignment AND hidden/revealed visibility rules
  const visibleSections = allSections.filter((sec) =>
    isSectionVisibleToUser(sec, userId, visCtx)
  );

  const userUnlocks = db
    .prepare(
      'SELECT section_id, unlock_method, unlocked_at FROM user_section_unlocks WHERE user_id = ?'
    )
    .all(userId) as Array<{ section_id: number; unlock_method: string; unlocked_at: string }>;
  const unlockMap = new Map(userUnlocks.map((u) => [u.section_id, u]));

  const activePuzzles = db
    .prepare(
      'SELECT id, title, is_active, unlocks_section_id, section_id, requires_section_id, assigned_user_ids_json, is_hidden_initially, visible_after_section_id FROM puzzles WHERE is_active = 1 ORDER BY display_order ASC'
    )
    .all() as Array<any>;

  const userVisiblePuzzles = activePuzzles.filter((p) =>
    isPuzzleVisibleToUser(p, userId, visCtx)
  );

  const solvedPuzzleIds = new Set(
    (
      db
        .prepare('SELECT puzzle_id FROM user_puzzle_progress WHERE user_id = ? AND is_solved = 1')
        .all(userId) as Array<{ puzzle_id: number }>
    ).map((r) => r.puzzle_id)
  );

  const formatted = visibleSections.map((sec) => {
    const linked = userVisiblePuzzles
      .filter((p) => p.unlocks_section_id === sec.id)
      .map((p) => ({ id: p.id, title: p.title, isSolved: solvedPuzzleIds.has(p.id) }));

    const embedded = userVisiblePuzzles
      .filter(
        (p) =>
          p.section_id === sec.id ||
          p.requires_section_id === sec.id ||
          p.visible_after_section_id === sec.id
      )
      .map((p) => ({ id: p.id, title: p.title, isSolved: solvedPuzzleIds.has(p.id) }));

    return formatSectionForUser(sec, userId, unlockMap.get(sec.id), linked, embedded);
  });

  res.json({ sections: formatted });
});

/**
 * POST /api/sections/:id/unlock
 * Unlocks a section directly with a section password or personal consensus key.
 */
router.post('/:id/unlock', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const username = req.user!.username;
  const sectionId = Number(req.params.id);
  const { password } = req.body || {};

  if (!password || String(password).trim().length === 0) {
    res.status(400).json({ error: 'Vul een wachtwoord in.' });
    return;
  }

  const section = db
    .prepare('SELECT * FROM sections WHERE id = ? AND is_visible = 1')
    .get(sectionId) as unknown as RawSectionRow | undefined;

  if (!section) {
    res.status(404).json({ error: 'Dossier niet gevonden.' });
    return;
  }

  // Enforce personalized section assignment
  const assignedIds = safeParseArray<number>(section.assigned_user_ids_json).map(Number);
  if (assignedIds.length > 0 && !assignedIds.includes(userId)) {
    res.status(403).json({
      error: 'TOEGANG GEWEIGERD: Dit dossier is exclusief toegewezen aan een andere deelnemer.',
    });
    return;
  }

  if (section.unlock_mode === 'puzzle' && section.unlock_scope !== 'consensus') {
    res.status(400).json({
      error:
        'Dit dossier kan niet met een wachtwoord worden geopend. Los eerst de gekoppelde puzzel op.',
    });
    return;
  }

  // Handle MULTI-OPERATIVE CONSENSUS section unlocking
  if (section.unlock_scope === 'consensus') {
    const requiredOps = getRequiredConsensusOperatives(section);
    const userEntry = requiredOps.find((op) => op.userId === userId);

    let keyValid = false;
    if (userEntry && userEntry.passwordHash) {
      keyValid = verifyPassword(String(password), userEntry.passwordHash, true);
    } else if (section.password_hash) {
      keyValid = verifyPassword(String(password), section.password_hash, true);
    }

    if (!keyValid) {
      // Check if they accidentally entered another friend's personal key
      const matchedOther = requiredOps.find(
        (op) =>
          op.userId !== userId &&
          op.passwordHash &&
          verifyPassword(String(password), op.passwordHash, true)
      );
      if (matchedOther) {
        res.status(401).json({
          unlocked: false,
          error: `TOEGANG GEWEIGERD: Dat persoonlijke wachtwoord hoort bij ${matchedOther.username}! Elke deelnemer moet op zijn eigen account inloggen en zijn eigen sleutel invoeren.`,
        });
        return;
      }

      res.status(401).json({
        unlocked: false,
        error: `TOEGANG GEWEIGERD: Ongeldig persoonlijk wachtwoord voor ${username}. Los je Persoonlijke Puzzel op om jouw sleutel te vinden!`,
      });
      return;
    }

    // Personal key is valid! Record this operative's verification
    db.prepare(
      "INSERT OR IGNORE INTO user_section_unlocks (user_id, section_id, unlock_method, unlocked_at) VALUES (?, ?, 'Persoonlijke Consensus-sleutel', datetime('now'))"
    ).run(userId, sectionId);

    const consensusAfter = computeConsensusStatus(section, userId)!;

    if (consensusAfter.isComplete && section.is_globally_unlocked === 0) {
      db.prepare(
        "UPDATE sections SET is_globally_unlocked = 1, first_unlocked_by_user_id = ?, first_unlocked_by_name = ?, first_unlocked_at = datetime('now'), first_unlock_method = 'Gezamenlijke Consensus' WHERE id = ?"
      ).run(userId, `Alle Deelnemers (Laatste sleutel door ${username})`, sectionId);

      const newStatusLabel = (section.mission_status_on_unlock || '').trim();
      if (newStatusLabel) {
        db.prepare(
          "INSERT OR REPLACE INTO site_settings (key, value) VALUES ('mission_status_label', ?)"
        ).run(newStatusLabel);
      }

      db.prepare(
        'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
        userId,
        username,
        'CONSENSUS_SECTION_UNLOCKED',
        sectionId,
        section.title,
        `🏆 VOLLEDIGE GROEPSCONSENSUS! ${username} vulde de laatste persoonlijke sleutel in (${consensusAfter.verifiedCount}/${consensusAfter.requiredCount}), waardoor [${section.title}] voor iedereen is ontgrendeld!${
          newStatusLabel ? ` Missiestatus bijgewerkt naar [${newStatusLabel}].` : ''
        }`,
        1
      );
    } else {
      db.prepare(
        'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
        userId,
        username,
        'CONSENSUS_KEY_VERIFIED',
        sectionId,
        section.title,
        `${username} heeft zijn/haar persoonlijke sleutel geverifieerd voor [${section.title}] (${consensusAfter.verifiedCount}/${consensusAfter.requiredCount} deelnemers klaar).`,
        0
      );
    }

    const updatedSec = db
      .prepare('SELECT * FROM sections WHERE id = ?')
      .get(sectionId) as unknown as RawSectionRow;

    const userUnlock = db
      .prepare(
        'SELECT unlock_method, unlocked_at FROM user_section_unlocks WHERE user_id = ? AND section_id = ?'
      )
      .get(userId, sectionId) as { unlock_method: string; unlocked_at: string } | undefined;

    const formattedSec = formatSectionForUser(updatedSec, userId, userUnlock, [], []);

    res.json({
      unlocked: formattedSec.isUnlocked,
      keyVerified: true,
      consensusComplete: formattedSec.isUnlocked,
      message: formattedSec.isUnlocked
        ? `🏆 CONSENSUS VOLTOOID (${consensusAfter.verifiedCount}/${consensusAfter.requiredCount})! Alle deelnemers hebben hun persoonlijke wachtwoord ingevoerd. ${updatedSec.title} is nu ONTGRENDELD!`
        : `✅ PERSOONLIJKE SLEUTEL GOEDGEKEURD (${consensusAfter.verifiedCount}/${consensusAfter.requiredCount} Deelnemers Klaar)! Nog even wachten op de overige deelnemers voordat dit dossier opent.`,
      section: formattedSec,
    });
    return;
  }

  // Standard Individual or Global Password Unlock
  if (!section.password_hash || !verifyPassword(String(password), section.password_hash, true)) {
    res.status(401).json({
      unlocked: false,
      error: 'TOEGANG GEWEIGERD: Ongeldig dossierwachtwoord.',
    });
    return;
  }

  db.prepare(
    "INSERT OR IGNORE INTO user_section_unlocks (user_id, section_id, unlock_method, unlocked_at) VALUES (?, ?, 'Direct Wachtwoord', datetime('now'))"
  ).run(userId, sectionId);

  let isFirstBlood = false;
  if (!section.first_unlocked_by_name) {
    isFirstBlood = true;
    db.prepare(
      "UPDATE sections SET first_unlocked_by_user_id = ?, first_unlocked_by_name = ?, first_unlocked_at = datetime('now'), first_unlock_method = 'Direct Wachtwoord' WHERE id = ?"
    ).run(userId, username, sectionId);
  }

  const newStatusLabel = (section.mission_status_on_unlock || '').trim();
  if (newStatusLabel) {
    db.prepare(
      "INSERT OR REPLACE INTO site_settings (key, value) VALUES ('mission_status_label', ?)"
    ).run(newStatusLabel);
  }

  if (section.unlock_scope === 'global' && section.is_globally_unlocked === 0) {
    db.prepare('UPDATE sections SET is_globally_unlocked = 1 WHERE id = ?').run(sectionId);
    db.prepare(
      'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      userId,
      username,
      'GLOBAL_SECTION_UNLOCKED',
      sectionId,
      section.title,
      `GROEPSDOORBRAAK! ${username} heeft het wachtwoord ingevuld en [${section.title}] voor de hele groep ontgrendeld!${
        newStatusLabel ? ` Missiestatus bijgewerkt naar [${newStatusLabel}].` : ''
      }`,
      1
    );
  } else {
    db.prepare(
      'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      userId,
      username,
      'SECTION_UNLOCKED',
      sectionId,
      section.title,
      `${username} heeft [${section.title}] ontgrendeld met een wachtwoord.${
        newStatusLabel ? ` Missiestatus bijgewerkt naar [${newStatusLabel}].` : ''
      }`,
      isFirstBlood ? 1 : 0
    );
  }

  const updatedSec = db
    .prepare('SELECT * FROM sections WHERE id = ?')
    .get(sectionId) as unknown as RawSectionRow;

  const userUnlock = db
    .prepare(
      'SELECT unlock_method, unlocked_at FROM user_section_unlocks WHERE user_id = ? AND section_id = ?'
    )
    .get(userId, sectionId) as { unlock_method: string; unlocked_at: string } | undefined;

  res.json({
    unlocked: true,
    keyVerified: true,
    isFirstBlood,
    updatedMissionStatusLabel: newStatusLabel || null,
    message:
      (updatedSec.unlock_scope === 'global'
        ? `GROEPSKLUIS ONTGRENDELD! Je hebt ${updatedSec.title} geopend voor de hele groep!`
        : `TOEGANG VERLEEND! ${updatedSec.title} is nu ontgrendeld.`) +
      (newStatusLabel ? ` Missiestatus bijgewerkt naar: "${newStatusLabel}"` : ''),
    section: formatSectionForUser(updatedSec, userId, userUnlock, [], []),
  });
});

export default router;
