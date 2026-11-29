import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  Terminal,
  FolderLock,
  Users,
  Plus,
  Edit3,
  Trash2,
  Save,
  Eye,
  RotateCcw,
  Upload,
  CheckCircle2,
  Globe,
  UserCheck,
  Clock,
  KeyRound,
  Trophy,
  Target,
  X,
} from 'lucide-react';
import { apiFetch, uploadFile } from '../api';
import { useAuth } from '../context/AuthContext';
import type {
  AdminPuzzle,
  AdminSection,
  AdminParticipant,
  AdminConsensusKey,
  FileAttachment,
  AdditionalClue,
  UserRole,
} from '../types';

const PUZZLE_TYPES = [
  'Riddle',
  'Personalized Puzzle',
  'Anagram',
  'Cryptogram',
  'Caesar Cipher',
  'Pigpen Cipher',
  'Morse Code',
  'Binary',
  'Letter to Music Note Cipher',
  'Number to Music Note Cipher',
  'Cryptex',
  'Sudoku',
  'Numerical Puzzle',
  'Hidden Message',
  'Spot the Difference',
  'Polybius Square',
  'Frequency Tuner',
  'Word Puzzle',
  'Image-Based Puzzle',
  'Text Question',
  'Password Challenge',
  'Custom Puzzle',
];

export const AdminPage: React.FC = () => {
  const { user, refreshDashboard, togglePreviewMode } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'puzzles' | 'sections' | 'settings' | 'participants'>(
    'puzzles'
  );
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // CMS Data state
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [puzzles, setPuzzles] = useState<AdminPuzzle[]>([]);
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [participants, setParticipants] = useState<AdminParticipant[]>([]);

  // Puzzle Editor Form State
  const [editingPuzzleId, setEditingPuzzleId] = useState<number | null>(null);
  const [showPuzzleForm, setShowPuzzleForm] = useState(false);
  const [puzzleForm, setPuzzleForm] = useState({
    title: '',
    puzzleType: 'Riddle',
    difficulty: 'Level 2 // Field Operative',
    description: '',
    instructions: '',
    acceptedAnswersText: '',
    unlocksSectionId: '',
    sectionId: '',
    requiresSectionId: '',
    assignedUserIds: [] as number[],
    isHiddenInitially: false,
    visibleAfterSectionId: '',
    revealsSectionIds: [] as number[],
    revealsPuzzleIds: [] as number[],
    widgetConfig: {
      helperUnlockMode: 'after_attempts_or_time',
      helperUnlockAttempts: 3,
      helperUnlockMinutes: 5,
      morseAudio: true,
      morseLight: true,
      morseVisualDots: true,
      caesarShift: 13,
      cryptexWheels: 5,
      musicShowSheetNotes: 'hidden',
      musicShowKeyNotes: 'hidden',
      musicAvailableLetters: '',
      musicNumberCount: 10,
      cipherSourceText: '',
    } as Record<string, any>,
    hintsText: '',
    hintUnlockMode: 'immediate' as 'immediate' | 'after_attempts',
    hintAttemptsThreshold: 2,
    imageUrl: '',
    audioUrl: '',
    videoUrl: '',
    attachments: [] as FileAttachment[],
    successMessage: 'ACCESS GRANTED. Decryption verified!',
    explanation: '',
    nextClueText: '',
    displayOrder: 1,
    isActive: true,
  });

  // Section Editor Form State
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [previewSection, setPreviewSection] = useState<AdminSection | null>(null);
  const [sectionForm, setSectionForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    unlockMode: 'both' as 'always_unlocked' | 'password' | 'puzzle' | 'both',
    unlockScope: 'individual' as 'individual' | 'global' | 'consensus',
    password: '',
    clearPassword: false,
    assignedUserIds: [] as number[],
    consensusKeys: [] as AdminConsensusKey[],
    visibilityMode: 'always_visible' as
      | 'always_visible'
      | 'hidden_until_unlocked'
      | 'hidden_until_revealed',
    visibleAfterSectionId: '',
    visibleAfterPuzzleId: '',
    revealScope: 'global' as 'global' | 'individual',
    embeddedPuzzleIds: [] as number[],
    content: '',
    additionalClues: [] as AdditionalClue[],
    imageUrl: '',
    videoUrl: '',
    attachments: [] as FileAttachment[],
    displayOrder: 1,
    isVisible: true,
    isGloballyUnlocked: false,
  });

  // New Account Creation Form State
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendPass, setNewFriendPass] = useState('');
  const [newFriendRole, setNewFriendRole] = useState<UserRole>('operative');
  const [passwordEdits, setPasswordEdits] = useState<Record<number, string>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAdminOverview = useCallback(async () => {
    try {
      const data = await apiFetch<{
        settings: Record<string, string>;
        puzzles: AdminPuzzle[];
        sections: AdminSection[];
        participants: AdminParticipant[];
      }>('/api/admin/overview');

      setSiteSettings(data.settings);
      setPuzzles(data.puzzles);
      setSections(data.sections);
      setParticipants(data.participants);
    } catch (err: any) {
      showNotice(err.message || 'Failed to load Admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/');
      return;
    }
    loadAdminOverview();
  }, [user, navigate, loadAdminOverview]);

  const getUsernameById = (uid: number) => {
    return participants.find((p) => p.id === uid)?.username || `User #${uid}`;
  };

  // --- PUZZLE CRUD HANDLERS ---
  const openCreatePuzzle = () => {
    setEditingPuzzleId(null);
    setPuzzleForm({
      title: '',
      puzzleType: 'Riddle',
      difficulty: 'Level 2 // Field Operative',
      description: '',
      instructions: '',
      acceptedAnswersText: '',
      unlocksSectionId: '',
      sectionId: '',
      requiresSectionId: '',
      assignedUserIds: [],
      isHiddenInitially: false,
      visibleAfterSectionId: '',
      revealsSectionIds: [],
      revealsPuzzleIds: [],
      widgetConfig: {
        helperUnlockMode: 'after_attempts_or_time',
        helperUnlockAttempts: 3,
        helperUnlockMinutes: 5,
        morseAudio: true,
        morseLight: true,
        morseVisualDots: true,
        caesarShift: 13,
        cryptexWheels: 5,
        cipherSourceText: '',
      },
      hintsText: '',
      hintUnlockMode: 'immediate',
      hintAttemptsThreshold: 2,
      imageUrl: '',
      audioUrl: '',
      videoUrl: '',
      attachments: [],
      successMessage: 'ACCESS GRANTED. Protocol solved!',
      explanation: '',
      nextClueText: '',
      displayOrder: puzzles.length + 1,
      isActive: true,
    });
    setShowPuzzleForm(true);
  };

  const openEditPuzzle = (p: AdminPuzzle) => {
    setEditingPuzzleId(p.id);
    setPuzzleForm({
      title: p.title,
      puzzleType: p.puzzleType,
      difficulty: p.difficulty,
      description: p.description,
      instructions: p.instructions,
      acceptedAnswersText: p.acceptedAnswers.join(', '),
      unlocksSectionId: p.unlocksSectionId ? String(p.unlocksSectionId) : '',
      sectionId: p.sectionId ? String(p.sectionId) : '',
      requiresSectionId: p.requiresSectionId ? String(p.requiresSectionId) : '',
      assignedUserIds: p.assignedUserIds || [],
      isHiddenInitially: Boolean(p.isHiddenInitially),
      visibleAfterSectionId: p.visibleAfterSectionId ? String(p.visibleAfterSectionId) : '',
      revealsSectionIds: p.revealsSectionIds || [],
      revealsPuzzleIds: p.revealsPuzzleIds || [],
      widgetConfig: {
        helperUnlockMode: p.widgetConfig?.helperUnlockMode || 'after_attempts_or_time',
        helperUnlockAttempts: p.widgetConfig?.helperUnlockAttempts || 3,
        helperUnlockMinutes: p.widgetConfig?.helperUnlockMinutes || 5,
        morseAudio: p.widgetConfig?.morseAudio !== false,
        morseLight: p.widgetConfig?.morseLight !== false,
        morseVisualDots: p.widgetConfig?.morseVisualDots !== false,
        caesarShift: p.widgetConfig?.caesarShift || 13,
        cryptexWheels: p.widgetConfig?.cryptexWheels || 5,
        musicShowSheetNotes: p.widgetConfig?.musicShowSheetNotes || 'hidden',
        musicShowKeyNotes: p.widgetConfig?.musicShowKeyNotes || 'hidden',
        musicAvailableLetters: p.widgetConfig?.musicAvailableLetters || '',
        musicNumberCount: p.widgetConfig?.musicNumberCount || 10,
        cipherSourceText: p.widgetConfig?.cipherSourceText || '',
      },
      hintsText: p.hints.join('\n'),
      hintUnlockMode: p.hintUnlockMode,
      hintAttemptsThreshold: p.hintAttemptsThreshold,
      imageUrl: p.imageUrl || '',
      audioUrl: p.audioUrl || '',
      videoUrl: p.videoUrl || '',
      attachments: p.attachments || [],
      successMessage: p.successMessage || 'ACCESS GRANTED.',
      explanation: p.explanation || '',
      nextClueText: p.nextClueText || '',
      displayOrder: p.displayOrder,
      isActive: p.isActive,
    });
    setShowPuzzleForm(true);
  };

  const togglePuzzleAssignedUser = (uid: number) => {
    setPuzzleForm((prev) => {
      const exists = prev.assignedUserIds.includes(uid);
      return {
        ...prev,
        assignedUserIds: exists
          ? prev.assignedUserIds.filter((id) => id !== uid)
          : [...prev.assignedUserIds, uid],
      };
    });
  };

  const handleSavePuzzle = async (e: React.FormEvent) => {
    e.preventDefault();
    const acceptedAnswers = puzzleForm.acceptedAnswersText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    if (acceptedAnswers.length === 0) {
      showNotice('Please enter at least one accepted answer.');
      return;
    }

    const hints = puzzleForm.hintsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    const payload = {
      title: puzzleForm.title,
      puzzleType: puzzleForm.puzzleType,
      difficulty: puzzleForm.difficulty,
      description: puzzleForm.description,
      instructions: puzzleForm.instructions,
      acceptedAnswers,
      unlocksSectionId: puzzleForm.unlocksSectionId ? Number(puzzleForm.unlocksSectionId) : null,
      sectionId: puzzleForm.sectionId ? Number(puzzleForm.sectionId) : null,
      requiresSectionId: puzzleForm.requiresSectionId ? Number(puzzleForm.requiresSectionId) : null,
      assignedUserIds: puzzleForm.assignedUserIds,
      isHiddenInitially: puzzleForm.isHiddenInitially,
      visibleAfterSectionId: puzzleForm.visibleAfterSectionId
        ? Number(puzzleForm.visibleAfterSectionId)
        : null,
      revealsSectionIds: puzzleForm.revealsSectionIds,
      revealsPuzzleIds: puzzleForm.revealsPuzzleIds,
      widgetConfig: puzzleForm.widgetConfig,
      hints,
      hintUnlockMode: puzzleForm.hintUnlockMode,
      hintAttemptsThreshold: Number(puzzleForm.hintAttemptsThreshold) || 2,
      imageUrl: puzzleForm.imageUrl,
      audioUrl: puzzleForm.audioUrl,
      videoUrl: puzzleForm.videoUrl,
      attachments: puzzleForm.attachments,
      successMessage: puzzleForm.successMessage,
      explanation: puzzleForm.explanation,
      nextClueText: puzzleForm.nextClueText,
      displayOrder: Number(puzzleForm.displayOrder) || 1,
      isActive: puzzleForm.isActive,
    };

    try {
      if (editingPuzzleId) {
        await apiFetch(`/api/admin/puzzles/${editingPuzzleId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showNotice('Puzzle updated and published!');
      } else {
        await apiFetch('/api/admin/puzzles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice('New puzzle created and published!');
      }
      setShowPuzzleForm(false);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message || 'Failed to save puzzle.');
    }
  };

  const handleDeletePuzzle = async (id: number, title: string) => {
    if (!window.confirm(`Delete puzzle "${title}"?`)) return;
    try {
      await apiFetch(`/api/admin/puzzles/${id}`, { method: 'DELETE' });
      showNotice('Puzzle deleted.');
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  // --- SECTION CRUD HANDLERS ---
  const buildDefaultConsensusKeys = (existingKeys: AdminConsensusKey[] = []) => {
    const existingMap = new Map(existingKeys.map((k) => [k.userId, k.passwordPlain]));
    return participants
      .filter((p) => p.role === 'operative' || existingMap.has(p.id))
      .map((p) => ({
        userId: p.id,
        username: p.username,
        passwordPlain: existingMap.get(p.id) || '',
      }));
  };

  const openCreateSection = () => {
    setEditingSectionId(null);
    setSectionForm({
      title: '',
      subtitle: 'CLEARANCE REQUIRED',
      description: '',
      unlockMode: 'both',
      unlockScope: 'individual',
      password: '',
      clearPassword: false,
      assignedUserIds: [],
      consensusKeys: buildDefaultConsensusKeys([]),
      visibilityMode: 'always_visible',
      visibleAfterSectionId: '',
      visibleAfterPuzzleId: '',
      revealScope: 'global',
      embeddedPuzzleIds: [],
      content: '',
      additionalClues: [],
      imageUrl: '',
      videoUrl: '',
      attachments: [],
      displayOrder: sections.length + 1,
      isVisible: true,
      isGloballyUnlocked: false,
    });
    setShowSectionForm(true);
  };

  const openEditSection = (s: AdminSection) => {
    setEditingSectionId(s.id);
    setSectionForm({
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      unlockMode: s.unlockMode,
      unlockScope: s.unlockScope,
      password: '',
      clearPassword: false,
      assignedUserIds: s.assignedUserIds || [],
      consensusKeys: buildDefaultConsensusKeys(s.consensusKeys || []),
      visibilityMode: s.visibilityMode || 'always_visible',
      visibleAfterSectionId: s.visibleAfterSectionId ? String(s.visibleAfterSectionId) : '',
      visibleAfterPuzzleId: s.visibleAfterPuzzleId ? String(s.visibleAfterPuzzleId) : '',
      revealScope: s.revealScope || 'global',
      embeddedPuzzleIds: s.embeddedPuzzleIds || [],
      content: s.content,
      additionalClues: s.additionalClues || [],
      imageUrl: s.imageUrl || '',
      videoUrl: s.videoUrl || '',
      attachments: s.attachments || [],
      displayOrder: s.displayOrder,
      isVisible: s.isVisible,
      isGloballyUnlocked: s.isGloballyUnlocked,
    });
    setShowSectionForm(true);
  };

  const toggleSectionAssignedUser = (uid: number) => {
    setSectionForm((prev) => {
      const exists = prev.assignedUserIds.includes(uid);
      return {
        ...prev,
        assignedUserIds: exists
          ? prev.assignedUserIds.filter((id) => id !== uid)
          : [...prev.assignedUserIds, uid],
      };
    });
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSectionId) {
        await apiFetch(`/api/admin/sections/${editingSectionId}`, {
          method: 'PUT',
          body: JSON.stringify(sectionForm),
        });
        showNotice('Dossier section updated!');
      } else {
        await apiFetch('/api/admin/sections', {
          method: 'POST',
          body: JSON.stringify(sectionForm),
        });
        showNotice('New dossier section created!');
      }
      setShowSectionForm(false);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message || 'Failed to save section.');
    }
  };

  const handleDeleteSection = async (id: number, title: string) => {
    if (!window.confirm(`Delete section "${title}"?`)) return;
    try {
      await apiFetch(`/api/admin/sections/${id}`, { method: 'DELETE' });
      showNotice('Dossier section deleted.');
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleResetSectionGlobal = async (id: number) => {
    try {
      await apiFetch(`/api/admin/sections/${id}/reset-global`, { method: 'POST' });
      showNotice('Section lock & First Solver / Consensus record reset.');
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  // --- SETTINGS HANDLER ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...siteSettings,
          new_admin_password: newAdminPassword.trim() || undefined,
        }),
      });
      setNewAdminPassword('');
      showNotice('Website settings & countdown saved!');
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message || 'Failed to save settings.');
    }
  };

  // --- FILE UPLOAD HANDLER ---
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target:
      | 'puzzleImage'
      | 'puzzleAudio'
      | 'puzzleVideo'
      | 'puzzleAttachment'
      | 'sectionImage'
      | 'sectionVideo'
      | 'sectionAttachment'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(target);
    try {
      const uploaded = await uploadFile(file);
      if (target === 'puzzleImage') {
        setPuzzleForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      } else if (target === 'puzzleAudio') {
        setPuzzleForm((prev) => ({ ...prev, audioUrl: uploaded.url }));
      } else if (target === 'puzzleVideo') {
        setPuzzleForm((prev) => ({ ...prev, videoUrl: uploaded.url }));
      } else if (target === 'puzzleAttachment') {
        setPuzzleForm((prev) => ({
          ...prev,
          attachments: [
            ...prev.attachments,
            { name: uploaded.name, url: uploaded.url, size: uploaded.size },
          ],
        }));
      } else if (target === 'sectionImage') {
        setSectionForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      } else if (target === 'sectionVideo') {
        setSectionForm((prev) => ({ ...prev, videoUrl: uploaded.url }));
      } else if (target === 'sectionAttachment') {
        setSectionForm((prev) => ({
          ...prev,
          attachments: [
            ...prev.attachments,
            { name: uploaded.name, url: uploaded.url, size: uploaded.size },
          ],
        }));
      }
      showNotice(`Uploaded "${uploaded.name}" successfully.`);
    } catch (err: any) {
      showNotice(err.message || 'Upload failed.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  // --- PARTICIPANT & ACCOUNT MANAGEMENT ---
  const handleCreateParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim() || !newFriendPass.trim()) return;
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/participants', {
        method: 'POST',
        body: JSON.stringify({
          username: newFriendName,
          password: newFriendPass,
          role: newFriendRole,
        }),
      });
      setNewFriendName('');
      setNewFriendPass('');
      showNotice(res.message);
      await loadAdminOverview();
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleUpdateUserRole = async (userId: number, role: UserRole) => {
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/participants/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
      showNotice(res.message);
      await loadAdminOverview();
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleUpdateUserPassword = async (userId: number, username: string) => {
    const newPass = (passwordEdits[userId] || '').trim();
    if (newPass.length < 4) {
      showNotice('Password must be at least 4 characters.');
      return;
    }
    try {
      await apiFetch(`/api/admin/participants/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ password: newPass }),
      });
      setPasswordEdits((prev) => ({ ...prev, [userId]: '' }));
      showNotice(`Password updated for "${username}".`);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleResetParticipant = async (id: number, name: string) => {
    if (!window.confirm(`Reset all solved puzzles and unlocked dossiers for "${name}"?`)) return;
    try {
      await apiFetch(`/api/admin/participants/${id}/reset`, { method: 'POST' });
      showNotice(`Progress reset for ${name}.`);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleDeleteParticipant = async (id: number, name: string) => {
    if (!window.confirm(`Delete account "${name}"?`)) return;
    try {
      await apiFetch(`/api/admin/participants/${id}`, { method: 'DELETE' });
      showNotice(`Account ${name} deleted.`);
      await loadAdminOverview();
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleEnterPreviewMode = async () => {
    await togglePreviewMode(true, false);
    navigate('/');
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl border border-amber-400 bg-[#121a12] px-5 py-3.5 font-mono-classified text-xs text-amber-300 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Admin Header & Preview Mode Launcher */}
      <div className="rounded-3xl border border-amber-500/40 bg-[#101710] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-3 py-1 text-xs font-mono-classified uppercase tracking-widest text-orange-300 font-bold">
            <Settings className="w-3.5 h-3.5" />
            <span>DIRECTOR COMMAND CENTER // NO-CODE CMS</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            Syndicate Content, Accounts & Puzzle Manager
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca38f] max-w-2xl">
            Provision friend accounts (Admin, Operative, Guest), create personalized user-specific
            puzzles, configure Multi-Operative Consensus vaults, and manage the countdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleEnterPreviewMode}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 font-mono-classified text-xs font-bold uppercase text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Website as Visitor</span>
          </button>
        </div>
      </div>

      {/* CMS Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[#263524] bg-[#0c110c] p-2">
        {[
          { id: 'puzzles', label: `1. Puzzles (${puzzles.length})`, icon: Terminal },
          { id: 'sections', label: `2. Dossiers (${sections.length})`, icon: FolderLock },
          { id: 'participants', label: `3. Accounts (${participants.length})`, icon: Users },
          { id: 'settings', label: '4. Settings & Countdown', icon: Clock },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center justify-center gap-2 rounded-xl py-3 px-3 font-mono-classified text-xs font-bold uppercase transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow'
                  : 'text-[#9ca38f] hover:bg-[#162015] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-16 text-center font-mono-classified text-sm text-amber-400">
          // LOADING CMS DATA...
        </div>
      ) : (
        <>
          {/* ==========================================
              TAB 1: MANAGE PUZZLES
          ========================================== */}
          {activeTab === 'puzzles' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#263624] bg-[#101710] p-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Decryption Protocols & Personalized Puzzles
                  </h2>
                  <p className="text-xs text-[#9ca38f]">
                    Create general puzzles for everyone OR Personalized Puzzles visible only to
                    specific friends (e.g. giving each friend their personal consensus password).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreatePuzzle}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(234,179,8,0.25)]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Puzzle</span>
                </button>
              </div>

              {/* Puzzle Editor Form */}
              {showPuzzleForm && (
                <form
                  onSubmit={handleSavePuzzle}
                  className="rounded-3xl border-2 border-amber-500/50 bg-[#101810] p-6 sm:p-8 space-y-6 shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[#253423] pb-4">
                    <div>
                      <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                        // PUZZLE ENGINE EDITOR
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">
                        {editingPuzzleId ? 'Edit Puzzle Protocol' : 'Create New Puzzle Protocol'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPuzzleForm(false)}
                      className="rounded-lg border border-[#2c3b2a] p-1.5 text-[#9ca38f] hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Step 1: Name, Type, Difficulty */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        1. Give It a Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={puzzleForm.title}
                        onChange={(e) => setPuzzleForm({ ...puzzleForm, title: e.target.value })}
                        placeholder="e.g. Personal Assignment: Lukas's Cipher"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Puzzle Type
                      </label>
                      <select
                        value={puzzleForm.puzzleType}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, puzzleType: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      >
                        {PUZZLE_TYPES.map((pt) => (
                          <option key={pt} value={pt}>
                            {pt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Difficulty Label
                      </label>
                      <input
                        type="text"
                        value={puzzleForm.difficulty}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, difficulty: e.target.value })
                        }
                        placeholder="Level 2 // Field Operative"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>
                  </div>

                  {/* Dynamic Interactive Escape-Room Widget Configuration */}
                  {[
                    'Anagram',
                    'Cryptogram',
                    'Caesar Cipher',
                    'Pigpen Cipher',
                    'Morse Code',
                    'Binary',
                    'Letter to Music Note Cipher',
                    'Number to Music Note Cipher',
                    'Cryptex',
                    'Sudoku',
                    'Numerical Puzzle',
                    'Hidden Message',
                    'Spot the Difference',
                    'Polybius Square',
                    'Frequency Tuner',
                  ].includes(puzzleForm.puzzleType) && (
                    <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/15 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono-classified uppercase text-emerald-400 font-bold">
                          ⚡ INTERACTIVE [{puzzleForm.puzzleType.toUpperCase()}] WIDGET ENABLED
                        </span>
                        <span className="text-[11px] font-mono-classified text-[#9ca38f]">
                          Auto-encodes your primary Accepted Answer on the backend!
                        </span>
                      </div>

                      {/* Decryption Helper Unlock Rules (Time / Attempts / Disabled / Immediate) */}
                      {[
                        'Anagram',
                        'Cryptogram',
                        'Caesar Cipher',
                        'Pigpen Cipher',
                        'Morse Code',
                        'Binary',
                        'Letter to Music Note Cipher',
                        'Number to Music Note Cipher',
                        'Polybius Square',
                      ].includes(puzzleForm.puzzleType) && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-[#2a3b28] bg-[#0b100b] p-3 text-xs font-mono-classified">
                          <div>
                            <label className="block text-[11px] uppercase text-amber-400 mb-1">
                              Decryption Helper Tool Unlock Mode
                            </label>
                            <select
                              value={
                                puzzleForm.widgetConfig.helperUnlockMode || 'after_attempts_or_time'
                              }
                              onChange={(e) =>
                                setPuzzleForm({
                                  ...puzzleForm,
                                  widgetConfig: {
                                    ...puzzleForm.widgetConfig,
                                    helperUnlockMode: e.target.value,
                                  },
                                })
                              }
                              className="w-full rounded-lg border border-[#2d3e2b] bg-[#121912] px-2.5 py-2 text-white"
                            >
                              <option value="after_attempts_or_time">
                                Unlock After X Failed Tries OR Y Minutes
                              </option>
                              <option value="after_attempts">
                                Unlock After X Failed Attempts Only
                              </option>
                              <option value="after_time">
                                Unlock After Y Minutes Elapsed Only
                              </option>
                              <option value="disabled">
                                Disabled (Never Show Helper — Pure Cipher Only)
                              </option>
                              <option value="immediate">
                                Available Immediately (Optional Toggle)
                              </option>
                            </select>
                          </div>

                          {(puzzleForm.widgetConfig.helperUnlockMode === 'after_attempts' ||
                            puzzleForm.widgetConfig.helperUnlockMode === 'after_attempts_or_time' ||
                            !puzzleForm.widgetConfig.helperUnlockMode) && (
                            <div>
                              <label className="block text-[11px] uppercase text-[#b9c0ae] mb-1">
                                Failed Attempts to Unlock Helper
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={puzzleForm.widgetConfig.helperUnlockAttempts || 3}
                                onChange={(e) =>
                                  setPuzzleForm({
                                    ...puzzleForm,
                                    widgetConfig: {
                                      ...puzzleForm.widgetConfig,
                                      helperUnlockAttempts: Number(e.target.value),
                                    },
                                  })
                                }
                                className="w-full rounded-lg border border-[#2d3e2b] bg-[#121912] px-2.5 py-1.5 text-white"
                              />
                            </div>
                          )}

                          {(puzzleForm.widgetConfig.helperUnlockMode === 'after_time' ||
                            puzzleForm.widgetConfig.helperUnlockMode === 'after_attempts_or_time' ||
                            !puzzleForm.widgetConfig.helperUnlockMode) && (
                            <div>
                              <label className="block text-[11px] uppercase text-[#b9c0ae] mb-1">
                                Minutes Unsolved to Unlock Helper
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={240}
                                value={puzzleForm.widgetConfig.helperUnlockMinutes || 5}
                                onChange={(e) =>
                                  setPuzzleForm({
                                    ...puzzleForm,
                                    widgetConfig: {
                                      ...puzzleForm.widgetConfig,
                                      helperUnlockMinutes: Number(e.target.value),
                                    },
                                  })
                                }
                                className="w-full rounded-lg border border-[#2d3e2b] bg-[#121912] px-2.5 py-1.5 text-white"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {puzzleForm.puzzleType === 'Morse Code' && (
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono-classified">
                          <span className="text-amber-300 font-bold">
                            Morse Transmission Channels:
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-white cursor-pointer">
                            <input
                              type="checkbox"
                              checked={puzzleForm.widgetConfig.morseAudio !== false}
                              onChange={(e) =>
                                setPuzzleForm({
                                  ...puzzleForm,
                                  widgetConfig: {
                                    ...puzzleForm.widgetConfig,
                                    morseAudio: e.target.checked,
                                  },
                                })
                              }
                              className="accent-amber-500"
                            />
                            <span>🔊 Audio Beep Telegraph (660Hz)</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-white cursor-pointer">
                            <input
                              type="checkbox"
                              checked={puzzleForm.widgetConfig.morseLight !== false}
                              onChange={(e) =>
                                setPuzzleForm({
                                  ...puzzleForm,
                                  widgetConfig: {
                                    ...puzzleForm.widgetConfig,
                                    morseLight: e.target.checked,
                                  },
                                })
                              }
                              className="accent-amber-500"
                            />
                            <span>💡 Flashing Signal Light Beacon</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-white cursor-pointer">
                            <input
                              type="checkbox"
                              checked={puzzleForm.widgetConfig.morseVisualDots !== false}
                              onChange={(e) =>
                                setPuzzleForm({
                                  ...puzzleForm,
                                  widgetConfig: {
                                    ...puzzleForm.widgetConfig,
                                    morseVisualDots: e.target.checked,
                                  },
                                })
                              }
                              className="accent-amber-500"
                            />
                            <span>••− Visual Dots & Dashes Tape</span>
                          </label>
                        </div>
                      )}

                      {puzzleForm.puzzleType === 'Caesar Cipher' && (
                        <div className="flex items-center gap-3 text-xs font-mono-classified">
                          <label className="text-amber-300 font-bold">
                            Caesar Alphabet Shift (1–25):
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={25}
                            value={puzzleForm.widgetConfig.caesarShift || 13}
                            onChange={(e) =>
                              setPuzzleForm({
                                ...puzzleForm,
                                widgetConfig: {
                                  ...puzzleForm.widgetConfig,
                                  caesarShift: Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-1.5 text-white"
                          />
                        </div>
                      )}

                      {puzzleForm.puzzleType === 'Cryptex' && (
                        <div className="flex items-center gap-3 text-xs font-mono-classified">
                          <label className="text-amber-300 font-bold">
                            Number of Rotating Cryptex Wheels (Auto-matches answer length if left at
                            5):
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={10}
                            value={puzzleForm.widgetConfig.cryptexWheels || 5}
                            onChange={(e) =>
                              setPuzzleForm({
                                ...puzzleForm,
                                widgetConfig: {
                                  ...puzzleForm.widgetConfig,
                                  cryptexWheels: Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-1.5 text-white"
                          />
                        </div>
                      )}

                      {(puzzleForm.puzzleType === 'Letter to Music Note Cipher' ||
                        puzzleForm.puzzleType === 'Number to Music Note Cipher') && (
                        <div className="space-y-3 pt-1 text-xs font-mono-classified">
                          {puzzleForm.puzzleType === 'Letter to Music Note Cipher' ? (
                            <div className="rounded-xl border border-[#2a3b28] bg-[#0b100b] p-3 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="text-amber-300 font-bold">
                                  Available Letters / Notes Pool (Controls Difficulty):
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const firstAns = (
                                        puzzleForm.acceptedAnswersText.split(',')[0] || ''
                                      )
                                        .toUpperCase()
                                        .replace(/[^A-Z]/g, '');
                                      const unique = Array.from(new Set(firstAns.split('')))
                                        .sort()
                                        .join('');
                                      setPuzzleForm({
                                        ...puzzleForm,
                                        widgetConfig: {
                                          ...puzzleForm.widgetConfig,
                                          musicAvailableLetters: unique || 'ABCD',
                                        },
                                      });
                                    }}
                                    className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                                  >
                                    🎯 Answer Letters Only (Easy)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const firstAns = (
                                        puzzleForm.acceptedAnswersText.split(',')[0] || 'BIER'
                                      )
                                        .toUpperCase()
                                        .replace(/[^A-Z]/g, '');
                                      const set = new Set(firstAns.split(''));
                                      const decoys = 'ABCDEFGHKLMNOPRSTUVWXZ'.split('');
                                      for (const d of decoys) {
                                        if (set.size >= Math.max(6, firstAns.length + 3)) break;
                                        set.add(d);
                                      }
                                      setPuzzleForm({
                                        ...puzzleForm,
                                        widgetConfig: {
                                          ...puzzleForm.widgetConfig,
                                          musicAvailableLetters: Array.from(set).sort().join(''),
                                        },
                                      });
                                    }}
                                    className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                                  >
                                    🎵 Answer + Decoys (Medium)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPuzzleForm({
                                        ...puzzleForm,
                                        widgetConfig: {
                                          ...puzzleForm.widgetConfig,
                                          musicAvailableLetters: '',
                                        },
                                      })
                                    }
                                    className="rounded border border-[#2d3e2b] bg-[#141d14] px-2 py-0.5 text-[10px] text-[#9ca38f] hover:text-white cursor-pointer"
                                  >
                                    🎹 Full Alphabet A–Z (Hard)
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                value={puzzleForm.widgetConfig.musicAvailableLetters || ''}
                                onChange={(e) =>
                                  setPuzzleForm({
                                    ...puzzleForm,
                                    widgetConfig: {
                                      ...puzzleForm.widgetConfig,
                                      musicAvailableLetters: e.target.value
                                        .toUpperCase()
                                        .replace(/[^A-Z]/g, ''),
                                    },
                                  })
                                }
                                placeholder="Leave blank for all 26 letters (A-Z), or enter subset like ABCD or BEIR..."
                                className="w-full rounded-lg border border-[#2d3e2b] bg-[#121912] px-3 py-2 text-amber-200 placeholder-[#5c6656]"
                              />
                              <span className="block text-[11px] text-[#8e9682]">
                                Fewer letters (e.g. 4–8 letters) automatically spaces the musical
                                notes farther apart on a natural scale so friends can distinguish
                                each letter by ear much more easily!
                              </span>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-[#2a3b28] bg-[#0b100b] p-3 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="text-amber-300 font-bold">
                                  Amount of Numbers Available (Starting at 0 and working upwards):
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const digits = (
                                        puzzleForm.acceptedAnswersText.split(',')[0] || ''
                                      )
                                        .replace(/[^0-9]/g, '')
                                        .split('')
                                        .map(Number);
                                      const maxD = digits.length > 0 ? Math.max(...digits) : 3;
                                      setPuzzleForm({
                                        ...puzzleForm,
                                        widgetConfig: {
                                          ...puzzleForm.widgetConfig,
                                          musicNumberCount: Math.max(2, maxD + 1),
                                        },
                                      });
                                    }}
                                    className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                                  >
                                    🎯 Fit Answer Digits (Easy)
                                  </button>
                                  {[4, 6, 8, 10].map((cnt) => (
                                    <button
                                      key={cnt}
                                      type="button"
                                      onClick={() =>
                                        setPuzzleForm({
                                          ...puzzleForm,
                                          widgetConfig: {
                                            ...puzzleForm.widgetConfig,
                                            musicNumberCount: cnt,
                                          },
                                        })
                                      }
                                      className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                                    >
                                      0–{cnt - 1} ({cnt} Notes)
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <input
                                  type="number"
                                  min={2}
                                  max={26}
                                  value={puzzleForm.widgetConfig.musicNumberCount || 10}
                                  onChange={(e) =>
                                    setPuzzleForm({
                                      ...puzzleForm,
                                      widgetConfig: {
                                        ...puzzleForm.widgetConfig,
                                        musicNumberCount: Math.max(
                                          2,
                                          Math.min(26, Number(e.target.value) || 4)
                                        ),
                                      },
                                    })
                                  }
                                  className="w-24 rounded-lg border border-[#2d3e2b] bg-[#121912] px-3 py-2 text-amber-200 font-bold"
                                />
                                <span className="text-xs text-emerald-300">
                                  Active Buttons:{' '}
                                  <strong>
                                    {Array.from(
                                      {
                                        length: Math.max(
                                          2,
                                          Math.min(
                                            26,
                                            Number(puzzleForm.widgetConfig.musicNumberCount) || 10
                                          )
                                        ),
                                      },
                                      (_, i) => i
                                    ).join(', ')}
                                  </strong>
                                </span>
                              </div>
                              <span className="block text-[11px] text-[#8e9682]">
                                Having fewer numbers (e.g., 4 numbers: 0, 1, 2, 3) spaces the notes
                                wider apart on the musical staff so the melody is much easier to
                                decipher by ear!
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-amber-300 font-bold mb-1">
                                Show Note Names (C4, F4) on Sheet Music:
                              </label>
                              <select
                                value={puzzleForm.widgetConfig.musicShowSheetNotes || 'hidden'}
                                onChange={(e) =>
                                  setPuzzleForm({
                                    ...puzzleForm,
                                    widgetConfig: {
                                      ...puzzleForm.widgetConfig,
                                      musicShowSheetNotes: e.target.value,
                                    },
                                  })
                                }
                                className="w-full rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-2 text-white"
                              >
                                <option value="hidden">
                                  Hidden — No Note Labels on Sheet Music (Default)
                                </option>
                                <option value="helper">
                                  Unlockable via Helper Rules (After Failed Tries / Time)
                                </option>
                                <option value="always">
                                  Always Show Note Names on Sheet Music
                                </option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-amber-300 font-bold mb-1">
                                Show Note Names (C4, F4) on Letter Buttons:
                              </label>
                              <select
                                value={puzzleForm.widgetConfig.musicShowKeyNotes || 'hidden'}
                                onChange={(e) =>
                                  setPuzzleForm({
                                    ...puzzleForm,
                                    widgetConfig: {
                                      ...puzzleForm.widgetConfig,
                                      musicShowKeyNotes: e.target.value,
                                    },
                                  })
                                }
                                className="w-full rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-2 text-white"
                              >
                                <option value="hidden">
                                  Hidden — Letters Only, Match by Ear! (Default)
                                </option>
                                <option value="helper">
                                  Unlockable via Helper Rules (After Failed Tries / Time)
                                </option>
                                <option value="always">
                                  Always Show Note Names on Letter Buttons
                                </option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* User-Specific (Personalized) Assignment Selector */}
                  <div className="rounded-2xl border border-purple-500/40 bg-purple-950/15 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono-classified uppercase text-purple-300 font-bold flex items-center gap-1.5">
                        <Target className="w-4 h-4" />
                        PERSONALIZED USER ASSIGNMENT (WHO CAN SEE & SOLVE THIS PUZZLE?)
                      </span>
                      {puzzleForm.assignedUserIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPuzzleForm({ ...puzzleForm, assignedUserIds: [] })}
                          className="text-[11px] font-mono-classified text-amber-300 hover:underline cursor-pointer"
                        >
                          Reset to Everyone (All Users)
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#a6ad9b]">
                      Leave all unchecked so <strong>all users</strong> can see this puzzle, OR
                      select specific friend(s) below to make this a{' '}
                      <strong>Personalized Puzzle</strong> visible only to them:
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {participants.map((u) => {
                        const checked = puzzleForm.assignedUserIds.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-mono-classified cursor-pointer transition ${
                              checked
                                ? 'border-purple-400 bg-purple-500/25 text-white font-bold'
                                : 'border-[#2b3b28] bg-[#0b100b] text-[#9ca38f] hover:text-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePuzzleAssignedUser(u.id)}
                              className="accent-purple-500"
                            />
                            <span>
                              {u.username} ({u.role})
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Short Teaser Description */}
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Short Teaser Description
                    </label>
                    <input
                      type="text"
                      value={puzzleForm.description}
                      onChange={(e) =>
                        setPuzzleForm({ ...puzzleForm, description: e.target.value })
                      }
                      placeholder="Brief introduction shown on the puzzle card..."
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  {/* Step 2: Write the Riddle */}
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                      2. Write the Riddle / Puzzle Instructions *
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={puzzleForm.instructions}
                      onChange={(e) =>
                        setPuzzleForm({ ...puzzleForm, instructions: e.target.value })
                      }
                      placeholder="Write your riddle, anagram, cryptogram, or challenge instructions here..."
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  {/* Step 3, 4 & 5: Answer(s), Unlocks Section, Embed Inside Dossier, and Optional Prerequisite Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        3. Correct Answer(s) * (Comma-Separated)
                      </label>
                      <input
                        type="text"
                        required
                        value={puzzleForm.acceptedAnswersText}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, acceptedAnswersText: e.target.value })
                        }
                        placeholder="e.g. PARIS, City of Light"
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-amber-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        4. Automatically Unlocks Dossier
                      </label>
                      <select
                        value={puzzleForm.unlocksSectionId}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, unlocksSectionId: e.target.value })
                        }
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                      >
                        <option value="">
                          -- None (Reveal password in Success Message) --
                        </option>
                        {sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Unlocks: {sec.title} ({sec.unlockScope.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-emerald-400 mb-1.5">
                        5. Embed Inside Dossier (Shows in Dossier)
                      </label>
                      <select
                        value={puzzleForm.sectionId}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, sectionId: e.target.value })
                        }
                        className="w-full rounded-xl border border-emerald-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                      >
                        <option value="">-- Standalone (Not embedded in a Dossier) --</option>
                        {sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Show inside: {sec.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        6. Prerequisite Dossier (Optional Gate)
                      </label>
                      <select
                        value={puzzleForm.requiresSectionId}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, requiresSectionId: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                      >
                        <option value="">-- Always Available --</option>
                        {sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Locked until {sec.title} is unlocked
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Puzzle Initial Visibility & What Solving This Puzzle Reveals */}
                  <div className="rounded-2xl border border-amber-500/35 bg-[#0c120c] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#233121] pb-3">
                      <div>
                        <span className="text-xs font-mono-classified uppercase text-amber-400 font-bold block">
                          // PUZZLE VISIBILITY & DISCOVERY CHAIN (REVEAL OTHER PUZZLES OR DOSSIERS)
                        </span>
                        <span className="text-[11px] font-mono-classified text-[#9ca38f]">
                          Hide this puzzle initially until revealed, or make solving this puzzle
                          reveal new hidden puzzles and/or hidden dossiers!
                        </span>
                      </div>

                      <label className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-mono-classified font-bold text-amber-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={puzzleForm.isHiddenInitially}
                          onChange={(e) =>
                            setPuzzleForm({ ...puzzleForm, isHiddenInitially: e.target.checked })
                          }
                          className="h-4 w-4 accent-amber-500"
                        />
                        <span>👁️‍🗨️ Invisible by Default (Until Revealed)</span>
                      </label>
                    </div>

                    {puzzleForm.isHiddenInitially && (
                      <div className="rounded-xl border border-[#2a3928] bg-[#090d09] p-3 text-xs font-mono-classified">
                        <label className="block text-amber-300 font-bold mb-1">
                          Optional: Also Make This Puzzle Visible When This Dossier is Unlocked:
                        </label>
                        <select
                          value={puzzleForm.visibleAfterSectionId}
                          onChange={(e) =>
                            setPuzzleForm({ ...puzzleForm, visibleAfterSectionId: e.target.value })
                          }
                          className="w-full rounded-lg border border-[#2d3e2b] bg-[#121912] px-3 py-2 text-white"
                        >
                          <option value="">
                            -- Only revealed by another Puzzle that selects this Puzzle below --
                          </option>
                          {sections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              Become visible when [{sec.title}] is unlocked
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Reveal Dossiers without unlocking them */}
                      <div className="rounded-xl border border-[#253323] bg-[#090d09] p-3.5 space-y-2">
                        <span className="text-xs font-mono-classified uppercase text-amber-300 font-bold block">
                          Solving This Puzzle Makes These Dossiers VISIBLE:
                        </span>
                        <p className="text-[11px] text-[#8e9682]">
                          Reveals hidden dossiers (e.g. a Consensus Vault or password-locked
                          dossier) without unlocking them yet:
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1 max-h-36 overflow-y-auto">
                          {sections.map((sec) => {
                            const checked = puzzleForm.revealsSectionIds.includes(sec.id);
                            return (
                              <label
                                key={sec.id}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono-classified cursor-pointer transition ${
                                  checked
                                    ? 'border-amber-400 bg-amber-500/20 text-white font-bold'
                                    : 'border-[#253323] bg-[#111711] text-[#9ca38f] hover:text-white'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setPuzzleForm((prev) => ({
                                      ...prev,
                                      revealsSectionIds: checked
                                        ? prev.revealsSectionIds.filter((id) => id !== sec.id)
                                        : [...prev.revealsSectionIds, sec.id],
                                    }))
                                  }
                                  className="accent-amber-500"
                                />
                                <span>{sec.title}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Reveal other Puzzles */}
                      <div className="rounded-xl border border-[#253323] bg-[#090d09] p-3.5 space-y-2">
                        <span className="text-xs font-mono-classified uppercase text-purple-300 font-bold block">
                          Solving This Puzzle Makes These Puzzles VISIBLE:
                        </span>
                        <p className="text-[11px] text-[#8e9682]">
                          Reveals hidden puzzles (check "Invisible by Default" on the target
                          puzzles):
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1 max-h-36 overflow-y-auto">
                          {puzzles
                            .filter((other) => other.id !== editingPuzzleId)
                            .map((other) => {
                              const checked = puzzleForm.revealsPuzzleIds.includes(other.id);
                              return (
                                <label
                                  key={other.id}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono-classified cursor-pointer transition ${
                                    checked
                                      ? 'border-purple-400 bg-purple-500/25 text-white font-bold'
                                      : 'border-[#253323] bg-[#111711] text-[#9ca38f] hover:text-white'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setPuzzleForm((prev) => ({
                                        ...prev,
                                        revealsPuzzleIds: checked
                                          ? prev.revealsPuzzleIds.filter((id) => id !== other.id)
                                          : [...prev.revealsPuzzleIds, other.id],
                                      }))
                                    }
                                    className="accent-purple-500"
                                  />
                                  <span>{other.title}</span>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hints Configuration */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Optional Hints (One Hint Per Line)
                      </label>
                      <textarea
                        rows={2}
                        value={puzzleForm.hintsText}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, hintsText: e.target.value })
                        }
                        placeholder="Hint 1...&#10;Hint 2..."
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3 font-mono-classified text-xs text-white"
                      />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                          Hint Availability Mode
                        </label>
                        <select
                          value={puzzleForm.hintUnlockMode}
                          onChange={(e) =>
                            setPuzzleForm({
                              ...puzzleForm,
                              hintUnlockMode: e.target.value as 'immediate' | 'after_attempts',
                            })
                          }
                          className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3 py-2.5 font-mono-classified text-xs text-white"
                        >
                          <option value="immediate">Available Immediately</option>
                          <option value="after_attempts">Reveal After X Wrong Attempts</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Media & File Uploads */}
                  <div className="rounded-2xl border border-[#263624] bg-[#0c120c] p-4 space-y-4">
                    <span className="block text-xs font-mono-classified uppercase text-amber-400">
                      // OPTIONAL MEDIA & FILE ATTACHMENTS
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-mono-classified text-[#9ca38f] mb-1">
                          Image URL or Upload
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={puzzleForm.imageUrl}
                            onChange={(e) =>
                              setPuzzleForm({ ...puzzleForm, imageUrl: e.target.value })
                            }
                            placeholder="/assets/frog-seal.jpg"
                            className="flex-1 rounded-lg border border-[#2c3c2a] bg-[#090d09] px-2.5 py-2 font-mono-classified text-xs text-white"
                          />
                          <label className="inline-flex items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-300 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'puzzleImage')}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono-classified text-[#9ca38f] mb-1">
                          Audio URL or Upload
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={puzzleForm.audioUrl}
                            onChange={(e) =>
                              setPuzzleForm({ ...puzzleForm, audioUrl: e.target.value })
                            }
                            placeholder="Optional .mp3 URL"
                            className="flex-1 rounded-lg border border-[#2c3c2a] bg-[#090d09] px-2.5 py-2 font-mono-classified text-xs text-white"
                          />
                          <label className="inline-flex items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-300 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'puzzleAudio')}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono-classified text-[#9ca38f] mb-1">
                          Video URL or Upload
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={puzzleForm.videoUrl}
                            onChange={(e) =>
                              setPuzzleForm({ ...puzzleForm, videoUrl: e.target.value })
                            }
                            placeholder="MP4 or YouTube URL"
                            className="flex-1 rounded-lg border border-[#2c3c2a] bg-[#090d09] px-2.5 py-2 font-mono-classified text-xs text-white"
                          />
                          <label className="inline-flex items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-300 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'puzzleVideo')}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Post-Solve Messages */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        Success Message (Can reveal personal password!)
                      </label>
                      <textarea
                        rows={2}
                        value={puzzleForm.successMessage}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, successMessage: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-2.5 font-mono-classified text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Optional Explanation After Solving
                      </label>
                      <textarea
                        rows={2}
                        value={puzzleForm.explanation}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, explanation: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-2.5 font-mono-classified text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Optional Next Clue / Directive
                      </label>
                      <textarea
                        rows={2}
                        value={puzzleForm.nextClueText}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, nextClueText: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-2.5 font-mono-classified text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Order & Active Status */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#253423] pt-4">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-mono-classified text-[#9ca38f]">
                          Order:
                        </label>
                        <input
                          type="number"
                          value={puzzleForm.displayOrder}
                          onChange={(e) =>
                            setPuzzleForm({
                              ...puzzleForm,
                              displayOrder: Number(e.target.value),
                            })
                          }
                          className="w-16 rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-1.5 font-mono-classified text-xs text-white"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs font-mono-classified text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={puzzleForm.isActive}
                          onChange={(e) =>
                            setPuzzleForm({ ...puzzleForm, isActive: e.target.checked })
                          }
                          className="rounded accent-amber-500"
                        />
                        <span>Published & Active</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowPuzzleForm(false)}
                        className="rounded-xl border border-[#2c3b2a] px-4 py-2.5 font-mono-classified text-xs uppercase text-[#9ca38f] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                      >
                        <Save className="w-4 h-4" />
                        <span>Save & Publish Puzzle</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Existing Puzzles List */}
              <div className="space-y-3">
                {puzzles.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#273625] bg-[#101610] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-amber-300">
                          Order #{p.displayOrder} • {p.puzzleType}
                        </span>
                        {p.assignedUserIds && p.assignedUserIds.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-3 h-3" />
                            PERSONALIZED FOR: {p.assignedUserIds.map(getUsernameById).join(', ')}
                          </span>
                        ) : (
                          <span className="rounded bg-[#1a2519] px-2 py-0.5 text-[10px] font-mono-classified text-[#9ca38f]">
                            Visible to Everyone
                          </span>
                        )}
                        {p.isHiddenInitially && (
                          <span className="rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            👁️‍🗨️ HIDDEN UNTIL REVEALED
                          </span>
                        )}
                        {p.firstSolvedByName && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono-classified text-amber-300">
                            <Trophy className="w-3 h-3 text-amber-400" />
                            First Solved By: {p.firstSolvedByName}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-white">{p.title}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono-classified text-[#9ca38f]">
                        <span>
                          Accepted Answers:{' '}
                          <strong className="text-amber-300">
                            {p.acceptedAnswers.join(' | ')}
                          </strong>
                        </span>
                        {p.successMessage && (
                          <span className="text-emerald-300/90">
                            • Reward: "{p.successMessage}"
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPuzzle(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePuzzle(p.id, p.title)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-mono-classified text-red-300 hover:bg-red-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 2: MANAGE DOSSIER SECTIONS
          ========================================== */}
          {activeTab === 'sections' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#263624] bg-[#101710] p-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Password-Protected Sections & Multi-Operative Consensus Vaults
                  </h2>
                  <p className="text-xs text-[#9ca38f]">
                    Configure Individual Unlocks, Global Unlocks, Personalized Sections, or
                    Multi-Operative Consensus Sections (where every friend must enter their personal
                    password).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateSection}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(234,179,8,0.25)]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Section</span>
                </button>
              </div>

              {/* Section Editor Form */}
              {showSectionForm && (
                <form
                  onSubmit={handleSaveSection}
                  className="rounded-3xl border-2 border-amber-500/50 bg-[#101810] p-6 sm:p-8 space-y-6 shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[#253423] pb-4">
                    <div>
                      <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                        // DOSSIER SECTION BUILDER
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">
                        {editingSectionId ? 'Edit Dossier Section' : 'Create New Dossier Section'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSectionForm(false)}
                      className="rounded-lg border border-[#2c3b2a] p-1.5 text-[#9ca38f] hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        Section Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={sectionForm.title}
                        onChange={(e) =>
                          setSectionForm({ ...sectionForm, title: e.target.value })
                        }
                        placeholder="e.g. Dossier 05: The Grand Consensus Vault"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Classification Subtitle
                      </label>
                      <input
                        type="text"
                        value={sectionForm.subtitle}
                        onChange={(e) =>
                          setSectionForm({ ...sectionForm, subtitle: e.target.value })
                        }
                        placeholder="CLEARANCE LEVEL 5 // CONSENSUS LOCK"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Teaser Description
                    </label>
                    <input
                      type="text"
                      value={sectionForm.description}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, description: e.target.value })
                      }
                      placeholder="Short summary shown while locked..."
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  {/* User-Specific Visibility Selector for Sections */}
                  <div className="rounded-2xl border border-purple-500/40 bg-purple-950/15 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono-classified uppercase text-purple-300 font-bold flex items-center gap-1.5">
                        <Target className="w-4 h-4" />
                        SECTION VISIBILITY (ALL USERS VS. SPECIFIC USER(S) ONLY)
                      </span>
                      {sectionForm.assignedUserIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSectionForm({ ...sectionForm, assignedUserIds: [] })}
                          className="text-[11px] font-mono-classified text-amber-300 hover:underline cursor-pointer"
                        >
                          Reset to Everyone
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {participants.map((u) => {
                        const checked = sectionForm.assignedUserIds.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-mono-classified cursor-pointer transition ${
                              checked
                                ? 'border-purple-400 bg-purple-500/25 text-white font-bold'
                                : 'border-[#2b3b28] bg-[#0b100b] text-[#9ca38f] hover:text-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSectionAssignedUser(u.id)}
                              className="accent-purple-500"
                            />
                            <span>
                              {u.username} ({u.role})
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Unlock Scope (Individual vs Global vs Multi-User Consensus) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        Unlock Scope (Individual / Global / Consensus)
                      </label>
                      <select
                        value={sectionForm.unlockScope}
                        onChange={(e) =>
                          setSectionForm({
                            ...sectionForm,
                            unlockScope: e.target.value as 'individual' | 'global' | 'consensus',
                          })
                        }
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3 py-2.5 font-mono-classified text-xs text-white"
                      >
                        <option value="individual">
                          Individual (Each friend unlocks separately)
                        </option>
                        <option value="global">
                          Global (First solver unlocks for everyone)
                        </option>
                        <option value="consensus">
                          Multi-Operative Consensus (Unlocks ONLY after EVERY friend enters their
                          personal password!)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        Unlock Method
                      </label>
                      <select
                        value={sectionForm.unlockMode}
                        onChange={(e) =>
                          setSectionForm({
                            ...sectionForm,
                            unlockMode: e.target.value as any,
                          })
                        }
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3 py-2.5 font-mono-classified text-xs text-white"
                      >
                        <option value="both">Puzzle Unlock OR Direct Password</option>
                        <option value="password">Direct Password / Personal Key Only</option>
                        <option value="puzzle">Linked Puzzle Unlock Only</option>
                        <option value="always_unlocked">Always Unlocked (Public Briefing)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                        Master / Shared Section Password
                      </label>
                      <input
                        type="text"
                        value={sectionForm.password}
                        onChange={(e) =>
                          setSectionForm({ ...sectionForm, password: e.target.value })
                        }
                        placeholder={
                          editingSectionId
                            ? 'Leave blank to keep existing password'
                            : 'e.g. BLACKBIRD or GOLDENFROG'
                        }
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3 py-2.5 font-mono-classified text-xs text-amber-200"
                      />
                    </div>
                  </div>

                  {/* Dossier Initial Visibility & Discovery Rules (Including Consensus Dossier Reveal Options) */}
                  <div className="rounded-2xl border border-amber-500/35 bg-[#0c120c] p-5 space-y-4">
                    <div>
                      <span className="text-xs font-mono-classified uppercase text-amber-400 font-bold block">
                        // DOSSIER VISIBILITY & DISCOVERY RULES (WHEN DOES THIS DOSSIER APPEAR?)
                      </span>
                      <p className="text-xs text-[#9ca38f] mt-0.5">
                        Choose whether this dossier is visible from the start, invisible until
                        unlocked by a puzzle, or invisible until revealed by solving a puzzle or
                        unlocking another section.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono-classified">
                      <div>
                        <label className="block text-amber-300 font-bold mb-1.5">
                          Initial Visibility Mode
                        </label>
                        <select
                          value={sectionForm.visibilityMode}
                          onChange={(e) =>
                            setSectionForm({
                              ...sectionForm,
                              visibilityMode: e.target.value as any,
                            })
                          }
                          className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3 py-2.5 text-white"
                        >
                          <option value="always_visible">
                            Visible from the Start (Shows Locked Card)
                          </option>
                          <option value="hidden_until_unlocked">
                            Invisible Until Unlocked by a Puzzle
                          </option>
                          <option value="hidden_until_revealed">
                            Invisible Until Made Visible by a Puzzle or Section
                          </option>
                        </select>
                      </div>

                      {sectionForm.visibilityMode === 'hidden_until_revealed' && (
                        <>
                          <div>
                            <label className="block text-[#b9c0ae] mb-1.5">
                              Make Visible When This Section is Unlocked:
                            </label>
                            <select
                              value={sectionForm.visibleAfterSectionId}
                              onChange={(e) =>
                                setSectionForm({
                                  ...sectionForm,
                                  visibleAfterSectionId: e.target.value,
                                })
                              }
                              className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3 py-2.5 text-white"
                            >
                              <option value="">-- Optional Section Trigger --</option>
                              {sections
                                .filter((other) => other.id !== editingSectionId)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    Unlocking: {other.title}
                                  </option>
                                ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[#b9c0ae] mb-1.5">
                              OR Make Visible When This Puzzle is Solved:
                            </label>
                            <select
                              value={sectionForm.visibleAfterPuzzleId}
                              onChange={(e) =>
                                setSectionForm({
                                  ...sectionForm,
                                  visibleAfterPuzzleId: e.target.value,
                                })
                              }
                              className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3 py-2.5 text-white"
                            >
                              <option value="">-- Optional Puzzle Trigger --</option>
                              {puzzles.map((p) => (
                                <option key={p.id} value={p.id}>
                                  Solving: {p.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        </>
                      )}
                    </div>

                    {sectionForm.visibilityMode === 'hidden_until_revealed' &&
                      (sectionForm.unlockScope === 'consensus' ||
                        sectionForm.unlockScope === 'global') && (
                        <div className="rounded-xl border border-orange-500/30 bg-orange-950/15 p-3 text-xs font-mono-classified flex flex-wrap items-center justify-between gap-3">
                          <span className="text-orange-300 font-bold">
                            Consensus / Global Dossier Reveal Scope:
                          </span>
                          <select
                            value={sectionForm.revealScope}
                            onChange={(e) =>
                              setSectionForm({
                                ...sectionForm,
                                revealScope: e.target.value as 'global' | 'individual',
                              })
                            }
                            className="rounded-lg border border-orange-500/40 bg-[#090d09] px-3 py-1.5 text-white"
                          >
                            <option value="global">
                              Become Visible to ALL Friends Once Triggered by Any Operative
                              (Recommended)
                            </option>
                            <option value="individual">
                              Become Visible Per-Operative Only After They Trigger It Themselves
                            </option>
                          </select>
                        </div>
                      )}
                  </div>

                  {/* Per-Friend Personal Consensus Passwords Editor */}
                  {sectionForm.unlockScope === 'consensus' && (
                    <div className="rounded-2xl border-2 border-orange-500/40 bg-orange-950/15 p-5 space-y-3">
                      <div>
                        <span className="text-xs font-mono-classified uppercase text-orange-400 font-bold flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          PER-OPERATIVE PERSONAL PASSWORDS FOR CONSENSUS UNLOCK
                        </span>
                        <p className="text-xs text-[#b9c0ae] mt-1">
                          Assign each friend their personal password below (which they discover in
                          their Personalized Puzzle). The section will ONLY unlock after every
                          friend listed with a personal password has logged in and entered it!
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {sectionForm.consensusKeys.map((ck, idx) => (
                          <div
                            key={ck.userId}
                            className="flex items-center gap-2 rounded-xl border border-[#2d3e2b] bg-[#090d09] p-2.5"
                          >
                            <span className="font-mono-classified text-xs font-bold text-amber-300 w-32 truncate">
                              {ck.username}:
                            </span>
                            <input
                              type="text"
                              value={ck.passwordPlain}
                              onChange={(e) => {
                                const updated = [...sectionForm.consensusKeys];
                                updated[idx] = { ...updated[idx], passwordPlain: e.target.value };
                                setSectionForm({ ...sectionForm, consensusKeys: updated });
                              }}
                              placeholder="Personal password (e.g. KROETE-ALPHA)"
                              className="flex-1 rounded-lg border border-[#273625] bg-[#111711] px-2.5 py-1.5 font-mono-classified text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Embedded Puzzles Selector Inside Dossier Editor */}
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/10 p-4 space-y-2.5">
                    <div>
                      <span className="text-xs font-mono-classified uppercase text-emerald-400 font-bold block">
                        // EMBEDDED DOSSIER CHALLENGES (WHICH PUZZLES APPEAR INSIDE THIS DOSSIER?)
                      </span>
                      <p className="text-xs text-[#9ca38f]">
                        Check any puzzles below that you want displayed inside this dossier's
                        "Embedded Dossier Challenges" box when friends read this dossier:
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {puzzles.map((p) => {
                        const checked = sectionForm.embeddedPuzzleIds.includes(p.id);
                        return (
                          <label
                            key={p.id}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-mono-classified cursor-pointer transition ${
                              checked
                                ? 'border-emerald-400 bg-emerald-500/20 text-white font-bold'
                                : 'border-[#253323] bg-[#0b100b] text-[#9ca38f] hover:text-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSectionForm((prev) => ({
                                  ...prev,
                                  embeddedPuzzleIds: checked
                                    ? prev.embeddedPuzzleIds.filter((id) => id !== p.id)
                                    : [...prev.embeddedPuzzleIds, p.id],
                                }))
                              }
                              className="accent-emerald-500"
                            />
                            <span>{p.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Main Section Content */}
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                      Protected Section Content
                    </label>
                    <textarea
                      rows={7}
                      value={sectionForm.content}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, content: e.target.value })
                      }
                      placeholder="Write the classified briefing, destination reveal, packing list, or weekend itinerary here..."
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-4 font-mono-classified text-sm text-white leading-relaxed"
                    />
                  </div>

                  {/* Save Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#253423] pt-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-mono-classified text-[#9ca38f]">
                          Order:
                        </label>
                        <input
                          type="number"
                          value={sectionForm.displayOrder}
                          onChange={(e) =>
                            setSectionForm({
                              ...sectionForm,
                              displayOrder: Number(e.target.value),
                            })
                          }
                          className="w-16 rounded-lg border border-[#2d3e2b] bg-[#090d09] px-2.5 py-1.5 font-mono-classified text-xs text-white"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs font-mono-classified text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sectionForm.isVisible}
                          onChange={(e) =>
                            setSectionForm({ ...sectionForm, isVisible: e.target.checked })
                          }
                          className="rounded accent-amber-500"
                        />
                        <span>Visible in Directory</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowSectionForm(false)}
                        className="rounded-xl border border-[#2c3b2a] px-4 py-2.5 font-mono-classified text-xs uppercase text-[#9ca38f] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                      >
                        <Save className="w-4 h-4" />
                        <span>Save Dossier Section</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Existing Sections List */}
              <div className="space-y-3">
                {sections.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-[#273625] bg-[#101610] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#1a2519] px-2 py-0.5 text-[10px] font-mono-classified text-[#9ca38f]">
                          Order #{s.displayOrder}
                        </span>
                        {s.unlockScope === 'consensus' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            <Users className="w-3 h-3" />
                            MULTI-OPERATIVE CONSENSUS
                          </span>
                        ) : s.unlockScope === 'global' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-amber-300">
                            <Globe className="w-3 h-3" />
                            GLOBAL GROUP UNLOCK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                            <UserCheck className="w-3 h-3" />
                            INDIVIDUAL UNLOCK
                          </span>
                        )}

                        {s.assignedUserIds && s.assignedUserIds.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-3 h-3" />
                            ONLY FOR: {s.assignedUserIds.map(getUsernameById).join(', ')}
                          </span>
                        )}

                        <span className="rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-amber-200">
                          {s.passwordPlainHint}
                        </span>
                        {s.visibilityMode === 'hidden_until_unlocked' && (
                          <span className="rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            👁️‍🗨️ INVISIBLE UNTIL UNLOCKED
                          </span>
                        )}
                        {s.visibilityMode === 'hidden_until_revealed' && (
                          <span className="rounded bg-purple-500/20 border border-purple-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            👁️‍🗨️ INVISIBLE UNTIL REVEALED
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-white">{s.title}</h3>
                      <p className="text-xs text-[#9ca38f]">{s.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewSection(s)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#2f422c] bg-[#162015] px-3 py-2 text-xs font-mono-classified text-[#d5dbc8] hover:text-white cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      {s.unlockMode !== 'always_unlocked' && (
                        <button
                          type="button"
                          onClick={() => handleResetSectionGlobal(s.id)}
                          title="Reset lock state and clear all verified keys"
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Lock</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditSection(s)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(s.id, s.title)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-mono-classified text-red-300 hover:bg-red-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 3: ACCOUNTS, ROLES & PROGRESS MANAGER
          ========================================== */}
          {activeTab === 'participants' && (
            <div className="space-y-6">
              {/* Create Friend Account Card (Admin, Operative, Guest) */}
              <form
                onSubmit={handleCreateParticipant}
                className="rounded-3xl border-2 border-amber-500/40 bg-[#101710] p-6 space-y-4 shadow-xl"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                    // ADMIN ACCOUNT PROVISIONING
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">
                    Create Account for Friend (Admin, Operative, or Guest)
                  </h3>
                  <p className="text-xs text-[#9ca38f]">
                    Create an account and initial password for each of your friends. Once logged in,
                    they can change their password at any time, or you can change it below.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae] mb-1">
                      Friend Name / Username *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Max, Sophie..."
                      value={newFriendName}
                      onChange={(e) => setNewFriendName(e.target.value)}
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae] mb-1">
                      Initial Password *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Initial password..."
                      value={newFriendPass}
                      onChange={(e) => setNewFriendPass(e.target.value)}
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-amber-400 mb-1">
                      Account Role *
                    </label>
                    <select
                      value={newFriendRole}
                      onChange={(e) => setNewFriendRole(e.target.value as UserRole)}
                      className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-amber-300 font-bold"
                    >
                      <option value="operative">Operative (Friend)</option>
                      <option value="guest">Guest</option>
                      <option value="admin">Admin (Director)</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Account</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Participants Table with Role Change, Password Change & Progress Reset */}
              <div className="space-y-3">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#273625] bg-[#101610] p-5 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h4 className="font-display text-lg font-bold text-white">
                            {p.username}
                          </h4>
                          <select
                            value={p.role}
                            onChange={(e) =>
                              handleUpdateUserRole(p.id, e.target.value as UserRole)
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono-classified uppercase font-bold cursor-pointer ${
                              p.role === 'admin'
                                ? 'border-orange-500/40 bg-orange-500/20 text-orange-300'
                                : p.role === 'guest'
                                ? 'border-blue-500/40 bg-blue-500/20 text-blue-300'
                                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            <option value="operative" className="bg-[#0b100b] text-emerald-300">
                              ROLE: OPERATIVE
                            </option>
                            <option value="guest" className="bg-[#0b100b] text-blue-300">
                              ROLE: GUEST
                            </option>
                            <option value="admin" className="bg-[#0b100b] text-orange-300">
                              ROLE: ADMIN
                            </option>
                          </select>
                        </div>
                        <span className="text-[11px] font-mono-classified text-[#8e9682] block mt-1">
                          Joined: {p.createdAt} • Last Active: {p.lastActiveAt}
                        </span>
                      </div>

                      {/* Admin Change User Password & Reset Progress Controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-xl border border-[#2b3b28] bg-[#090d09] p-1">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400 ml-2" />
                          <input
                            type="text"
                            placeholder="Set new password..."
                            value={passwordEdits[p.id] || ''}
                            onChange={(e) =>
                              setPasswordEdits((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            className="w-36 bg-transparent px-2 py-1 font-mono-classified text-xs text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateUserPassword(p.id, p.username)}
                            className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-[11px] font-mono-classified font-bold text-amber-300 hover:bg-amber-500 hover:text-black transition cursor-pointer"
                          >
                            Save Password
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleResetParticipant(p.id, p.username)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Progress</span>
                        </button>

                        {p.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteParticipant(p.id, p.username)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-950/30 px-2.5 py-2 text-xs font-mono-classified text-red-300 hover:bg-red-950/60 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono-classified">
                      <div className="rounded-xl border border-[#233121] bg-[#0b100b] p-3">
                        <span className="text-[10px] uppercase text-emerald-400 block mb-1.5">
                          SOLVED PUZZLES ({p.solvedPuzzles.length})
                        </span>
                        {p.solvedPuzzles.length === 0 ? (
                          <span className="text-[#7c8572]">No puzzles solved yet.</span>
                        ) : (
                          <ul className="space-y-1 text-[#d5dbc8]">
                            {p.solvedPuzzles.map((sp) => (
                              <li key={sp.id}>
                                ✓ {sp.title}{' '}
                                <span className="text-[#7c8572]">
                                  ({sp.failed_attempts} failed tries)
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#233121] bg-[#0b100b] p-3">
                        <span className="text-[10px] uppercase text-amber-400 block mb-1.5">
                          VERIFIED DOSSIER KEYS & UNLOCKS ({p.unlockedSections.length})
                        </span>
                        {p.unlockedSections.length === 0 ? (
                          <span className="text-[#7c8572]">No manual/puzzle unlocks recorded yet.</span>
                        ) : (
                          <ul className="space-y-1 text-[#d5dbc8]">
                            {p.unlockedSections.map((us) => (
                              <li key={us.id}>
                                🔓 {us.title}{' '}
                                <span className="text-amber-300/80">({us.unlock_method})</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 4: WEBSITE SETTINGS & COUNTDOWN
          ========================================== */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl border border-[#283826] bg-[#101710] p-6 sm:p-8 space-y-8"
            >
              {/* Section A: Countdown Timer Configuration */}
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                      // DEPARTURE COUNTDOWN TIMER
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      Weekend Event Date & Countdown Settings
                    </h3>
                    <p className="text-xs text-[#9ca38f]">
                      When disabled or when no date is entered, the countdown is completely hidden
                      across the entire website.
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-[#0b100b] px-4 py-2.5 text-xs font-mono-classified font-bold text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={siteSettings.countdown_enabled === 'true'}
                      onChange={(e) =>
                        setSiteSettings({
                          ...siteSettings,
                          countdown_enabled: e.target.checked ? 'true' : 'false',
                        })
                      }
                      className="h-4 w-4 accent-amber-500"
                    />
                    <span>Enable Countdown Display</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Weekend Departure Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={siteSettings.countdown_date || ''}
                      onChange={(e) =>
                        setSiteSettings({
                          ...siteSettings,
                          countdown_date: e.target.value,
                          countdown_enabled: e.target.value ? 'true' : siteSettings.countdown_enabled,
                        })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          const future = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
                          const isoLocal = future.toISOString().slice(0, 16);
                          setSiteSettings({
                            ...siteSettings,
                            countdown_date: isoLocal,
                            countdown_enabled: 'true',
                          });
                        }}
                        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-mono-classified text-amber-300 cursor-pointer"
                      >
                        +14 Days (Test)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSiteSettings({
                            ...siteSettings,
                            countdown_date: '',
                            countdown_enabled: 'false',
                          })
                        }
                        className="rounded-lg border border-red-500/30 bg-red-950/30 px-2.5 py-1 text-[11px] font-mono-classified text-red-300 cursor-pointer"
                      >
                        Clear & Hide
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Countdown Heading
                    </label>
                    <input
                      type="text"
                      value={siteSettings.countdown_heading || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, countdown_heading: e.target.value })
                      }
                      placeholder="TIME UNTIL DEPARTURE"
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Completed Event Message
                    </label>
                    <input
                      type="text"
                      value={siteSettings.countdown_completed_message || ''}
                      onChange={(e) =>
                        setSiteSettings({
                          ...siteSettings,
                          countdown_completed_message: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Section B: General Website Texts & Visual Theme */}
              <div className="space-y-4">
                <h3 className="font-display text-xl font-bold text-white border-b border-[#253323] pb-2">
                  Website Title, Briefing Texts & Visual Theme
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Main Website Title
                    </label>
                    <input
                      type="text"
                      value={siteSettings.site_title || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, site_title: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Syndicate Codename Header
                    </label>
                    <input
                      type="text"
                      value={siteSettings.site_codename || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, site_codename: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                      Visual Theme Palette
                    </label>
                    <select
                      value={siteSettings.visual_theme || 'zipfel_syndicate'}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, visual_theme: e.target.value })
                      }
                      className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-amber-300"
                    >
                      <option value="zipfel_syndicate">
                        Zipfelkrötenfrosch (Frog Moss, Gold Chain & Cigar Ember)
                      </option>
                      <option value="classified_amber">
                        Classified Intelligence (Amber & Obsidian)
                      </option>
                      <option value="crimson_ops">Crimson Black Ops (Red Alert)</option>
                      <option value="cyber_swamp">Cyber Swamp Tactical (Emerald Matrix)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                    Homepage Introductory Message (Typewriter Animation)
                  </label>
                  <textarea
                    rows={3}
                    value={siteSettings.intro_message || ''}
                    onChange={(e) =>
                      setSiteSettings({ ...siteSettings, intro_message: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3.5 font-mono-classified text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Mission Status Indicator Label
                    </label>
                    <input
                      type="text"
                      value={siteSettings.mission_status_label || ''}
                      onChange={(e) =>
                        setSiteSettings({
                          ...siteSettings,
                          mission_status_label: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2.5 rounded-xl border border-[#2c3c2a] bg-[#0b100b] p-3 text-xs font-mono-classified text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteSettings.show_demo_credentials === 'true'}
                        onChange={(e) =>
                          setSiteSettings({
                            ...siteSettings,
                            show_demo_credentials: e.target.checked ? 'true' : 'false',
                          })
                        }
                        className="h-4 w-4 accent-amber-500"
                      />
                      <span>
                        Show Quick-Testing Helper on Login Screen (Uncheck before sending to
                        friends!)
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-8 py-3.5 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 transition cursor-pointer shadow-[0_0_25px_rgba(234,179,8,0.3)]"
                >
                  <Save className="w-4 h-4" />
                  <span>Save All Settings</span>
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* Section Preview Modal */}
      {previewSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/50 bg-[#101710] p-6 sm:p-8 text-[#ecead8] space-y-4">
            <div className="flex items-center justify-between border-b border-[#253323] pb-3">
              <div>
                <span className="text-[10px] font-mono-classified uppercase text-amber-400">
                  // DOSSIER CONTENT PREVIEW
                </span>
                <h3 className="font-display text-xl font-bold text-white">
                  {previewSection.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewSection(null)}
                className="rounded-lg border border-[#2a3828] p-1.5 text-[#9ca38f] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewSection.imageUrl && (
              <img
                src={previewSection.imageUrl}
                alt={previewSection.title}
                className="max-h-64 w-full object-cover rounded-xl border border-[#283826]"
              />
            )}
            <div className="whitespace-pre-line text-sm text-[#d5dbc8] leading-relaxed">
              {previewSection.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
