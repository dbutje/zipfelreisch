export type UserRole = 'admin' | 'operative' | 'guest';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  avatarBadge: string;
  previewMode: boolean;
  createdAt?: string;
}

export interface DemoHint {
  friendUsername: string;
  friendPassword: string;
  secondFriendUsername?: string;
  secondFriendPassword?: string;
  adminUsername: string;
  adminPassword: string;
}

export interface PublicSettings {
  site_title: string;
  group_name: string;
  agency_name: string;
  site_codename: string;
  intro_message: string;
  mission_briefing_subtext: string;
  mission_status_label: string;
  countdown_enabled: boolean;
  countdown_date: string;
  countdown_heading: string;
  countdown_completed_message: string;
  visual_theme: string;
  footer_text: string;
  show_demo_credentials: boolean;
  ui_texts: Record<string, string>;
  demo_hint?: DemoHint | null;
}

export interface DashboardStats {
  totalSections: number;
  unlockedSectionsCount: number;
  globallyUnlockedSectionsCount: number;
  totalPuzzles: number;
  solvedPuzzlesCount: number;
  overallProgressPercent: number;
}

export interface ActivityLog {
  id: number;
  username: string;
  event_type: string;
  target_title: string;
  details: string;
  is_first_blood: number;
  created_at: string;
}

export interface LeaderboardEntry {
  id: number;
  username: string;
  role: string;
  avatarBadge: string;
  solvedPuzzlesCount: number;
  unlockedSectionsCount: number;
  firstBloodCount: number;
  lastActiveAt: string;
}

export interface FileAttachment {
  name: string;
  url: string;
  size?: string;
}

export interface Puzzle {
  id: number;
  title: string;
  puzzleType: string;
  difficulty: string;
  description: string;
  isPersonalized?: boolean;
  assignedUserIds?: number[];
  requiresSectionId?: number | null;
  requiresSectionTitle?: string | null;
  isPrerequisiteLocked?: boolean;
  widgetPayload?: Record<string, any>;
  instructions: string;
  imageUrl: string;
  audioUrl: string;
  videoUrl: string;
  attachments: FileAttachment[];
  totalHintsCount: number;
  visibleHints: string[];
  hintUnlockMode: 'immediate' | 'after_attempts';
  hintAttemptsThreshold: number;
  hintsLockedReason: string;
  unlocksSectionId: number | null;
  unlocksSectionTitle: string | null;
  unlocksSectionScope: string | null;
  sectionId: number | null;
  displayOrder: number;
  firstSolvedByName: string | null;
  firstSolvedAt: string | null;
  isSolved: boolean;
  solvedAt: string | null;
  failedAttempts: number;
  elapsedSeconds?: number;
  successMessage: string | null;
  explanation: string | null;
  nextClueText: string | null;
}

export interface AdditionalClue {
  label: string;
  value: string;
}

export interface LinkedPuzzleSummary {
  id: number;
  title: string;
  isSolved: boolean;
}

export interface ConsensusOperativeStatus {
  userId: number;
  username: string;
  hasVerified: boolean;
  verifiedAt: string | null;
}

export interface ConsensusStatus {
  requiredCount: number;
  verifiedCount: number;
  currentUserVerified: boolean;
  isComplete: boolean;
  operatives: ConsensusOperativeStatus[];
}

export interface Section {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  teaserImageUrl?: string | null;
  unlockMode: 'always_unlocked' | 'password' | 'puzzle' | 'both';
  unlockScope: 'individual' | 'global' | 'consensus';
  isPersonalized?: boolean;
  assignedUserIds?: number[];
  consensusStatus?: ConsensusStatus | null;
  canUsePassword: boolean;
  isUnlocked: boolean;
  isGloballyUnlocked: boolean;
  userUnlockedAt: string | null;
  userUnlockMethod: string | null;
  firstUnlockedByName: string | null;
  firstUnlockedAt: string | null;
  firstUnlockMethod: string | null;
  displayOrder: number;
  linkedPuzzles: LinkedPuzzleSummary[];
  content: string | null;
  additionalClues: AdditionalClue[];
  imageUrl: string | null;
  images: string[];
  videoUrl: string | null;
  attachments: FileAttachment[];
  embeddedPuzzles: LinkedPuzzleSummary[];
}

export interface AdminPuzzle
  extends Omit<
    Puzzle,
    | 'visibleHints'
    | 'totalHintsCount'
    | 'hintsLockedReason'
    | 'isSolved'
    | 'solvedAt'
    | 'failedAttempts'
  > {
  acceptedAnswers: string[];
  hints: string[];
  assignedUserIds: number[];
  requiresSectionId: number | null;
  isHiddenInitially?: boolean;
  visibleAfterSectionId?: number | null;
  revealsSectionIds?: number[];
  revealsPuzzleIds?: number[];
  widgetConfig?: Record<string, any>;
  isActive: boolean;
}

export interface AdminConsensusKey {
  userId: number;
  username: string;
  passwordPlain: string;
}

export interface AdminSection {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  teaserImageUrl?: string;
  unlockMode: 'always_unlocked' | 'password' | 'puzzle' | 'both';
  unlockScope: 'individual' | 'global' | 'consensus';
  hasPassword: boolean;
  passwordPlainHint: string;
  assignedUserIds: number[];
  consensusKeys: AdminConsensusKey[];
  visibilityMode?: 'always_visible' | 'hidden_until_unlocked' | 'hidden_until_revealed';
  visibleAfterSectionId?: number | null;
  visibleAfterPuzzleId?: number | null;
  revealScope?: 'global' | 'individual';
  missionStatusOnUnlock?: string;
  embeddedPuzzleIds?: number[];
  content: string;
  additionalClues: AdditionalClue[];
  imageUrl: string;
  images: string[];
  videoUrl: string;
  attachments: FileAttachment[];
  displayOrder: number;
  isVisible: boolean;
  isGloballyUnlocked: boolean;
  firstUnlockedByName: string | null;
  firstUnlockedAt: string | null;
  firstUnlockMethod: string | null;
}

export interface AdminParticipant {
  id: number;
  username: string;
  role: UserRole;
  avatarBadge: string;
  createdAt: string;
  lastActiveAt: string;
  solvedPuzzles: Array<{ id: number; title: string; solved_at: string; failed_attempts: number }>;
  failedPuzzles: Array<{ id: number; title: string; failed_attempts: number }>;
  unlockedSections: Array<{ id: number; title: string; unlock_method: string; unlocked_at: string }>;
}
