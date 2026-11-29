import { db } from './db.ts';

function safeParseIds(raw: string | null | undefined): number[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(Number).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export interface VisibilityContext {
  userSolvedPuzzleIds: Set<number>;
  anySolvedPuzzleIds: Set<number>;
  userUnlockedSectionIds: Set<number>;
  anyUnlockedSectionIds: Set<number>;
  userRevealedSectionIds: Set<number>;
  globalRevealedSectionIds: Set<number>;
  userRevealedPuzzleIds: Set<number>;
  globalRevealedPuzzleIds: Set<number>;
  sectionUnlockedForUserMap: Map<number, boolean>;
  sectionUnlockedByAnyoneMap: Map<number, boolean>;
}

export function buildVisibilityContext(userId: number): VisibilityContext {
  const userSolvedRows = db
    .prepare('SELECT puzzle_id FROM user_puzzle_progress WHERE user_id = ? AND is_solved = 1')
    .all(userId) as Array<{ puzzle_id: number }>;
  const userSolvedPuzzleIds = new Set(userSolvedRows.map((r) => r.puzzle_id));

  const anySolvedRows = db
    .prepare('SELECT DISTINCT puzzle_id FROM user_puzzle_progress WHERE is_solved = 1')
    .all() as Array<{ puzzle_id: number }>;
  const anySolvedPuzzleIds = new Set(anySolvedRows.map((r) => r.puzzle_id));

  const userUnlockRows = db
    .prepare('SELECT section_id FROM user_section_unlocks WHERE user_id = ?')
    .all(userId) as Array<{ section_id: number }>;
  const userUnlockedSectionIds = new Set(userUnlockRows.map((r) => r.section_id));

  const anyUnlockRows = db
    .prepare('SELECT DISTINCT section_id FROM user_section_unlocks')
    .all() as Array<{ section_id: number }>;
  const anyUnlockedSectionIds = new Set(anyUnlockRows.map((r) => r.section_id));

  const allSections = db
    .prepare(
      'SELECT id, unlock_mode, unlock_scope, is_globally_unlocked FROM sections WHERE is_visible = 1'
    )
    .all() as Array<{
    id: number;
    unlock_mode: string;
    unlock_scope: string;
    is_globally_unlocked: number;
  }>;

  const sectionUnlockedForUserMap = new Map<number, boolean>();
  const sectionUnlockedByAnyoneMap = new Map<number, boolean>();

  for (const sec of allSections) {
    const unlockedForUser =
      sec.unlock_mode === 'always_unlocked' ||
      ((sec.unlock_scope === 'global' || sec.unlock_scope === 'consensus') &&
        sec.is_globally_unlocked === 1) ||
      (sec.unlock_scope === 'individual' && userUnlockedSectionIds.has(sec.id));

    const unlockedByAnyone =
      unlockedForUser ||
      (sec.unlock_scope === 'individual' && anyUnlockedSectionIds.has(sec.id));

    sectionUnlockedForUserMap.set(sec.id, unlockedForUser);
    sectionUnlockedByAnyoneMap.set(sec.id, unlockedByAnyone);
  }

  const allPuzzles = db
    .prepare(
      'SELECT id, unlocks_section_id, reveals_section_ids_json, reveals_puzzle_ids_json FROM puzzles WHERE is_active = 1'
    )
    .all() as Array<{
    id: number;
    unlocks_section_id: number | null;
    reveals_section_ids_json: string;
    reveals_puzzle_ids_json: string;
  }>;

  const userRevealedSectionIds = new Set<number>();
  const globalRevealedSectionIds = new Set<number>();
  const userRevealedPuzzleIds = new Set<number>();
  const globalRevealedPuzzleIds = new Set<number>();

  for (const p of allPuzzles) {
    const revSecs = safeParseIds(p.reveals_section_ids_json);
    if (p.unlocks_section_id) revSecs.push(Number(p.unlocks_section_id));
    const revPuzs = safeParseIds(p.reveals_puzzle_ids_json);

    if (userSolvedPuzzleIds.has(p.id)) {
      revSecs.forEach((sid) => userRevealedSectionIds.add(sid));
      revPuzs.forEach((pid) => userRevealedPuzzleIds.add(pid));
    }
    if (anySolvedPuzzleIds.has(p.id)) {
      revSecs.forEach((sid) => globalRevealedSectionIds.add(sid));
      revPuzs.forEach((pid) => globalRevealedPuzzleIds.add(pid));
    }
  }

  return {
    userSolvedPuzzleIds,
    anySolvedPuzzleIds,
    userUnlockedSectionIds,
    anyUnlockedSectionIds,
    userRevealedSectionIds,
    globalRevealedSectionIds,
    userRevealedPuzzleIds,
    globalRevealedPuzzleIds,
    sectionUnlockedForUserMap,
    sectionUnlockedByAnyoneMap,
  };
}

export function isSectionVisibleToUser(
  sec: {
    id: number;
    is_visible: number;
    assigned_user_ids_json: string;
    unlock_scope: string;
    visibility_mode?: string;
    visible_after_section_id?: number | null;
    visible_after_puzzle_id?: number | null;
    reveal_scope?: string;
  },
  userId: number,
  ctx: VisibilityContext
): boolean {
  if (!sec.is_visible) return false;
  const assigned = safeParseIds(sec.assigned_user_ids_json);
  if (assigned.length > 0 && !assigned.includes(userId)) return false;

  const isUnlockedForUser = Boolean(ctx.sectionUnlockedForUserMap.get(sec.id));
  // If already unlocked for this user, it is always visible
  if (isUnlockedForUser) return true;

  const vMode = sec.visibility_mode || 'always_visible';
  if (vMode === 'always_visible') return true;

  if (vMode === 'hidden_until_unlocked') {
    return isUnlockedForUser;
  }

  // vMode === 'hidden_until_revealed'
  const isGlobalScope =
    (sec.unlock_scope === 'consensus' || sec.unlock_scope === 'global') &&
    sec.reveal_scope !== 'individual';

  // 1. Revealed by a puzzle's reveals_section_ids_json
  if (isGlobalScope && ctx.globalRevealedSectionIds.has(sec.id)) return true;
  if (ctx.userRevealedSectionIds.has(sec.id)) return true;

  // 2. Revealed by visible_after_puzzle_id
  if (sec.visible_after_puzzle_id) {
    const pid = Number(sec.visible_after_puzzle_id);
    if (isGlobalScope && ctx.anySolvedPuzzleIds.has(pid)) return true;
    if (ctx.userSolvedPuzzleIds.has(pid)) return true;
  }

  // 3. Revealed by visible_after_section_id (unlocking a certain section makes this section visible)
  if (sec.visible_after_section_id) {
    const sid = Number(sec.visible_after_section_id);
    if (isGlobalScope && ctx.sectionUnlockedByAnyoneMap.get(sid)) return true;
    if (ctx.sectionUnlockedForUserMap.get(sid)) return true;
  }

  return false;
}

export function isPuzzleVisibleToUser(
  puzzle: {
    id: number;
    is_active: number;
    assigned_user_ids_json: string;
    is_hidden_initially?: number;
    visible_after_section_id?: number | null;
  },
  userId: number,
  ctx: VisibilityContext
): boolean {
  if (!puzzle.is_active) return false;
  const assigned = safeParseIds(puzzle.assigned_user_ids_json);
  if (assigned.length > 0 && !assigned.includes(userId)) return false;

  // If already solved by user, always visible
  if (ctx.userSolvedPuzzleIds.has(puzzle.id)) return true;

  if (!puzzle.is_hidden_initially) return true;

  // Hidden initially until revealed by another puzzle or by unlocking a section
  if (ctx.userRevealedPuzzleIds.has(puzzle.id)) return true;
  // If personalized to this user and a trigger puzzle was solved by anyone in the group
  if (assigned.includes(userId) && ctx.globalRevealedPuzzleIds.has(puzzle.id)) return true;

  if (puzzle.visible_after_section_id) {
    const sid = Number(puzzle.visible_after_section_id);
    if (ctx.sectionUnlockedForUserMap.get(sid)) return true;
  }

  return false;
}
