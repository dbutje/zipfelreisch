import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Copy,
  Sparkles,
  X,
} from 'lucide-react';
import { apiFetch, uploadFile } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_TEXTS_NL,
  TEXT_CATEGORIES,
  TEMPLATE_VARIABLES_META,
  interpolateVariables,
  getPuzzleTypeLabel,
} from '../i18n/siteTexts';
import { RichTextRenderer } from '../components/RichTextRenderer';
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
  const { user, templateVars, refreshDashboard, togglePreviewMode } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'puzzles' | 'sections' | 'settings' | 'participants'>(
    'puzzles'
  );
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedVarToken, setCopiedVarToken] = useState<string | null>(null);
  const introTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const applyIntroFormatting = (before: string, after = '', placeholder = '') => {
    const el = introTextareaRef.current;
    const current = siteSettings.intro_message || '';
    if (!el) {
      setSiteSettings({ ...siteSettings, intro_message: `${current}${before}${placeholder}${after}` });
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;
    const nextVal = current.slice(0, start) + before + selected + after + current.slice(end);
    setSiteSettings({ ...siteSettings, intro_message: nextVal });
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  // CMS Data state
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [uiTexts, setUiTexts] = useState<Record<string, string>>({});
  const [textSearch, setTextSearch] = useState('');
  const [activeTextCategory, setActiveTextCategory] = useState<string>('general');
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
    teaserImageUrl: '',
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
    missionStatusOnUnlock: '',
    embeddedPuzzleIds: [] as number[],
    content: '',
    additionalClues: [] as AdditionalClue[],
    imageUrl: '',
    images: [] as string[],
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
      try {
        const parsedTexts = JSON.parse(data.settings.ui_texts_json || '{}');
        setUiTexts(
          parsedTexts && typeof parsedTexts === 'object' && !Array.isArray(parsedTexts)
            ? parsedTexts
            : {}
        );
      } catch {
        setUiTexts({});
      }
      setPuzzles(data.puzzles);
      setSections(data.sections);
      setParticipants(data.participants);
    } catch (err: any) {
      showNotice(err.message || 'Laden van beheergegevens mislukt.');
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
      teaserImageUrl: '',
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
      missionStatusOnUnlock: '',
      embeddedPuzzleIds: [],
      content: '',
      additionalClues: [],
      imageUrl: '',
      images: [],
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
      teaserImageUrl: s.teaserImageUrl || '',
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
      missionStatusOnUnlock: s.missionStatusOnUnlock || '',
      embeddedPuzzleIds: s.embeddedPuzzleIds || [],
      content: s.content,
      additionalClues: s.additionalClues || [],
      imageUrl: s.imageUrl || '',
      images: s.images || [],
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
      // Strip empty overrides so defaults stay clean
      const cleanedTexts: Record<string, string> = {};
      for (const [k, v] of Object.entries(uiTexts)) {
        if (typeof v === 'string' && v.trim().length > 0) {
          cleanedTexts[k] = v;
        }
      }

      const trimmedGroupName = (siteSettings.group_name || '').trim();
      const trimmedAgencyName = (siteSettings.agency_name || '').trim();
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...siteSettings,
          group_name: trimmedGroupName || 'Syndicate Zipfelkrötenfrosch',
          agency_name: trimmedAgencyName || 'Directoraat der Inlichtingendienst',
          site_codename:
            (siteSettings.site_codename || '').trim() ||
            (trimmedGroupName || 'Syndicate Zipfelkrötenfrosch').toUpperCase(),
          ui_texts_json: JSON.stringify(cleanedTexts),
          new_admin_password: newAdminPassword.trim() || undefined,
        }),
      });
      setNewAdminPassword('');
      showNotice('Website-instellingen, groepsnaam & alle teksten opgeslagen!');
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message || 'Opslaan van instellingen mislukt.');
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
      | 'sectionTeaserImage'
      | 'sectionTeaserInlineImage'
      | 'sectionImage'
      | 'sectionGalleryImage'
      | 'sectionContentInlineImage'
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
      } else if (target === 'sectionTeaserImage') {
        setSectionForm((prev) => ({ ...prev, teaserImageUrl: uploaded.url }));
      } else if (target === 'sectionTeaserInlineImage') {
        setSectionForm((prev) => ({
          ...prev,
          description: `${prev.description ? prev.description.trimEnd() + '\n\n' : ''}![${uploaded.name}](${uploaded.url})`,
        }));
      } else if (target === 'sectionImage') {
        setSectionForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      } else if (target === 'sectionGalleryImage') {
        setSectionForm((prev) => ({
          ...prev,
          images: [...(prev.images || []), uploaded.url],
        }));
      } else if (target === 'sectionContentInlineImage') {
        setSectionForm((prev) => ({
          ...prev,
          content: `${prev.content ? prev.content.trimEnd() + '\n\n' : ''}![${uploaded.name}](${uploaded.url})`,
        }));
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
    if (
      !window.confirm(
        `Alle opgeloste puzzels, ontgrendelde dossiers én logboekregels van "${name}" resetten?`
      )
    )
      return;
    try {
      await apiFetch(`/api/admin/participants/${id}/reset`, { method: 'POST' });
      showNotice(`Voortgang en logboek van ${name} gereset.`);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleClearActivityLogs = async () => {
    if (
      !window.confirm(
        'Het volledige chronologische logboek wissen? (Opgeloste puzzels en dossiers blijven behouden, alleen de logboekmeldingen worden verwijderd.)'
      )
    )
      return;
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/activity-logs/clear', {
        method: 'POST',
      });
      showNotice(res.message);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
    } catch (err: any) {
      showNotice(err.message);
    }
  };

  const handleDeleteParticipant = async (id: number, name: string) => {
    if (!window.confirm(`Account "${name}" en bijbehorende logboekregels verwijderen?`)) return;
    try {
      await apiFetch(`/api/admin/participants/${id}`, { method: 'DELETE' });
      showNotice(`Account ${name} verwijderd.`);
      await Promise.all([loadAdminOverview(), refreshDashboard()]);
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
            <span>BEHEERCENTRUM // NO-CODE CMS</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            Puzzels, Dossiers, Accounts & Tekstbeheer
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca38f] max-w-2xl">
            Beheer vriendenaccounts (Admin, Agent, Gast), maak persoonlijke puzzels en
            consensus-dossiers aan, pas de groepsnaam en vrijwel alle websiteteksten aan en stel de
            aftelklok in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleEnterPreviewMode}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 font-mono-classified text-xs font-bold uppercase text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Bekijk Website als Bezoeker</span>
          </button>
        </div>
      </div>

      {/* CMS Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[#263524] bg-[#0c110c] p-2">
        {[
          { id: 'puzzles', label: `1. Puzzels (${puzzles.length})`, icon: Terminal },
          { id: 'sections', label: `2. Dossiers (${sections.length})`, icon: FolderLock },
          { id: 'participants', label: `3. Accounts (${participants.length})`, icon: Users },
          { id: 'settings', label: '4. Instellingen & Teksten', icon: Clock },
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
          // BEHEERGEGEVENS LADEN...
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
                    Puzzels & Persoonlijke Uitdagingen
                  </h2>
                  <p className="text-xs text-[#9ca38f]">
                    Maak algemene puzzels voor iedereen OF persoonlijke puzzels die alleen voor
                    specifieke vrienden zichtbaar zijn (bijv. om een persoonlijke sleutel te geven).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreatePuzzle}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(234,179,8,0.25)]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nieuwe Puzzel Maken</span>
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
                        // PUZZEL EDITOR
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">
                        {editingPuzzleId ? 'Puzzel Bewerken' : 'Nieuwe Puzzel Aanmaken'}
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
                        1. Naam van de Puzzel *
                      </label>
                      <input
                        type="text"
                        required
                        value={puzzleForm.title}
                        onChange={(e) => setPuzzleForm({ ...puzzleForm, title: e.target.value })}
                        placeholder="bijv. Persoonlijke Opdracht: Lukas"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Type Puzzel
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
                            {getPuzzleTypeLabel(pt)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Moeilijkheidsgraad Label
                      </label>
                      <input
                        type="text"
                        value={puzzleForm.difficulty}
                        onChange={(e) =>
                          setPuzzleForm({ ...puzzleForm, difficulty: e.target.value })
                        }
                        placeholder="Niveau 2 // Veldagent"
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
                        <span>Gepubliceerd & Actief</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowPuzzleForm(false)}
                        className="rounded-xl border border-[#2c3b2a] px-4 py-2.5 font-mono-classified text-xs uppercase text-[#9ca38f] hover:text-white cursor-pointer"
                      >
                        Annuleren
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                      >
                        <Save className="w-4 h-4" />
                        <span>Puzzel Opslaan & Publiceren</span>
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
                          Volgorde #{p.displayOrder} • {getPuzzleTypeLabel(p.puzzleType)}
                        </span>
                        {p.assignedUserIds && p.assignedUserIds.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-3 h-3" />
                            ALLEEN VOOR: {p.assignedUserIds.map(getUsernameById).join(', ')}
                          </span>
                        ) : (
                          <span className="rounded bg-[#1a2519] px-2 py-0.5 text-[10px] font-mono-classified text-[#9ca38f]">
                            Zichtbaar voor Iedereen
                          </span>
                        )}
                        {p.isHiddenInitially && (
                          <span className="rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            👁️‍🗨️ VERBORGEN TOT ONTHULD
                          </span>
                        )}
                        {p.firstSolvedByName && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono-classified text-amber-300">
                            <Trophy className="w-3 h-3 text-amber-400" />
                            Eerste Oplosser: {p.firstSolvedByName}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-white">{p.title}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono-classified text-[#9ca38f]">
                        <span>
                          Goede Antwoorden:{' '}
                          <strong className="text-amber-300">
                            {p.acceptedAnswers.join(' | ')}
                          </strong>
                        </span>
                        {p.successMessage && (
                          <span className="text-emerald-300/90">
                            • Beloning: "{p.successMessage}"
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
                        <span>Bewerken</span>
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
                    Beveiligde Dossiers & Gezamenlijke Consensus-Kluizen
                  </h2>
                  <p className="text-xs text-[#9ca38f]">
                    Stel Individuele Dossiers, Gedeelde Groepskluizen, Persoonlijke Dossiers of
                    Consensus-kluizen in (waarbij elke vriend zijn eigen wachtwoord moet invullen).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateSection}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 transition cursor-pointer shrink-0 shadow-[0_0_20px_rgba(234,179,8,0.25)]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nieuw Dossier Maken</span>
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
                        // DOSSIER EDITOR
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">
                        {editingSectionId ? 'Dossier Bewerken' : 'Nieuw Dossier Aanmaken'}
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
                        Dossiertitel *
                      </label>
                      <input
                        type="text"
                        required
                        value={sectionForm.title}
                        onChange={(e) =>
                          setSectionForm({ ...sectionForm, title: e.target.value })
                        }
                        placeholder="bijv. Dossier 05: De Grote Consensus-Kluis"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Classificatie Ondertitel
                      </label>
                      <input
                        type="text"
                        value={sectionForm.subtitle}
                        onChange={(e) =>
                          setSectionForm({ ...sectionForm, subtitle: e.target.value })
                        }
                        placeholder="TOEGANGSNIVEAU 5 // CONSENSUS-SLOT"
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                      />
                    </div>
                  </div>

                  {/* Teaser Description & Teaser Pictures (Shown While Dossier is Locked) */}
                  <div className="rounded-2xl border border-[#283826] bg-[#0c120c] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-mono-classified uppercase text-amber-400 font-bold">
                          // TEASER DESCRIPTION & TEASER PICTURES (SHOWN WHILE LOCKED)
                        </label>
                        <p className="text-[11px] text-[#9ca38f]">
                          You can set a dedicated Teaser Banner Picture below, OR click "Upload &
                          Insert Picture into Teaser Text" to embed pictures directly inside the
                          teaser description using <code className="text-amber-300">![Caption](url)</code>.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-mono-classified text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingField === 'sectionTeaserInlineImage'
                            ? 'Uploading...'
                            : '📷 Upload & Insert Picture into Teaser Text'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'sectionTeaserInlineImage')}
                        />
                      </label>
                    </div>

                    <textarea
                      rows={3}
                      value={sectionForm.description}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, description: e.target.value })
                      }
                      placeholder="Short summary or visual clue shown while locked... (Supports ![Caption](/uploads/your-image.png) inline)"
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3.5 font-mono-classified text-sm text-white leading-relaxed"
                    />

                    <div>
                      <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae] mb-1">
                        Optional Teaser Banner Picture (Displayed on Locked Dossier Screen)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={sectionForm.teaserImageUrl}
                          onChange={(e) =>
                            setSectionForm({ ...sectionForm, teaserImageUrl: e.target.value })
                          }
                          placeholder="Paste image URL (e.g. /assets/frog-seal.jpg) or click Upload →"
                          className="flex-1 rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3 py-2 font-mono-classified text-xs text-white"
                        />
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 font-mono-classified text-xs text-amber-300 hover:bg-amber-500/20 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === 'sectionTeaserImage'
                              ? 'Uploading...'
                              : 'Upload Teaser Picture'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, 'sectionTeaserImage')}
                          />
                        </label>
                        {sectionForm.teaserImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setSectionForm({ ...sectionForm, teaserImageUrl: '' })
                            }
                            className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 font-mono-classified text-xs text-red-300 hover:bg-red-950/50 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      {sectionForm.teaserImageUrl && (
                        <div className="mt-2.5 inline-block overflow-hidden rounded-xl border border-amber-500/40 bg-black/60 p-1.5">
                          <img
                            src={sectionForm.teaserImageUrl}
                            alt="Teaser preview"
                            className="max-h-36 rounded-lg object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Optional Mission Status Indicator Label Update on Unlock */}
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/10 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-xs font-mono-classified uppercase text-emerald-400 font-bold">
                        // OPTIONAL: UPDATE MISSION STATUS INDICATOR LABEL ON UNLOCK
                      </label>
                      {sectionForm.missionStatusOnUnlock && (
                        <button
                          type="button"
                          onClick={() =>
                            setSectionForm({ ...sectionForm, missionStatusOnUnlock: '' })
                          }
                          className="text-[11px] font-mono-classified text-amber-300 hover:underline cursor-pointer"
                        >
                          Clear Status Override
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#9ca38f]">
                      If filled in, unlocking this dossier (via direct password, puzzle solve, or
                      consensus completion) will automatically update the homepage Mission Status
                      Indicator Label (currently:{' '}
                      <strong className="text-emerald-300">
                        {siteSettings.mission_status_label || 'ACTIVE INVESTIGATION // PHASE I'}
                      </strong>
                      ). Leave blank to keep the current Mission Status Label unchanged.
                    </p>
                    <input
                      type="text"
                      value={sectionForm.missionStatusOnUnlock}
                      onChange={(e) =>
                        setSectionForm({
                          ...sectionForm,
                          missionStatusOnUnlock: e.target.value,
                        })
                      }
                      placeholder="e.g. PHASE II // SAFEHOUSE COORDINATES DECLASSIFIED (Leave empty for no change)"
                      className="w-full rounded-xl border border-emerald-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-emerald-200"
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

                  {/* Main Protected Section Content & Inline Picture Insertion */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-mono-classified uppercase text-amber-400 font-bold">
                          Protected Section Content (Shown Only After Unlocking)
                        </label>
                        <p className="text-[11px] text-[#9ca38f]">
                          Supports paragraphs, headings (<code className="text-amber-300">## Heading</code>), bold (<code className="text-amber-300">**bold**</code>), and inline pictures anywhere in the text (<code className="text-amber-300">![Caption](/uploads/...)</code>).
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-mono-classified text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingField === 'sectionContentInlineImage'
                            ? 'Uploading...'
                            : '📷 Upload & Insert Picture into Content Text'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'sectionContentInlineImage')}
                        />
                      </label>
                    </div>
                    <textarea
                      rows={8}
                      value={sectionForm.content}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, content: e.target.value })
                      }
                      placeholder="Write the classified briefing, destination reveal, packing list, or weekend itinerary here... Click 'Upload & Insert Picture into Content Text' above to embed images anywhere!"
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-4 font-mono-classified text-sm text-white leading-relaxed"
                    />
                  </div>

                  {/* Protected Dossier Pictures, Gallery, Video & Downloadable Attachments */}
                  <div className="rounded-2xl border border-[#263624] bg-[#0c120c] p-5 space-y-5">
                    <div>
                      <span className="block text-xs font-mono-classified uppercase text-amber-400 font-bold">
                        // PROTECTED DOSSIER PICTURES, GALLERY, VIDEO & FILES (SHOWN AFTER UNLOCK)
                      </span>
                      <p className="text-xs text-[#9ca38f] mt-0.5">
                        Configure the main header banner picture (like the pre-made test dossiers),
                        upload additional gallery pictures, or attach video and downloadable files.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* 1. Main Protected Header Picture (imageUrl) */}
                      <div className="space-y-2">
                        <label className="block text-[11px] font-mono-classified uppercase text-amber-300 font-bold">
                          Protected Header Picture (Top of Unlocked Dossier)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={sectionForm.imageUrl}
                            onChange={(e) =>
                              setSectionForm({ ...sectionForm, imageUrl: e.target.value })
                            }
                            placeholder="e.g. /assets/frog-seal.jpg or upload →"
                            className="flex-1 rounded-xl border border-[#2c3c2a] bg-[#090d09] px-3 py-2 font-mono-classified text-xs text-white"
                          />
                          <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono-classified text-xs text-amber-300 hover:bg-amber-500/20 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingField === 'sectionImage' ? 'Uploading...' : 'Upload'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'sectionImage')}
                            />
                          </label>
                          {sectionForm.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setSectionForm({ ...sectionForm, imageUrl: '' })}
                              className="rounded-xl border border-red-500/30 bg-red-950/30 px-2.5 py-2 font-mono-classified text-xs text-red-300 hover:bg-red-950/50 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        {sectionForm.imageUrl && (
                          <div className="inline-block overflow-hidden rounded-xl border border-emerald-500/40 bg-black/60 p-1.5">
                            <img
                              src={sectionForm.imageUrl}
                              alt="Protected header preview"
                              className="max-h-36 rounded-lg object-contain"
                            />
                          </div>
                        )}
                      </div>

                      {/* 2. Protected Video URL or Upload */}
                      <div className="space-y-2">
                        <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae]">
                          Optional Video URL or Upload
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={sectionForm.videoUrl}
                            onChange={(e) =>
                              setSectionForm({ ...sectionForm, videoUrl: e.target.value })
                            }
                            placeholder="MP4 or YouTube URL"
                            className="flex-1 rounded-xl border border-[#2c3c2a] bg-[#090d09] px-3 py-2 font-mono-classified text-xs text-white"
                          />
                          <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono-classified text-xs text-amber-300 hover:bg-amber-500/20 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingField === 'sectionVideo' ? 'Uploading...' : 'Upload'}
                            </span>
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'sectionVideo')}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 3. Additional Protected Pictures Gallery */}
                    <div className="space-y-2 border-t border-[#223020] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="block text-[11px] font-mono-classified uppercase text-amber-300 font-bold">
                            Additional Protected Pictures Gallery ({sectionForm.images.length})
                          </label>
                          <p className="text-[11px] text-[#9ca38f]">
                            Upload extra pictures to display in a side-by-side photographic evidence
                            gallery inside the unlocked dossier:
                          </p>
                        </div>
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono-classified text-xs text-amber-300 hover:bg-amber-500/20 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === 'sectionGalleryImage'
                              ? 'Uploading...'
                              : '+ Add Picture to Gallery'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, 'sectionGalleryImage')}
                          />
                        </label>
                      </div>

                      {sectionForm.images.length > 0 && (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {sectionForm.images.map((imgUrl, idx) => (
                            <div
                              key={idx}
                              className="relative overflow-hidden rounded-xl border border-[#2d3e2b] bg-black/60 p-1.5"
                            >
                              <img
                                src={imgUrl}
                                alt={`Gallery #${idx + 1}`}
                                className="h-24 w-32 rounded-lg object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setSectionForm((prev) => ({
                                    ...prev,
                                    images: prev.images.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="absolute top-2 right-2 rounded-full bg-red-600/90 p-1 text-white hover:bg-red-500 cursor-pointer"
                                title="Remove gallery image"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 4. Downloadable File Attachments */}
                    <div className="space-y-2 border-t border-[#223020] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae]">
                          Downloadable Dossier Attachments ({sectionForm.attachments.length})
                        </label>
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono-classified text-xs text-amber-300 hover:bg-amber-500/20 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === 'sectionAttachment'
                              ? 'Uploading...'
                              : '+ Attach Downloadable File'}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, 'sectionAttachment')}
                          />
                        </label>
                      </div>
                      {sectionForm.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {sectionForm.attachments.map((att, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-2 rounded-lg border border-[#2c3c2a] bg-[#090d09] px-3 py-1.5 font-mono-classified text-xs text-white"
                            >
                              <span>{att.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSectionForm((prev) => ({
                                    ...prev,
                                    attachments: prev.attachments.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="text-red-400 hover:text-red-300 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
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
                        <span>Zichtbaar in Overzicht</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowSectionForm(false)}
                        className="rounded-xl border border-[#2c3b2a] px-4 py-2.5 font-mono-classified text-xs uppercase text-[#9ca38f] hover:text-white cursor-pointer"
                      >
                        Annuleren
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                      >
                        <Save className="w-4 h-4" />
                        <span>Dossier Opslaan</span>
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
                          Volgorde #{s.displayOrder}
                        </span>
                        {s.unlockScope === 'consensus' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            <Users className="w-3 h-3" />
                            CONSENSUS-KLUIS
                          </span>
                        ) : s.unlockScope === 'global' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-amber-300">
                            <Globe className="w-3 h-3" />
                            GROEPSKLUIS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                            <UserCheck className="w-3 h-3" />
                            INDIVIDUEEL
                          </span>
                        )}

                        {s.assignedUserIds && s.assignedUserIds.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-purple-500/20 border border-purple-400/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            <Target className="w-3 h-3" />
                            ALLEEN VOOR: {s.assignedUserIds.map(getUsernameById).join(', ')}
                          </span>
                        )}

                        <span className="rounded bg-[#182217] px-2 py-0.5 text-[10px] font-mono-classified text-amber-200">
                          {s.passwordPlainHint}
                        </span>
                        {s.visibilityMode === 'hidden_until_unlocked' && (
                          <span className="rounded bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-orange-300">
                            👁️‍🗨️ ONZICHTBAAR TOT ONTGRENDELD
                          </span>
                        )}
                        {s.visibilityMode === 'hidden_until_revealed' && (
                          <span className="rounded bg-purple-500/20 border border-purple-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-purple-300">
                            👁️‍🗨️ ONZICHTBAAR TOT ONTHULD
                          </span>
                        )}
                        {s.missionStatusOnUnlock && (
                          <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono-classified font-bold text-emerald-300">
                            📡 ZET MISSIESTATUS: {s.missionStatusOnUnlock}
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
                        <span>Voorbeeld</span>
                      </button>
                      {s.unlockMode !== 'always_unlocked' && (
                        <button
                          type="button"
                          onClick={() => handleResetSectionGlobal(s.id)}
                          title="Reset slotstatus en wis geverifieerde sleutels"
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Slot</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditSection(s)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Bewerken</span>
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
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                      // ACCOUNTBEHEER
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      Account Aanmaken voor Vriend (Admin, Agent of Gast)
                    </h3>
                    <p className="text-xs text-[#9ca38f]">
                      Maak een account en startwachtwoord aan voor elk groepslid. Na het inloggen
                      kunnen zij zelf hun wachtwoord wijzigen, of jij kunt het hieronder aanpassen.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearActivityLogs}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-950/30 px-3.5 py-2 font-mono-classified text-xs text-red-300 hover:bg-red-950/60 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Chronologisch Logboek Wissen</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae] mb-1">
                      Naam / Gebruikersnaam *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="bijv. Max, Sophie..."
                      value={newFriendName}
                      onChange={(e) => setNewFriendName(e.target.value)}
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-[#b9c0ae] mb-1">
                      Startwachtwoord *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Wachtwoord..."
                      value={newFriendPass}
                      onChange={(e) => setNewFriendPass(e.target.value)}
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono-classified uppercase text-amber-400 mb-1">
                      Rol *
                    </label>
                    <select
                      value={newFriendRole}
                      onChange={(e) => setNewFriendRole(e.target.value as UserRole)}
                      className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-amber-300 font-bold"
                    >
                      <option value="operative">Agent (Deelnemer)</option>
                      <option value="guest">Gast</option>
                      <option value="admin">Admin (Beheerder)</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 font-mono-classified text-xs font-bold uppercase text-black hover:from-amber-400 hover:to-orange-400 cursor-pointer shadow-lg"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Account Aanmaken</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Participants Table */}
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
                              ROL: AGENT
                            </option>
                            <option value="guest" className="bg-[#0b100b] text-blue-300">
                              ROL: GAST
                            </option>
                            <option value="admin" className="bg-[#0b100b] text-orange-300">
                              ROL: ADMIN
                            </option>
                          </select>
                        </div>
                        <span className="text-[11px] font-mono-classified text-[#8e9682] block mt-1">
                          Aangemaakt: {p.createdAt} • Laatst actief: {p.lastActiveAt}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-xl border border-[#2b3b28] bg-[#090d09] p-1">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400 ml-2" />
                          <input
                            type="text"
                            placeholder="Nieuw wachtwoord..."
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
                            Opslaan
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleResetParticipant(p.id, p.username)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Voortgang</span>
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
                          OPGELOSTE PUZZELS ({p.solvedPuzzles.length})
                        </span>
                        {p.solvedPuzzles.length === 0 ? (
                          <span className="text-[#7c8572]">Nog geen puzzels opgelost.</span>
                        ) : (
                          <ul className="space-y-1 text-[#d5dbc8]">
                            {p.solvedPuzzles.map((sp) => (
                              <li key={sp.id}>
                                ✓ {sp.title}{' '}
                                <span className="text-[#7c8572]">
                                  ({sp.failed_attempts} foute pogingen)
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#233121] bg-[#0b100b] p-3">
                        <span className="text-[10px] uppercase text-amber-400 block mb-1.5">
                          ONTGRENDELDE DOSSIERS ({p.unlockedSections.length})
                        </span>
                        {p.unlockedSections.length === 0 ? (
                          <span className="text-[#7c8572]">Nog geen dossiers ontgrendeld.</span>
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
              TAB 4: WEBSITE INSTELLINGEN, GROEPSNAAM & TEKSTEN
          ========================================== */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl border border-[#283826] bg-[#101710] p-6 sm:p-8 space-y-8"
            >
              {/* Section A: Groepsnaam, Websitetitel, Teksten & Thema */}
              <div className="space-y-4">
                <div className="border-b border-[#253323] pb-3">
                  <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                    // ALGEMENE IDENTITEIT, INLICHTINGENDIENST & CRIMINELE ORGANISATIE
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">
                    Organisatienamen, Websitetitel, Introductietekst & Kleurenthema
                  </h3>
                </div>

                {/* Highlighted Agency Name & Criminal Organization Name Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border-2 border-emerald-500/45 bg-emerald-500/10 p-5 space-y-2.5">
                    <label className="block text-xs font-mono-classified uppercase text-emerald-300 font-bold">
                      🕵️ Naam van de Inlichtingendienst ({'{{AgencyName}}'}) *
                    </label>
                    <p className="text-xs text-[#b9c0ae]">
                      De naam van de geheime dienst (Intelligence Agency) die de agenten heeft
                      ingeschakeld. Gebruik overal in teksten als{' '}
                      <code className="text-emerald-300">{'{{AgencyName}}'}</code>.
                    </p>
                    <input
                      type="text"
                      value={siteSettings.agency_name ?? ''}
                      onChange={(e) =>
                        setSiteSettings({
                          ...siteSettings,
                          agency_name: e.target.value,
                        })
                      }
                      placeholder="bijv. Directoraat der Inlichtingendienst of AIVD-X"
                      className="w-full rounded-xl border border-emerald-400/60 bg-[#090d09] px-4 py-3 font-mono-classified text-sm font-bold text-emerald-200"
                    />
                  </div>

                  <div className="rounded-2xl border-2 border-amber-500/45 bg-amber-500/10 p-5 space-y-2.5">
                    <label className="block text-xs font-mono-classified uppercase text-amber-300 font-bold">
                      🐸 Naam van de Criminele Organisatie ({'{{groupName}}'}) *
                    </label>
                    <p className="text-xs text-[#b9c0ae]">
                      De naam van de criminele organisatie die jullie proberen te pakken in de
                      campagne. Gebruik overal in teksten als{' '}
                      <code className="text-amber-300">{'{{groupName}}'}</code>.
                    </p>
                    <input
                      type="text"
                      value={siteSettings.group_name ?? siteSettings.site_codename ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteSettings({
                          ...siteSettings,
                          group_name: val,
                          site_codename: val.toUpperCase(),
                        });
                      }}
                      placeholder="bijv. Syndicate Zipfelkrötenfrosch"
                      className="w-full rounded-xl border border-amber-400/60 bg-[#090d09] px-4 py-3 font-mono-classified text-sm font-bold text-amber-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Hoofdtitel van de Website
                    </label>
                    <input
                      type="text"
                      value={siteSettings.site_title || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, site_title: e.target.value })
                      }
                      placeholder="bijv. OPERATIE: ONBEKEND"
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-amber-400 mb-1.5">
                      Kleurenthema
                    </label>
                    <select
                      value={siteSettings.visual_theme || 'zipfel_syndicate'}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, visual_theme: e.target.value })
                      }
                      className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-amber-300"
                    >
                      <option value="zipfel_syndicate">
                        Klassiek Goud & Mosgroen (Standaard)
                      </option>
                      <option value="classified_amber">Geheime Dienst (Amber & Obsidiaan)</option>
                      <option value="crimson_ops">Rood Alarm (Crimson Black Ops)</option>
                      <option value="cyber_swamp">Tactisch Smaragdgroen (Matrix)</option>
                    </select>
                  </div>
                </div>

                {/* Briefing Introductiebericht + Kopteksten + Opmaak-werkbalk & Live Voorbeeld */}
                <div className="rounded-2xl border border-[#283826] bg-[#0c120c] p-5 space-y-4">
                  <div>
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400 font-bold block">
                      // BRIEFING INTRODUCTIEBERICHT & OPMAAK-EDITOR
                    </span>
                    <p className="text-xs text-[#9ca38f] mt-0.5">
                      Pas zowel de koptekst boven het introductiebericht als de inhoud zelf aan.
                      Ondersteunt alinea&apos;s, witregels, koppen, vetgedrukt, cursief,
                      onderstreept, lijsten, citaten en variabelen zoals{' '}
                      <code className="text-amber-300">{'{{agentName}}'}</code> en{' '}
                      <code className="text-emerald-300">{'{{AgencyName}}'}</code>.
                    </p>
                  </div>

                  {/* Direct editable directive headers */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-amber-300 mb-1.5">
                        Koptekst boven Introductiebericht (Briefing / Startpagina)
                      </label>
                      <input
                        type="text"
                        value={uiTexts['home.directivePrefix'] ?? ''}
                        onChange={(e) =>
                          setUiTexts((prev) => ({
                            ...prev,
                            'home.directivePrefix': e.target.value,
                          }))
                        }
                        placeholder={DEFAULT_TEXTS_NL['home.directivePrefix']}
                        className="w-full rounded-xl border border-amber-500/40 bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white placeholder-[#5c6858]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                        Koptekst boven Introductiebericht (Inlogpagina)
                      </label>
                      <input
                        type="text"
                        value={uiTexts['login.directiveHeader'] ?? ''}
                        onChange={(e) =>
                          setUiTexts((prev) => ({
                            ...prev,
                            'login.directiveHeader': e.target.value,
                          }))
                        }
                        placeholder={DEFAULT_TEXTS_NL['login.directiveHeader']}
                        className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-xs text-white placeholder-[#5c6858]"
                      />
                    </div>
                  </div>

                  {/* Formatting Toolbar */}
                  <div className="space-y-2">
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae]">
                      Introductiebericht (Start- & Inlogpagina)
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#263624] bg-[#090d09] p-2">
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('**', '**', 'vetgedrukte tekst')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-xs font-bold text-white hover:border-amber-400 cursor-pointer"
                        title="Vetgedrukt (**tekst**)"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('*', '*', 'cursieve tekst')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-xs italic text-amber-200 hover:border-amber-400 cursor-pointer"
                        title="Cursief (*tekst*)"
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('__', '__', 'onderstreept')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-xs underline text-white hover:border-amber-400 cursor-pointer"
                        title="Onderstreept (__tekst__)"
                      >
                        U
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('\n## ', '\n', 'Koptekst')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                        title="Koptekst (## Kop)"
                      >
                        Kop
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('\n- ', '', 'Punt in lijst')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-[11px] text-[#d5dbc8] hover:border-amber-400 cursor-pointer"
                        title="Opsommingslijst (- item)"
                      >
                        • Lijst
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('\n> ', '', 'Belangrijke opmerking')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-[11px] text-[#d5dbc8] hover:border-amber-400 cursor-pointer"
                        title="Citaat (> tekst)"
                      >
                        ❝ Citaat
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('`', '`', 'CODE')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                        title="Gemarkeerde code (`tekst`)"
                      >
                        {'</>'}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyIntroFormatting('\n\n---\n\n', '')}
                        className="rounded-lg border border-[#2d3e2b] bg-[#131b13] px-2.5 py-1 font-mono-classified text-[11px] text-[#9ca38f] hover:border-amber-400 cursor-pointer"
                        title="Scheidingslijn (---)"
                      >
                        ― Lijn
                      </button>
                      <span className="mx-1 h-4 w-px bg-[#263624]" />
                      {['{{greeting}}', '{{agentName}}', '{{AgencyName}}', '{{groupName}}'].map(
                        (tok) => (
                          <button
                            key={tok}
                            type="button"
                            onClick={() => applyIntroFormatting(tok, '')}
                            className="rounded-lg border border-purple-500/40 bg-purple-500/15 px-2 py-1 font-mono-classified text-[10px] font-bold text-purple-200 hover:bg-purple-500/30 cursor-pointer"
                          >
                            +{tok}
                          </button>
                        )
                      )}
                    </div>

                    <textarea
                      ref={introTextareaRef}
                      rows={6}
                      value={siteSettings.intro_message || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, intro_message: e.target.value })
                      }
                      placeholder="Typ hier het introductiebericht... Gebruik Enter voor nieuwe regels of de knoppen hierboven voor opmaak."
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3.5 font-mono-classified text-sm text-white leading-relaxed"
                    />
                  </div>

                  {/* Live Formatted Preview of the Briefing Box */}
                  {(() => {
                    const previewVars: Record<string, string | number> = {
                      ...templateVars,
                      ...(siteSettings.agency_name?.trim()
                        ? {
                            AgencyName: siteSettings.agency_name.trim(),
                            agencyName: siteSettings.agency_name.trim(),
                          }
                        : {}),
                      ...(siteSettings.group_name?.trim()
                        ? { groupName: siteSettings.group_name.trim() }
                        : {}),
                      ...(siteSettings.site_title?.trim()
                        ? { siteTitle: siteSettings.site_title.trim() }
                        : {}),
                    };
                    const rawDirectiveHeader =
                      (uiTexts['home.directivePrefix'] || '').trim() ||
                      DEFAULT_TEXTS_NL['home.directivePrefix'];
                    const previewDirectiveHeader = interpolateVariables(
                      rawDirectiveHeader,
                      previewVars
                    );
                    const previewIntroBody = interpolateVariables(
                      siteSettings.intro_message || '',
                      previewVars
                    );
                    return (
                      <div className="rounded-2xl border border-amber-500/30 bg-[#080c08] p-4 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono-classified uppercase tracking-widest">
                          <span className="text-amber-400/90">{previewDirectiveHeader}</span>
                          <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-300">
                            LIVE VOORBEELD
                          </span>
                        </div>
                        <div className="font-mono-classified text-sm text-[#d9dfd0]">
                          <RichTextRenderer text={previewIntroBody} />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                    Extra Ondertitel onder Introductiebericht (Optioneel)
                  </label>
                  <textarea
                    rows={2}
                    value={siteSettings.mission_briefing_subtext || ''}
                    onChange={(e) =>
                      setSiteSettings({
                        ...siteSettings,
                        mission_briefing_subtext: e.target.value,
                      })
                    }
                    placeholder="Optionele extra toelichting op de startpagina..."
                    className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] p-3 font-mono-classified text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Missiestatus Indicator Label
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
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Voettekst (Onderkant Website)
                    </label>
                    <input
                      type="text"
                      value={siteSettings.footer_text || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, footer_text: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>
                </div>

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
                    Toon Snel-Inlogknoppen voor testen op het Inlogscherm (Zet uit voordat je de
                    link met vrienden deelt!)
                  </span>
                </label>
              </div>

              {/* Section B: Aftelklok Instellingen */}
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400">
                      // AFTELKLOK VERTREK
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      Datum Weekend & Aftelklok Instellingen
                    </h3>
                    <p className="text-xs text-[#9ca38f]">
                      Wanneer uitgeschakeld of als er geen datum is ingevuld, is de aftelklok
                      volledig verborgen.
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
                    <span>Aftelklok Tonen</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Vertrekdatum & Tijd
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
                        +14 Dagen (Test)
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
                        Wissen & Verbergen
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Koptekst Aftelklok
                    </label>
                    <input
                      type="text"
                      value={siteSettings.countdown_heading || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, countdown_heading: e.target.value })
                      }
                      placeholder="TIJD TOT VERTREK"
                      className="w-full rounded-xl border border-[#2d3e2b] bg-[#090d09] px-3.5 py-2.5 font-mono-classified text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono-classified uppercase text-[#b9c0ae] mb-1.5">
                      Bericht zodra Aftelklok op 0 staat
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

              {/* Section C: Overzicht Beschikbare Tekstvariabelen & Live Voorbeeld */}
              <div className="rounded-2xl border border-purple-500/40 bg-purple-950/15 p-6 space-y-5">
                <div className="border-b border-[#253423] pb-4">
                  <span className="text-[10px] font-mono-classified uppercase tracking-widest text-purple-300 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    // DYNAMISCHE TEKSTVARIABELEN & LIVE VOORBEELD
                  </span>
                  <h3 className="font-display text-xl font-bold text-white mt-0.5">
                    Beschikbare Variabelen voor Teksten, Puzzels & Dossiers
                  </h3>
                  <p className="text-xs text-[#9ca38f] mt-1">
                    Gebruik onderstaande variabelen in instellingen, websiteteksten, puzzels of
                    dossiers. Ze worden automatisch vervangen door de persoonlijke gegevens van de
                    ingelogde agent of de actuele missiestatus. Klik op een variabele om deze te
                    kopiëren.
                  </p>
                </div>

                {(() => {
                  // Combine live context variables with any unsaved edits in the settings form
                  const livePreviewVars: Record<string, string | number> = { ...templateVars };
                  if (siteSettings.agency_name?.trim()) {
                    livePreviewVars.AgencyName = siteSettings.agency_name.trim();
                    livePreviewVars.agencyName = siteSettings.agency_name.trim();
                  }
                  if (siteSettings.group_name?.trim()) {
                    livePreviewVars.groupName = siteSettings.group_name.trim();
                  }
                  if (siteSettings.site_title?.trim()) {
                    livePreviewVars.siteTitle = siteSettings.site_title.trim();
                  }
                  if (siteSettings.mission_status_label?.trim()) {
                    livePreviewVars.missionStatus = siteSettings.mission_status_label.trim();
                  }
                  if (siteSettings.countdown_date?.trim()) {
                    const target = new Date(siteSettings.countdown_date);
                    if (!Number.isNaN(target.getTime())) {
                      const diffDays = Math.max(
                        0,
                        Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                      );
                      livePreviewVars.daysUntilDeparture = String(diffDays);
                      livePreviewVars.departureDate = target.toLocaleDateString('nl-NL', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      });
                    }
                  } else if (siteSettings.countdown_date === '') {
                    livePreviewVars.daysUntilDeparture = 'onbekend';
                    livePreviewVars.departureDate = 'Nog geheim';
                  }

                  const categories: Array<
                    'Identiteit & Groep' | 'Voortgang & Statistieken' | 'Eregalerij' | 'Datum, Tijd & Aftelklok'
                  > = [
                    'Identiteit & Groep',
                    'Voortgang & Statistieken',
                    'Eregalerij',
                    'Datum, Tijd & Aftelklok',
                  ];

                  const handleCopyVar = (token: string) => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(token).catch(() => {});
                    }
                    setCopiedVarToken(token);
                    showNotice(`Variabele ${token} gekopieerd naar klembord!`);
                    setTimeout(() => setCopiedVarToken(null), 2000);
                  };

                  return (
                    <div className="space-y-4">
                      {categories.map((catName) => {
                        const items = TEMPLATE_VARIABLES_META.filter((v) => v.category === catName);
                        return (
                          <div
                            key={catName}
                            className="rounded-xl border border-[#263624] bg-[#0b100b] p-4 space-y-3"
                          >
                            <h4 className="font-mono-classified text-xs font-bold uppercase tracking-wider text-purple-300">
                              // {catName}
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {items.map((item) => {
                                const currentOutput = livePreviewVars[item.key] ?? '';
                                const isCopied = copiedVarToken === item.token;
                                return (
                                  <div
                                    key={item.key}
                                    className="rounded-xl border border-[#233121] bg-[#080c08] p-3 flex flex-col justify-between gap-2 hover:border-purple-400/50 transition"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <code className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono-classified text-xs font-bold text-amber-300">
                                        {item.token}
                                      </code>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyVar(item.token)}
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-classified text-[10px] font-bold uppercase transition cursor-pointer ${
                                          isCopied
                                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                                            : 'border-[#2c3d29] bg-[#121a12] text-[#b9c0ae] hover:border-amber-400 hover:text-white'
                                        }`}
                                      >
                                        {isCopied ? (
                                          <>
                                            <CheckCircle2 className="w-3 h-3" />
                                            <span>Gekopieerd</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="w-3 h-3" />
                                            <span>Kopieer</span>
                                          </>
                                        )}
                                      </button>
                                    </div>

                                    <p className="text-[11px] text-[#9ca38f] leading-snug">
                                      {item.description}
                                    </p>

                                    <div className="rounded-lg border border-[#1f2c1e] bg-[#0d140d] px-2.5 py-1.5 font-mono-classified text-[11px] flex items-center justify-between gap-2">
                                      <span className="text-[#7c8572] shrink-0">Huidige waarde:</span>
                                      <span className="text-emerald-300 font-bold truncate">
                                        {String(currentOutput)}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Section D: Alle Websiteteksten Aanpassen (Volledige Teksteditor) */}
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/10 p-6 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#253423] pb-4">
                  <div>
                    <span className="text-[10px] font-mono-classified uppercase tracking-widest text-emerald-400 font-bold">
                      // VOLLEDIGE TEKSTEDITOR VOOR DE HELE WEBSITE
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      Alle Websiteteksten, Knoppen & Labels Aanpassen
                    </h3>
                    <p className="text-xs text-[#9ca38f] mt-0.5">
                      Pas hier elk gewenst stuk tekst op de website aan. Laat een veld leeg om de
                      standaard Nederlandse tekst te gebruiken. Je kunt overal de variabelen{' '}
                      <code className="text-amber-300">{'{{agentName}}'}</code> (codenaam van de
                      ingelogde agent) en <code className="text-amber-300">{'{{groupName}}'}</code>{' '}
                      (groepsnaam) gebruiken — ook in puzzels, dossiers en instellingen!
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          'Alle aangepaste websiteteksten terugzetten naar de standaard Nederlandse teksten?'
                        )
                      ) {
                        setUiTexts({});
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-950/30 px-3.5 py-2 font-mono-classified text-xs text-red-300 hover:bg-red-950/60 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Alles Herstellen naar Standaard</span>
                  </button>
                </div>

                {/* Search & Category Tabs */}
                <div className="space-y-3">
                  <input
                    type="text"
                    value={textSearch}
                    onChange={(e) => setTextSearch(e.target.value)}
                    placeholder="🔍 Zoek een tekst, knop of label op de website (bijv. 'Eregalerij', 'Wachtwoord', 'Briefing')..."
                    className="w-full rounded-xl border border-emerald-500/40 bg-[#090d09] px-4 py-2.5 font-mono-classified text-xs text-white placeholder-[#6f7866]"
                  />

                  {!textSearch.trim() && (
                    <div className="flex flex-wrap gap-2">
                      {TEXT_CATEGORIES.map((cat) => {
                        const customCount = cat.fields.filter(
                          (f) => uiTexts[f.key] && uiTexts[f.key].trim().length > 0
                        ).length;
                        const active = activeTextCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveTextCategory(cat.id)}
                            className={`rounded-xl border px-3 py-2 font-mono-classified text-xs transition cursor-pointer ${
                              active
                                ? 'border-emerald-400 bg-emerald-500/20 text-white font-bold'
                                : 'border-[#263624] bg-[#0b100b] text-[#9ca38f] hover:text-white'
                            }`}
                          >
                            {cat.title}
                            {customCount > 0 && (
                              <span className="ml-1.5 rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] text-amber-300">
                                {customCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Editable Text Fields */}
                <div className="space-y-4">
                  {TEXT_CATEGORIES.filter(
                    (cat) => textSearch.trim() !== '' || cat.id === activeTextCategory
                  ).map((cat) => {
                    const q = textSearch.trim().toLowerCase();
                    const visibleFields = cat.fields.filter((f) => {
                      if (!q) return true;
                      const defText = DEFAULT_TEXTS_NL[f.key] || '';
                      const curText = uiTexts[f.key] || '';
                      return (
                        f.label.toLowerCase().includes(q) ||
                        defText.toLowerCase().includes(q) ||
                        curText.toLowerCase().includes(q) ||
                        f.key.toLowerCase().includes(q)
                      );
                    });

                    if (visibleFields.length === 0) return null;

                    return (
                      <div
                        key={cat.id}
                        className="rounded-xl border border-[#263624] bg-[#0b100b] p-4 space-y-3"
                      >
                        <div>
                          <h4 className="font-display text-base font-bold text-amber-300">
                            {cat.title}
                          </h4>
                          <p className="text-[11px] text-[#8e9682]">{cat.description}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {visibleFields.map((field) => {
                            const defaultVal = DEFAULT_TEXTS_NL[field.key];
                            const currentVal = uiTexts[field.key] ?? '';
                            const isModified = currentVal.trim().length > 0;

                            return (
                              <div
                                key={field.key}
                                className={`rounded-xl border p-3 space-y-1.5 ${
                                  field.multiline ? 'md:col-span-2' : ''
                                } ${
                                  isModified
                                    ? 'border-amber-500/45 bg-amber-500/5'
                                    : 'border-[#233121] bg-[#080c08]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <label className="text-[11px] font-mono-classified font-bold text-[#d5dbc8]">
                                    {field.label}
                                  </label>
                                  {isModified && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setUiTexts((prev) => {
                                          const copy = { ...prev };
                                          delete copy[field.key];
                                          return copy;
                                        })
                                      }
                                      className="text-[10px] font-mono-classified text-amber-300 hover:underline cursor-pointer"
                                    >
                                      Herstel standaard
                                    </button>
                                  )}
                                </div>

                                {field.multiline ? (
                                  <textarea
                                    rows={2}
                                    value={currentVal}
                                    onChange={(e) =>
                                      setUiTexts((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value,
                                      }))
                                    }
                                    placeholder={defaultVal}
                                    className="w-full rounded-lg border border-[#2c3d29] bg-[#090d09] p-2.5 font-mono-classified text-xs text-white placeholder-[#5c6858]"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    value={currentVal}
                                    onChange={(e) =>
                                      setUiTexts((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value,
                                      }))
                                    }
                                    placeholder={defaultVal}
                                    className="w-full rounded-lg border border-[#2c3d29] bg-[#090d09] px-3 py-2 font-mono-classified text-xs text-white placeholder-[#5c6858]"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-8 py-3.5 font-mono-classified text-xs font-bold uppercase tracking-wider text-black hover:from-amber-400 hover:to-orange-400 transition cursor-pointer shadow-[0_0_25px_rgba(234,179,8,0.3)]"
                >
                  <Save className="w-4 h-4" />
                  <span>Alle Instellingen & Teksten Opslaan</span>
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* Section Preview Modal */}
      {previewSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/50 bg-[#101710] p-6 sm:p-8 text-[#ecead8] space-y-5">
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

            {/* Teaser Preview */}
            {(previewSection.teaserImageUrl || previewSection.description) && (
              <div className="rounded-2xl border border-amber-500/30 bg-[#0b100b] p-4 space-y-3">
                <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400 font-bold block">
                  // LOCKED TEASER PREVIEW
                </span>
                {previewSection.teaserImageUrl && (
                  <img
                    src={previewSection.teaserImageUrl}
                    alt={`${previewSection.title} Teaser`}
                    className="max-h-56 w-full object-contain rounded-xl border border-[#283826] bg-black/50"
                  />
                )}
                {previewSection.description && (
                  <div className="whitespace-pre-line text-xs text-[#b9c0ae] leading-relaxed">
                    {previewSection.description}
                  </div>
                )}
              </div>
            )}

            {/* Protected Content Preview */}
            <div className="space-y-4">
              <span className="text-[10px] font-mono-classified uppercase tracking-widest text-emerald-400 font-bold block">
                // UNLOCKED PROTECTED CONTENT PREVIEW
              </span>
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
              {previewSection.images && previewSection.images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {previewSection.images.map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={imgUrl}
                      alt={`Gallery #${idx + 1}`}
                      className="max-h-48 w-full object-contain rounded-xl border border-[#283826] bg-black/50"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
