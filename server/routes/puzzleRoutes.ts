import { Router, type Response } from 'express';
import { db } from '../db.ts';
import { normalizeAnswer, type AuthenticatedRequest } from '../auth.ts';
import { requireAuth } from '../middleware.ts';
import { buildSafeWidgetPayload } from '../puzzleWidgets.ts';
import { buildVisibilityContext, isPuzzleVisibleToUser } from '../visibility.ts';

const router = Router();

interface RawPuzzleRow {
  id: number;
  title: string;
  puzzle_type: string;
  difficulty: string;
  description: string;
  instructions: string;
  image_url: string;
  audio_url: string;
  video_url: string;
  attachments_json: string;
  accepted_answers_json: string;
  hints_json: string;
  hint_unlock_mode: string;
  hint_attempts_threshold: number;
  success_message: string;
  explanation: string;
  next_clue_text: string;
  unlocks_section_id: number | null;
  section_id: number | null;
  requires_section_id: number | null;
  assigned_user_ids_json: string;
  widget_config_json: string;
  is_hidden_initially: number;
  visible_after_section_id: number | null;
  reveals_section_ids_json: string;
  reveals_puzzle_ids_json: string;
  display_order: number;
  is_active: number;
  first_solved_by_user_id: number | null;
  first_solved_by_name: string | null;
  first_solved_at: string | null;
}

function safeParseJsonArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isSectionUnlockedForUser(
  sec: {
    id: number;
    unlock_mode: string;
    unlock_scope: string;
    is_globally_unlocked: number;
  },
  userUnlockedSectionIds: Set<number>
): boolean {
  if (sec.unlock_mode === 'always_unlocked') return true;
  if (
    (sec.unlock_scope === 'global' || sec.unlock_scope === 'consensus') &&
    sec.is_globally_unlocked === 1
  ) {
    return true;
  }
  if (sec.unlock_scope === 'individual' && userUnlockedSectionIds.has(sec.id)) {
    return true;
  }
  return false;
}

function formatPuzzleForUser(
  puzzle: RawPuzzleRow,
  progress:
    | {
        failed_attempts: number;
        is_solved: number;
        solved_at: string | null;
        first_opened_at?: string | null;
      }
    | undefined,
  sectionMap: Map<
    number,
    { id: number; title: string; unlock_mode: string; unlock_scope: string; is_globally_unlocked: number }
  >,
  userUnlockedSectionIds: Set<number>
) {
  const isSolved = Boolean(progress?.is_solved);
  const failedAttempts = progress?.failed_attempts || 0;
  let elapsedSeconds = 0;
  if (progress?.first_opened_at) {
    const openedMs = new Date(progress.first_opened_at + 'Z').getTime();
    if (!Number.isNaN(openedMs)) {
      elapsedSeconds = Math.max(0, Math.floor((Date.now() - openedMs) / 1000));
    }
  }
  const assignedUserIds = safeParseJsonArray<number>(puzzle.assigned_user_ids_json).map(Number);
  const isPersonalized = assignedUserIds.length > 0;

  // Check if gated behind a prerequisite section (e.g., Consensus Section)
  let isPrerequisiteLocked = false;
  let requiresSectionTitle: string | null = null;
  if (puzzle.requires_section_id) {
    const reqSec = sectionMap.get(puzzle.requires_section_id);
    if (reqSec) {
      requiresSectionTitle = reqSec.title;
      if (!isSectionUnlockedForUser(reqSec, userUnlockedSectionIds)) {
        isPrerequisiteLocked = true;
      }
    }
  }

  const allHints = safeParseJsonArray<string>(puzzle.hints_json).filter(
    (h) => h && h.trim().length > 0
  );
  const threshold = Math.max(0, Number(puzzle.hint_attempts_threshold) || 0);

  let visibleHints: string[] = [];
  let hintsLockedReason = '';

  if (!isPrerequisiteLocked && allHints.length > 0) {
    if (isSolved || puzzle.hint_unlock_mode === 'immediate' || threshold === 0) {
      visibleHints = allHints;
    } else {
      if (failedAttempts >= threshold) {
        visibleHints = allHints;
      } else {
        const remaining = threshold - failedAttempts;
        hintsLockedReason = `Hints vergrendeld. Wordt zichtbaar na nog ${remaining} foute ${
          remaining === 1 ? 'poging' : 'pogingen'
        }.`;
      }
    }
  }

  const targetSec = puzzle.unlocks_section_id ? sectionMap.get(puzzle.unlocks_section_id) : undefined;
  const acceptedList = safeParseJsonArray<string>(puzzle.accepted_answers_json);
  const primaryAnswer = acceptedList[0] || 'ZIPFEL';
  const widgetPayload = isPrerequisiteLocked
    ? { widgetType: 'Locked' }
    : buildSafeWidgetPayload(
        puzzle.id,
        puzzle.puzzle_type,
        primaryAnswer,
        puzzle.widget_config_json || '{}'
      );

  return {
    id: puzzle.id,
    title: puzzle.title,
    puzzleType: puzzle.puzzle_type,
    difficulty: puzzle.difficulty,
    description: puzzle.description,
    isPersonalized,
    assignedUserIds,
    requiresSectionId: puzzle.requires_section_id,
    requiresSectionTitle,
    isPrerequisiteLocked,
    widgetPayload,
    // Strip puzzle instructions and media if prerequisite section is still locked
    instructions: isPrerequisiteLocked
      ? `🔒 VERGRENDELDE PUZZEL: Deze uitdaging opent pas nadat [${requiresSectionTitle}] is ontgrendeld.`
      : puzzle.instructions,
    imageUrl: isPrerequisiteLocked ? '' : puzzle.image_url,
    audioUrl: isPrerequisiteLocked ? '' : puzzle.audio_url,
    videoUrl: isPrerequisiteLocked ? '' : puzzle.video_url,
    attachments: isPrerequisiteLocked
      ? []
      : safeParseJsonArray<{ name: string; url: string; size?: string }>(puzzle.attachments_json),
    totalHintsCount: isPrerequisiteLocked ? 0 : allHints.length,
    visibleHints,
    hintUnlockMode: puzzle.hint_unlock_mode,
    hintAttemptsThreshold: threshold,
    hintsLockedReason,
    unlocksSectionId: puzzle.unlocks_section_id,
    unlocksSectionTitle: targetSec?.title || null,
    unlocksSectionScope: targetSec?.unlock_scope || null,
    sectionId: puzzle.section_id,
    displayOrder: puzzle.display_order,
    firstSolvedByName: puzzle.first_solved_by_name,
    firstSolvedAt: puzzle.first_solved_at,
    isSolved,
    solvedAt: progress?.solved_at || null,
    failedAttempts,
    elapsedSeconds,
    successMessage: isSolved ? puzzle.success_message : null,
    explanation: isSolved ? puzzle.explanation : null,
    nextClueText: isSolved ? puzzle.next_clue_text : null,
  };
}

/**
 * GET /api/puzzles
 * List active puzzles visible to the authenticated user.
 */
router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;

  const allPuzzles = db
    .prepare('SELECT * FROM puzzles WHERE is_active = 1 ORDER BY display_order ASC, id ASC')
    .all() as unknown as RawPuzzleRow[];

  const visCtx = buildVisibilityContext(userId);

  // Filter puzzles by personalized assignment AND initial hidden/revealed state
  const visiblePuzzles = allPuzzles.filter((p) => isPuzzleVisibleToUser(p, userId, visCtx));

  const progressRows = db
    .prepare(
      'SELECT puzzle_id, failed_attempts, is_solved, solved_at, first_opened_at FROM user_puzzle_progress WHERE user_id = ?'
    )
    .all(userId) as Array<{
    puzzle_id: number;
    failed_attempts: number;
    is_solved: number;
    solved_at: string | null;
    first_opened_at: string | null;
  }>;
  const progressMap = new Map(progressRows.map((r) => [r.puzzle_id, r]));

  const sections = db
    .prepare('SELECT id, title, unlock_mode, unlock_scope, is_globally_unlocked FROM sections')
    .all() as Array<{
    id: number;
    title: string;
    unlock_mode: string;
    unlock_scope: string;
    is_globally_unlocked: number;
  }>;
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  const userUnlockedSectionIds = new Set(
    (
      db
        .prepare('SELECT section_id FROM user_section_unlocks WHERE user_id = ?')
        .all(userId) as Array<{ section_id: number }>
    ).map((r) => r.section_id)
  );

  const formatted = visiblePuzzles.map((p) =>
    formatPuzzleForUser(p, progressMap.get(p.id), sectionMap, userUnlockedSectionIds)
  );
  res.json({ puzzles: formatted });
});

/**
 * POST /api/puzzles/:id/open
 * Records the timestamp when a user first opens a puzzle (for time-gated decryption helpers).
 */
router.post('/:id/open', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const puzzleId = Number(req.params.id);

  const existing = db
    .prepare(
      'SELECT failed_attempts, is_solved, solved_at, first_opened_at FROM user_puzzle_progress WHERE user_id = ? AND puzzle_id = ?'
    )
    .get(userId, puzzleId) as
    | {
        failed_attempts: number;
        is_solved: number;
        solved_at: string | null;
        first_opened_at: string | null;
      }
    | undefined;

  if (!existing) {
    db.prepare(
      "INSERT INTO user_puzzle_progress (user_id, puzzle_id, failed_attempts, is_solved, first_opened_at, last_attempt_at) VALUES (?, ?, 0, 0, datetime('now'), datetime('now'))"
    ).run(userId, puzzleId);
  } else if (!existing.first_opened_at) {
    db.prepare(
      "UPDATE user_puzzle_progress SET first_opened_at = datetime('now') WHERE user_id = ? AND puzzle_id = ?"
    ).run(userId, puzzleId);
  }

  const row = db
    .prepare('SELECT first_opened_at FROM user_puzzle_progress WHERE user_id = ? AND puzzle_id = ?')
    .get(userId, puzzleId) as { first_opened_at: string | null } | undefined;

  let elapsedSeconds = 0;
  if (row?.first_opened_at) {
    const openedMs = new Date(row.first_opened_at + 'Z').getTime();
    if (!Number.isNaN(openedMs)) {
      elapsedSeconds = Math.max(0, Math.floor((Date.now() - openedMs) / 1000));
    }
  }

  res.json({ elapsedSeconds });
});

/**
 * POST /api/puzzles/:id/solve
 * Validates a user's submitted answer on the backend.
 */
router.post('/:id/solve', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const username = req.user!.username;
  const puzzleId = Number(req.params.id);
  const { answer } = req.body || {};

  if (!answer || String(answer).trim().length === 0) {
    res.status(400).json({ error: 'Vul een antwoord of ontsleutelingscode in.' });
    return;
  }

  const puzzle = db
    .prepare('SELECT * FROM puzzles WHERE id = ? AND is_active = 1')
    .get(puzzleId) as unknown as RawPuzzleRow | undefined;

  if (!puzzle) {
    res.status(404).json({ error: 'Puzzel niet gevonden of momenteel inactief.' });
    return;
  }

  // Enforce personalized puzzle assignment
  const assignedIds = safeParseJsonArray<number>(puzzle.assigned_user_ids_json).map(Number);
  if (assignedIds.length > 0 && !assignedIds.includes(userId)) {
    res.status(403).json({
      error: 'TOEGANG GEWEIGERD: Deze persoonlijke puzzel is exclusief toegewezen aan een andere deelnemer.',
    });
    return;
  }

  const sections = db
    .prepare('SELECT id, title, unlock_mode, unlock_scope, is_globally_unlocked FROM sections')
    .all() as Array<{
    id: number;
    title: string;
    unlock_mode: string;
    unlock_scope: string;
    is_globally_unlocked: number;
  }>;
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  const userUnlockedSectionIds = new Set(
    (
      db
        .prepare('SELECT section_id FROM user_section_unlocks WHERE user_id = ?')
        .all(userId) as Array<{ section_id: number }>
    ).map((r) => r.section_id)
  );

  // Enforce prerequisite section check
  if (puzzle.requires_section_id) {
    const reqSec = sectionMap.get(puzzle.requires_section_id);
    if (reqSec && !isSectionUnlockedForUser(reqSec, userUnlockedSectionIds)) {
      res.status(403).json({
        error: `This protocol is locked until [${reqSec.title}] has been unlocked.`,
      });
      return;
    }
  }

  const normalizeForPuzzle = (val: string): string => {
    const base = normalizeAnswer(val);
    // For Anagram puzzles, ignore all spaces as well as capitalization on both player answer and solution
    return puzzle.puzzle_type === 'Anagram' ? base.replace(/\s+/g, '') : base;
  };

  const acceptedAnswers = safeParseJsonArray<string>(puzzle.accepted_answers_json).map((a) =>
    normalizeForPuzzle(a)
  );
  const candidate = normalizeForPuzzle(String(answer));
  const isCorrect = acceptedAnswers.includes(candidate);

  const existingProgress = db
    .prepare(
      'SELECT failed_attempts, is_solved, solved_at FROM user_puzzle_progress WHERE user_id = ? AND puzzle_id = ?'
    )
    .get(userId, puzzleId) as
    | { failed_attempts: number; is_solved: number; solved_at: string | null }
    | undefined;

  if (!isCorrect) {
    const newFailed = (existingProgress?.failed_attempts || 0) + 1;
    if (existingProgress) {
      db.prepare(
        "UPDATE user_puzzle_progress SET failed_attempts = ?, last_attempt_at = datetime('now') WHERE user_id = ? AND puzzle_id = ?"
      ).run(newFailed, userId, puzzleId);
    } else {
      db.prepare(
        "INSERT INTO user_puzzle_progress (user_id, puzzle_id, failed_attempts, is_solved, last_attempt_at) VALUES (?, ?, ?, 0, datetime('now'))"
      ).run(userId, puzzleId, newFailed);
    }

    const updatedProgress = {
      failed_attempts: newFailed,
      is_solved: existingProgress?.is_solved || 0,
      solved_at: existingProgress?.solved_at || null,
    };

    res.json({
      correct: false,
      message: 'ONTSLEUTELING MISLUKT: Antwoord klopt niet. Controleer je oplossing en probeer opnieuw.',
      puzzle: formatPuzzleForUser(puzzle, updatedProgress, sectionMap, userUnlockedSectionIds),
    });
    return;
  }

  // Answer is CORRECT!
  const wasAlreadySolvedByUser = Boolean(existingProgress?.is_solved);
  if (existingProgress) {
    db.prepare(
      "UPDATE user_puzzle_progress SET is_solved = 1, solved_at = COALESCE(solved_at, datetime('now')), last_attempt_at = datetime('now') WHERE user_id = ? AND puzzle_id = ?"
    ).run(userId, puzzleId);
  } else {
    db.prepare(
      "INSERT INTO user_puzzle_progress (user_id, puzzle_id, failed_attempts, is_solved, solved_at, last_attempt_at) VALUES (?, ?, 0, 1, datetime('now'), datetime('now'))"
    ).run(userId, puzzleId);
  }

  let isPuzzleFirstBlood = false;
  if (!puzzle.first_solved_by_name) {
    isPuzzleFirstBlood = true;
    db.prepare(
      "UPDATE puzzles SET first_solved_by_user_id = ?, first_solved_by_name = ?, first_solved_at = datetime('now') WHERE id = ?"
    ).run(userId, username, puzzleId);
  }

  if (!wasAlreadySolvedByUser) {
    db.prepare(
      'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      userId,
      username,
      'PUZZLE_SOLVED',
      puzzleId,
      puzzle.title,
      isPuzzleFirstBlood
        ? `EERSTE OPLOSSER! ${username} heeft als allereerste ${puzzle.title} gekraakt!`
        : `${username} heeft ${puzzle.title} opgelost.`,
      isPuzzleFirstBlood ? 1 : 0
    );
  }

  let unlockedSectionInfo: {
    id: number;
    title: string;
    unlockScope: string;
    isFirstBlood: boolean;
    missionStatusLabel?: string | null;
  } | null = null;

  if (puzzle.unlocks_section_id) {
    const targetSection = db
      .prepare(
        'SELECT id, title, unlock_scope, is_globally_unlocked, first_unlocked_by_name, mission_status_on_unlock FROM sections WHERE id = ?'
      )
      .get(puzzle.unlocks_section_id) as
      | {
          id: number;
          title: string;
          unlock_scope: string;
          is_globally_unlocked: number;
          first_unlocked_by_name: string | null;
          mission_status_on_unlock: string | null;
        }
      | undefined;

    if (targetSection) {
      db.prepare(
        "INSERT OR IGNORE INTO user_section_unlocks (user_id, section_id, unlock_method, unlocked_at) VALUES (?, ?, ?, datetime('now'))"
      ).run(userId, targetSection.id, `Solved ${puzzle.title}`);
      userUnlockedSectionIds.add(targetSection.id);

      const newStatusLabel = (targetSection.mission_status_on_unlock || '').trim();
      if (newStatusLabel) {
        db.prepare(
          "INSERT OR REPLACE INTO site_settings (key, value) VALUES ('mission_status_label', ?)"
        ).run(newStatusLabel);
      }

      let isSectionFirstBlood = false;
      if (!targetSection.first_unlocked_by_name) {
        isSectionFirstBlood = true;
        db.prepare(
          "UPDATE sections SET first_unlocked_by_user_id = ?, first_unlocked_by_name = ?, first_unlocked_at = datetime('now'), first_unlock_method = ? WHERE id = ?"
        ).run(userId, username, `Solved ${puzzle.title}`, targetSection.id);
      }

      if (targetSection.unlock_scope === 'global' && targetSection.is_globally_unlocked === 0) {
        db.prepare('UPDATE sections SET is_globally_unlocked = 1 WHERE id = ?').run(
          targetSection.id
        );
        db.prepare(
          'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(
          userId,
          username,
          'GLOBAL_SECTION_UNLOCKED',
          targetSection.id,
          targetSection.title,
          `GROEPSDOORBRAAK! ${username} heeft [${targetSection.title}] ontgrendeld voor de hele groep!${
            newStatusLabel ? ` Missiestatus bijgewerkt naar [${newStatusLabel}].` : ''
          }`,
          1
        );
      } else if (!wasAlreadySolvedByUser) {
        db.prepare(
          'INSERT INTO activity_logs (user_id, username, event_type, target_id, target_title, details, is_first_blood) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(
          userId,
          username,
          'SECTION_UNLOCKED',
          targetSection.id,
          targetSection.title,
          `${username} heeft dossier [${targetSection.title}] ontgrendeld via ${puzzle.title}.${
            newStatusLabel ? ` Missiestatus bijgewerkt naar [${newStatusLabel}].` : ''
          }`,
          isSectionFirstBlood ? 1 : 0
        );
      }

      unlockedSectionInfo = {
        id: targetSection.id,
        title: targetSection.title,
        unlockScope: targetSection.unlock_scope,
        isFirstBlood: isSectionFirstBlood,
        missionStatusLabel: newStatusLabel || null,
      };
    }
  }

  const refreshedPuzzle = db
    .prepare('SELECT * FROM puzzles WHERE id = ?')
    .get(puzzleId) as unknown as RawPuzzleRow;

  const refreshedProgress = db
    .prepare(
      'SELECT failed_attempts, is_solved, solved_at, first_opened_at FROM user_puzzle_progress WHERE user_id = ? AND puzzle_id = ?'
    )
    .get(userId, puzzleId) as {
    failed_attempts: number;
    is_solved: number;
    solved_at: string | null;
    first_opened_at: string | null;
  };

  // Check if solving this puzzle newly revealed any hidden sections or puzzles
  const revealSecIds = new Set<number>(
    safeParseJsonArray<number>(puzzle.reveals_section_ids_json).map(Number)
  );
  const directSecTriggered = db
    .prepare('SELECT id FROM sections WHERE visible_after_puzzle_id = ?')
    .all(puzzleId) as Array<{ id: number }>;
  directSecTriggered.forEach((r) => revealSecIds.add(r.id));

  const revealedSections = Array.from(revealSecIds)
    .filter((sid) => sid !== puzzle.unlocks_section_id)
    .map((sid) => {
      const s = sectionMap.get(sid);
      return s ? { id: s.id, title: s.title, unlockScope: s.unlock_scope } : null;
    })
    .filter(Boolean);

  const revealPuzIds = safeParseJsonArray<number>(puzzle.reveals_puzzle_ids_json).map(Number);
  const revealedPuzzles = revealPuzIds
    .map((pid) => {
      const rp = db
        .prepare('SELECT id, title, assigned_user_ids_json FROM puzzles WHERE id = ? AND is_active = 1')
        .get(pid) as { id: number; title: string; assigned_user_ids_json: string } | undefined;
      if (!rp) return null;
      const assigned = safeParseJsonArray<number>(rp.assigned_user_ids_json).map(Number);
      if (assigned.length > 0 && !assigned.includes(userId)) return null;
      return { id: rp.id, title: rp.title };
    })
    .filter(Boolean);

  res.json({
    correct: true,
    isFirstBlood: isPuzzleFirstBlood,
    message: refreshedPuzzle.success_message || 'ACCESS GRANTED. Protocol solved!',
    unlockedSection: unlockedSectionInfo,
    revealedSections,
    revealedPuzzles,
    puzzle: formatPuzzleForUser(
      refreshedPuzzle,
      refreshedProgress,
      sectionMap,
      userUnlockedSectionIds
    ),
  });
});

export default router;
