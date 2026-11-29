import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  Shuffle,
  Volume2,
  Lightbulb,
  ChevronUp,
  ChevronDown,
  Music,
  Radio,
  Crosshair,
  Sliders,
  Delete,
  Eye,
  Lock,
  Wrench,
  Clock,
} from 'lucide-react';

interface InteractiveWidgetProps {
  puzzleType: string;
  widgetPayload: Record<string, any>;
  failedAttempts?: number;
  elapsedSeconds?: number;
  isSolved?: boolean;
  currentAnswer: string;
  onUpdateAnswer: (val: string) => void;
}

function formatCountdownMmSs(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Shared singleton Web Audio context + iOS/Android mobile audio unlocker
let sharedAudioCtx: AudioContext | null = null;
let mobileAudioUnlocked = false;

// Tiny 44-byte silent WAV data URI to switch iOS WebKit from 'ambient' (muted by hardware silent switch) to 'playback' media channel
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function unlockMobileAudio(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;

    // 1. iOS 17+ AudioSession API: force 'playback' so Web Audio plays even if the iPhone hardware Silent switch is ON
    const nav = navigator as any;
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      try {
        nav.audioSession.type = 'playback';
      } catch {
        // Ignore if unsupported
      }
    }

    // 2. Create or reuse a single persistent AudioContext (mobile browsers block creating new AudioContexts inside async loops)
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }

    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    // 3. On first user tap, play a 1-sample silent buffer + silent HTML5 <audio> tag to unlock iOS Safari & Android Chrome
    if (!mobileAudioUnlocked && sharedAudioCtx) {
      mobileAudioUnlocked = true;
      try {
        const buffer = sharedAudioCtx.createBuffer(1, 1, 22050);
        const source = sharedAudioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(sharedAudioCtx.destination);
        source.start(0);
      } catch {
        // Ignore buffer unlock errors
      }

      try {
        const silentAudio = new Audio(SILENT_WAV_DATA_URI);
        silentAudio.volume = 0.01;
        silentAudio.play().catch(() => {});
      } catch {
        // Ignore HTML5 audio fallback errors
      }
    }

    return sharedAudioCtx;
  } catch {
    return null;
  }
}

// Automatically unlock audio on the very first touch/tap anywhere on the page
if (typeof window !== 'undefined') {
  const handleFirstGesture = () => {
    unlockMobileAudio();
  };
  window.addEventListener('touchstart', handleFirstGesture, { passive: true, once: true });
  window.addEventListener('pointerdown', handleFirstGesture, { passive: true, once: true });
  window.addEventListener('click', handleFirstGesture, { passive: true, once: true });
}

// Web Audio helper for Morse, Music Notes, Keypad, and Polybius Taps
function playTone(freqHz: number, durationMs: number, type: OscillatorType = 'sine') {
  try {
    const ctx = unlockMobileAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const durSec = Math.max(0.03, durationMs / 1000);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqHz, now);

    // Clearer, louder mobile-friendly envelope with sustain so phone speakers project the tone clearly
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.45, now + Math.min(0.012, durSec * 0.2));
    gain.gain.setValueAtTime(0.38, now + durSec * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  } catch {
    // Ignore audio context restrictions
  }
}

// Reusable Gate Wrapper for Decryption Helpers (Disabled / Immediate / After Attempts / After Time)
const DecryptionHelperGate: React.FC<{
  helperTitle: string;
  mode: string;
  reqAttempts: number;
  reqMinutes: number;
  failedAttempts: number;
  elapsedSeconds: number;
  isSolved: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  children: React.ReactNode;
}> = ({
  helperTitle,
  mode,
  reqAttempts,
  reqMinutes,
  failedAttempts,
  elapsedSeconds,
  isSolved,
  isOpen,
  onToggleOpen,
  children,
}) => {
  if (mode === 'disabled') {
    return null;
  }

  const reqSeconds = reqMinutes * 60;
  const attemptsMet = failedAttempts >= reqAttempts;
  const timeMet = elapsedSeconds >= reqSeconds;

  let isUnlocked = false;
  if (isSolved || mode === 'immediate') {
    isUnlocked = true;
  } else if (mode === 'after_attempts') {
    isUnlocked = attemptsMet;
  } else if (mode === 'after_time') {
    isUnlocked = timeMet;
  } else {
    // 'after_attempts_or_time'
    isUnlocked = attemptsMet || timeMet;
  }

  const remAttempts = Math.max(0, reqAttempts - failedAttempts);
  const remSeconds = Math.max(0, reqSeconds - elapsedSeconds);

  if (!isUnlocked) {
    return (
      <div className="rounded-xl border border-[#2a3828] bg-[#090d09] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-classified text-[#9ca38f]">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            <strong className="text-amber-300">{helperTitle}</strong> is currently locked.
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          {mode === 'after_attempts' && (
            <span className="rounded bg-[#141d14] border border-[#263524] px-2.5 py-1 text-amber-200">
              Unlocks after {remAttempts} more failed {remAttempts === 1 ? 'attempt' : 'attempts'}
            </span>
          )}
          {mode === 'after_time' && (
            <span className="inline-flex items-center gap-1 rounded bg-[#141d14] border border-[#263524] px-2.5 py-1 text-amber-200">
              <Clock className="w-3 h-3 text-amber-400" />
              Unlocks in {formatCountdownMmSs(remSeconds)}
            </span>
          )}
          {(mode === 'after_attempts_or_time' || !mode) && (
            <span className="inline-flex items-center gap-1.5 rounded bg-[#141d14] border border-[#263524] px-2.5 py-1 text-amber-200">
              <Clock className="w-3 h-3 text-amber-400" />
              Unlocks after {remAttempts} more failed {remAttempts === 1 ? 'try' : 'tries'} OR in{' '}
              {formatCountdownMmSs(remSeconds)}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-mono-classified text-amber-300 font-bold">
          <Wrench className="w-3.5 h-3.5 text-amber-400" />
          <span>{helperTitle} Available</span>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          className="rounded-lg bg-amber-500 px-3 py-1 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 transition cursor-pointer"
        >
          {isOpen ? 'Hide Decryption Helper' : '🛠️ Open Decryption Helper'}
        </button>
      </div>

      {isOpen && (
        <div className="rounded-xl border border-amber-500/30 bg-[#080c08] p-4 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
};

// SVG Renderer for a single Pigpen geometric symbol
const PigpenSymbolSvg: React.FC<{
  shape: {
    kind: 'grid' | 'x' | 'space';
    borders?: Array<'top' | 'right' | 'bottom' | 'left'>;
    wedge?: 'v-down' | 'v-right' | 'v-left' | 'v-up';
    dot?: boolean;
  };
  size?: number;
}> = ({ shape, size = 40 }) => {
  if (shape.kind === 'space') {
    return <div style={{ width: size * 0.6, height: size }} />;
  }

  const stroke = '#fbbf24';
  const sw = 3;

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="shrink-0">
      {shape.kind === 'grid' && (
        <>
          {shape.borders?.includes('top') && (
            <line x1="6" y1="6" x2="34" y2="6" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          )}
          {shape.borders?.includes('right') && (
            <line x1="34" y1="6" x2="34" y2="34" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          )}
          {shape.borders?.includes('bottom') && (
            <line x1="6" y1="34" x2="34" y2="34" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          )}
          {shape.borders?.includes('left') && (
            <line x1="6" y1="6" x2="6" y2="34" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          )}
          {shape.dot && <circle cx="20" cy="20" r="3.5" fill={stroke} />}
        </>
      )}

      {shape.kind === 'x' && (
        <>
          {shape.wedge === 'v-down' && (
            <polyline
              points="7,8 20,32 33,8"
              fill="none"
              stroke={stroke}
              strokeWidth={sw}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {shape.wedge === 'v-up' && (
            <polyline
              points="7,32 20,8 33,32"
              fill="none"
              stroke={stroke}
              strokeWidth={sw}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {shape.wedge === 'v-right' && (
            <polyline
              points="8,7 32,20 8,33"
              fill="none"
              stroke={stroke}
              strokeWidth={sw}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {shape.wedge === 'v-left' && (
            <polyline
              points="32,7 8,20 32,33"
              fill="none"
              stroke={stroke}
              strokeWidth={sw}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {shape.dot && (
            <circle
              cx={
                shape.wedge === 'v-right'
                  ? 17
                  : shape.wedge === 'v-left'
                  ? 23
                  : 20
              }
              cy={
                shape.wedge === 'v-down'
                  ? 17
                  : shape.wedge === 'v-up'
                  ? 23
                  : 20
              }
              r="3.5"
              fill={stroke}
            />
          )}
        </>
      )}
    </svg>
  );
};

const CLIENT_PIGPEN_KEY: Record<string, any> = {
  A: { kind: 'grid', borders: ['bottom', 'right'], dot: false },
  B: { kind: 'grid', borders: ['left', 'bottom', 'right'], dot: false },
  C: { kind: 'grid', borders: ['left', 'bottom'], dot: false },
  D: { kind: 'grid', borders: ['top', 'bottom', 'right'], dot: false },
  E: { kind: 'grid', borders: ['top', 'right', 'bottom', 'left'], dot: false },
  F: { kind: 'grid', borders: ['top', 'bottom', 'left'], dot: false },
  G: { kind: 'grid', borders: ['top', 'right'], dot: false },
  H: { kind: 'grid', borders: ['top', 'left', 'right'], dot: false },
  I: { kind: 'grid', borders: ['top', 'left'], dot: false },
  J: { kind: 'grid', borders: ['bottom', 'right'], dot: true },
  K: { kind: 'grid', borders: ['left', 'bottom', 'right'], dot: true },
  L: { kind: 'grid', borders: ['left', 'bottom'], dot: true },
  M: { kind: 'grid', borders: ['top', 'bottom', 'right'], dot: true },
  N: { kind: 'grid', borders: ['top', 'right', 'bottom', 'left'], dot: true },
  O: { kind: 'grid', borders: ['top', 'bottom', 'left'], dot: true },
  P: { kind: 'grid', borders: ['top', 'right'], dot: true },
  Q: { kind: 'grid', borders: ['top', 'left', 'right'], dot: true },
  R: { kind: 'grid', borders: ['top', 'left'], dot: true },
  S: { kind: 'x', wedge: 'v-down', dot: false },
  T: { kind: 'x', wedge: 'v-right', dot: false },
  U: { kind: 'x', wedge: 'v-left', dot: false },
  V: { kind: 'x', wedge: 'v-up', dot: false },
  W: { kind: 'x', wedge: 'v-down', dot: true },
  X: { kind: 'x', wedge: 'v-right', dot: true },
  Y: { kind: 'x', wedge: 'v-left', dot: true },
  Z: { kind: 'x', wedge: 'v-up', dot: true },
};

const CLIENT_MORSE_REF: Array<{ char: string; code: string }> = [
  { char: 'A', code: '.-' },
  { char: 'B', code: '-...' },
  { char: 'C', code: '-.-.' },
  { char: 'D', code: '-..' },
  { char: 'E', code: '.' },
  { char: 'F', code: '..-.' },
  { char: 'G', code: '--.' },
  { char: 'H', code: '....' },
  { char: 'I', code: '..' },
  { char: 'J', code: '.---' },
  { char: 'K', code: '-.-' },
  { char: 'L', code: '.-..' },
  { char: 'M', code: '--' },
  { char: 'N', code: '-.' },
  { char: 'O', code: '---' },
  { char: 'P', code: '.--.' },
  { char: 'Q', code: '--.-' },
  { char: 'R', code: '.-.' },
  { char: 'S', code: '...' },
  { char: 'T', code: '-' },
  { char: 'U', code: '..-' },
  { char: 'V', code: '...-' },
  { char: 'W', code: '.--' },
  { char: 'X', code: '-..-' },
  { char: 'Y', code: '-.--' },
  { char: 'Z', code: '--..' },
  { char: '0', code: '-----' },
  { char: '1', code: '.----' },
  { char: '2', code: '..---' },
  { char: '3', code: '...--' },
  { char: '4', code: '....-' },
  { char: '5', code: '.....' },
  { char: '6', code: '-....' },
  { char: '7', code: '--...' },
  { char: '8', code: '---..' },
  { char: '9', code: '----.' },
];

export const InteractivePuzzleWidgets: React.FC<InteractiveWidgetProps> = ({
  puzzleType,
  widgetPayload,
  failedAttempts = 0,
  elapsedSeconds = 0,
  isSolved = false,
  currentAnswer,
  onUpdateAnswer,
}) => {
  const wType = widgetPayload?.widgetType || puzzleType;
  const helperMode: string = widgetPayload?.helperUnlockMode || 'after_attempts_or_time';
  const reqAttempts = Number(widgetPayload?.helperUnlockAttempts) || 3;
  const reqMinutes = Number(widgetPayload?.helperUnlockMinutes) || 5;

  const [helperOpen, setHelperOpen] = useState(false);

  // 1. ANAGRAM STATE
  const [anagramPool, setAnagramPool] = useState<Array<{ id: number; ch: string; used: boolean }>>(
    []
  );
  const [anagramSelected, setAnagramSelected] = useState<Array<{ id: number; ch: string }>>([]);

  useEffect(() => {
    if (wType === 'Anagram' && Array.isArray(widgetPayload.tiles)) {
      setAnagramPool(
        widgetPayload.tiles.map((ch: string, idx: number) => ({ id: idx, ch, used: false }))
      );
      setAnagramSelected([]);
    }
  }, [wType, widgetPayload]);

  // 2. CRYPTOGRAM STATE
  const [cryptoMap, setCryptoMap] = useState<Record<string, string>>({});

  // 3. CAESAR CIPHER STATE
  const [caesarShift, setCaesarShift] = useState<number>(0);

  // 4. MORSE CODE STATE
  const [morsePlaying, setMorsePlaying] = useState(false);
  const [morseLightOn, setMorseLightOn] = useState(false);
  const morseAbortRef = useRef(false);

  useEffect(() => {
    return () => {
      morseAbortRef.current = true;
    };
  }, []);

  const playMorseSequence = async () => {
    unlockMobileAudio();
    if (morsePlaying) {
      morseAbortRef.current = true;
      setMorsePlaying(false);
      setMorseLightOn(false);
      return;
    }

    const words: string[][] = widgetPayload.morseWords || [];
    const modes = widgetPayload.modes || { audio: true, light: true, visualDots: true };
    morseAbortRef.current = false;
    setMorsePlaying(true);

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    for (let w = 0; w < words.length; w++) {
      const letters = words[w];
      for (let l = 0; l < letters.length; l++) {
        const code = letters[l];
        for (let s = 0; s < code.length; s++) {
          if (morseAbortRef.current) break;
          const isDash = code[s] === '-';
          const dur = isDash ? 330 : 110;
          if (modes.light) setMorseLightOn(true);
          if (modes.audio) playTone(660, dur, 'sine');
          await sleep(dur);
          if (modes.light) setMorseLightOn(false);
          await sleep(110);
        }
        if (morseAbortRef.current) break;
        await sleep(240);
      }
      if (morseAbortRef.current) break;
      await sleep(450);
    }

    setMorseLightOn(false);
    setMorsePlaying(false);
  };

  // 5. CRYPTEX STATE
  const [cryptexIndices, setCryptexIndices] = useState<number[]>([]);
  useEffect(() => {
    if (wType === 'Cryptex') {
      const count = Number(widgetPayload.wheelCount) || 5;
      setCryptexIndices(Array(count).fill(0));
    }
  }, [wType, widgetPayload]);

  const spinCryptexWheel = (wheelIdx: number, delta: number) => {
    const charset: string = widgetPayload.charset || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    setCryptexIndices((prev) => {
      const next = [...prev];
      next[wheelIdx] = (next[wheelIdx] + delta + charset.length) % charset.length;
      const word = next.map((i) => charset[i]).join('');
      onUpdateAnswer(word);
      playTone(280 + wheelIdx * 35, 35, 'triangle');
      return next;
    });
  };

  // 6. BINARY STATE
  const [bitSwitches, setBitSwitches] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);

  // 6b. MUSIC CIPHER STATE
  const [musicClickMode, setMusicClickMode] = useState<'listen_only' | 'listen_and_type'>(
    'listen_only'
  );
  const [lastAuditionedLetter, setLastAuditionedLetter] = useState<string | null>(null);

  // 7. SUDOKU STATE
  const [sudokuGrid, setSudokuGrid] = useState<number[][]>([]);
  const [sudokuSymbolMode, setSudokuSymbolMode] = useState(true);

  useEffect(() => {
    if (wType === 'Sudoku' && Array.isArray(widgetPayload.initialGrid)) {
      setSudokuGrid(widgetPayload.initialGrid.map((row: number[]) => [...row]));
    }
  }, [wType, widgetPayload]);

  // 8. HIDDEN MESSAGE (UV BLACKLIGHT) STATE
  const [uvPos, setUvPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [uvFoundIds, setUvFoundIds] = useState<number[]>([]);

  // 9. SPOT THE DIFFERENCE STATE
  const [foundAnomalies, setFoundAnomalies] = useState<number[]>([]);

  // 10. FREQUENCY TUNER STATE
  const [userFreq, setUserFreq] = useState(2);
  const [userAmp, setUserAmp] = useState(20);
  const [userPhase, setUserPhase] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (wType !== 'Frequency Tuner') return;
    const targetF = widgetPayload.targetFreq || 4;
    const targetA = widgetPayload.targetAmp || 38;
    const targetP = widgetPayload.targetPhase || 90;
    const isLocked =
      userFreq === targetF &&
      Math.abs(userAmp - targetA) <= 3 &&
      Math.abs(userPhase - targetP) <= 15;
    if (isLocked && widgetPayload.unlockedCode) {
      onUpdateAnswer(widgetPayload.unlockedCode);
    }
  }, [wType, userFreq, userAmp, userPhase, widgetPayload, onUpdateAnswer]);

  useEffect(() => {
    if (wType !== 'Frequency Tuner' || !canvasRef.current) return;
    let animId = 0;
    let tick = 0;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const targetF = widgetPayload.targetFreq || 4;
    const targetA = widgetPayload.targetAmp || 38;
    const targetP = widgetPayload.targetPhase || 90;

    const render = () => {
      tick += 0.04;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(77, 124, 43, 0.2)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      const midY = canvas.height / 2;

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.6)';
      ctx.lineWidth = 2;
      for (let x = 0; x < canvas.width; x++) {
        const rad = (x / canvas.width) * Math.PI * 2 * targetF + (targetP * Math.PI) / 180 + tick;
        const y = midY + Math.sin(rad) * targetA;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      for (let x = 0; x < canvas.width; x++) {
        const rad = (x / canvas.width) * Math.PI * 2 * userFreq + (userPhase * Math.PI) / 180 + tick;
        const y = midY + Math.sin(rad) * userAmp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [wType, userFreq, userAmp, userPhase, widgetPayload]);

  // ============================================================================
  // RENDER BY WIDGET TYPE (WITH GATED DECRYPTION HELPERS)
  // ============================================================================

  if (wType === 'Anagram' && anagramPool.length > 0) {
    const handleTileClick = (tile: { id: number; ch: string; used: boolean }) => {
      if (tile.used) return;
      const nextPool = anagramPool.map((t) => (t.id === tile.id ? { ...t, used: true } : t));
      const nextSel = [...anagramSelected, { id: tile.id, ch: tile.ch }];
      setAnagramPool(nextPool);
      setAnagramSelected(nextSel);
      onUpdateAnswer(nextSel.map((s) => s.ch).join(''));
      playTone(520, 40, 'sine');
    };

    const handleSlotClick = (slotIdx: number) => {
      const removed = anagramSelected[slotIdx];
      if (!removed) return;
      const nextSel = anagramSelected.filter((_, i) => i !== slotIdx);
      const nextPool = anagramPool.map((t) => (t.id === removed.id ? { ...t, used: false } : t));
      setAnagramSelected(nextSel);
      setAnagramPool(nextPool);
      onUpdateAnswer(nextSel.map((s) => s.ch).join(''));
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        {/* Raw Scrambled Cipher Always Shown */}
        <div className="rounded-xl border border-[#253423] bg-[#080b08] p-4 text-center">
          <span className="text-[10px] font-mono-classified uppercase tracking-widest text-[#9ca38f] block mb-1.5">
            // SCRAMBLED ANAGRAM LETTERS
          </span>
          <div className="font-mono-classified text-xl sm:text-2xl font-extrabold tracking-[0.35em] text-amber-400">
            {widgetPayload.tiles.join(' - ')}
          </div>
        </div>

        {/* Interactive Tile Snap Helper (Gated) */}
        <DecryptionHelperGate
          helperTitle="Interactive Anagram Tile Builder"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setAnagramPool((prev) => [...prev].sort(() => Math.random() - 0.5))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#2c3d2a] bg-[#141e14] px-2.5 py-1 text-[11px] font-mono-classified text-amber-300 hover:bg-amber-500/20 cursor-pointer"
            >
              <Shuffle className="w-3 h-3" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAnagramPool((prev) => prev.map((t) => ({ ...t, used: false })));
                setAnagramSelected([]);
                onUpdateAnswer('');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2c3d2a] bg-[#141e14] px-2.5 py-1 text-[11px] font-mono-classified text-[#9ca38f] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#243322] bg-[#080b08] p-4 min-h-[68px]">
            {Array.from({ length: anagramPool.length }).map((_, idx) => {
              const filled = anagramSelected[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSlotClick(idx)}
                  className={`w-11 h-12 rounded-xl font-mono-classified text-lg font-bold flex items-center justify-center transition cursor-pointer ${
                    filled
                      ? 'border-2 border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'border border-dashed border-[#344631] bg-[#0e140e] text-[#4c5948]'
                  }`}
                >
                  {filled ? filled.ch : '•'}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {anagramPool.map((tile) => (
              <button
                key={tile.id}
                type="button"
                disabled={tile.used}
                onClick={() => handleTileClick(tile)}
                className={`w-11 h-12 rounded-xl font-mono-classified text-lg font-bold flex items-center justify-center transition ${
                  tile.used
                    ? 'border border-[#1f291e] bg-[#0a0e0a] text-[#2e382c] opacity-40 cursor-not-allowed'
                    : 'border border-amber-500/50 bg-[#172216] text-white hover:bg-amber-500 hover:text-black cursor-pointer'
                }`}
              >
                {tile.ch}
              </button>
            ))}
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Cryptogram' && widgetPayload.encryptedText) {
    const encText: string = widgetPayload.encryptedText;

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        {/* Raw Encrypted Cryptogram Always Shown */}
        <div className="rounded-xl border border-[#253423] bg-[#080b08] p-4 text-center">
          <span className="text-[10px] font-mono-classified uppercase tracking-widest text-[#9ca38f] block mb-1.5">
            // INTERCEPTED SUBSTITUTION CIPHERTEXT
          </span>
          <div className="font-mono-classified text-xl sm:text-2xl font-extrabold tracking-[0.25em] text-amber-400">
            {encText}
          </div>
        </div>

        {/* Interactive Substitution Board Helper (Gated) */}
        <DecryptionHelperGate
          helperTitle="Interactive Letter-Substitution Solver Grid"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setCryptoMap({});
                onUpdateAnswer('');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2c3d2a] bg-[#141e14] px-2.5 py-1 text-[11px] font-mono-classified text-[#9ca38f] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear Substitutions</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {encText.split('').map((ch, idx) => {
              if (!/[A-Z]/.test(ch)) {
                return (
                  <div
                    key={idx}
                    className="w-6 flex items-end justify-center pb-2 text-amber-400 font-bold"
                  >
                    {ch}
                  </div>
                );
              }
              const mapped = cryptoMap[ch] || '';
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <input
                    type="text"
                    maxLength={1}
                    value={mapped}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
                      setCryptoMap((prev) => {
                        const next = { ...prev, [ch]: val };
                        const fullDecoded = encText
                          .split('')
                          .map((c) => (/[A-Z]/.test(c) ? next[c] || '_' : c))
                          .join('');
                        onUpdateAnswer(fullDecoded.replace(/_/g, ''));
                        return next;
                      });
                    }}
                    className="w-9 h-10 rounded-lg border border-amber-500/50 bg-[#131d13] text-center font-mono-classified text-base font-bold text-emerald-300 focus:border-amber-400 focus:outline-none"
                  />
                  <span className="font-mono-classified text-xs font-bold text-amber-400/90">
                    {ch}
                  </span>
                </div>
              );
            })}
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Caesar Cipher' && widgetPayload.ciphertext) {
    const ciphertext: string = widgetPayload.ciphertext;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const decodedPreview = ciphertext
      .split('')
      .map((ch) => {
        const code = ch.charCodeAt(0);
        if (code >= 65 && code <= 90) {
          return String.fromCharCode(((code - 65 - caesarShift + 26) % 26) + 65);
        }
        return ch;
      })
      .join('');

    const rotateWheel = (newShift: number) => {
      const normalized = (newShift + 26) % 26;
      setCaesarShift(normalized);
      const preview = ciphertext
        .split('')
        .map((ch) => {
          const code = ch.charCodeAt(0);
          if (code >= 65 && code <= 90) {
            return String.fromCharCode(((code - 65 - normalized + 26) % 26) + 65);
          }
          return ch;
        })
        .join('');
      onUpdateAnswer(preview);
      playTone(300 + normalized * 12, 30, 'triangle');
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        {/* Raw Encrypted Caesar Ciphertext Always Shown */}
        <div className="rounded-xl border border-[#253423] bg-[#080b08] p-4 text-center">
          <span className="text-[10px] font-mono-classified uppercase tracking-widest text-[#9ca38f] block mb-1.5">
            // INTERCEPTED CAESAR CIPHERTEXT
          </span>
          <div className="font-mono-classified text-2xl font-extrabold tracking-[0.3em] text-amber-400">
            {ciphertext}
          </div>
        </div>

        {/* Interactive Rotary Caesar Decoder Wheel (Gated by Time / Failed Attempts / Disabled) */}
        <DecryptionHelperGate
          helperTitle="Interactive Rotary Caesar Cipher Wheel"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-classified text-amber-400 font-bold">
              ROTATE ALPHABET RING TO SHIFT CIPHERTEXT:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => rotateWheel(caesarShift - 1)}
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1 font-mono-classified text-xs font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                ◀ -1
              </button>
              <span className="rounded-lg border border-[#2d3e2b] bg-[#080b08] px-3 py-1 font-mono-classified text-xs font-bold text-emerald-400">
                SHIFT: -{caesarShift}
              </span>
              <button
                type="button"
                onClick={() => rotateWheel(caesarShift + 1)}
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1 font-mono-classified text-xs font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                +1 ▶
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={25}
            value={caesarShift}
            onChange={(e) => rotateWheel(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />

          <div className="overflow-x-auto rounded-xl border border-[#253323] bg-[#080b08] p-3">
            <div className="min-w-[540px] space-y-1.5 font-mono-classified text-xs text-center">
              <div className="grid grid-cols-26 gap-0.5">
                {alphabet.map((ch) => (
                  <div key={ch} className="rounded bg-[#151e15] py-1 text-amber-400 font-bold">
                    {ch}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-26 gap-0.5">
                {alphabet.map((_, idx) => {
                  const shiftedChar = alphabet[(idx - caesarShift + 26) % 26];
                  return (
                    <div
                      key={idx}
                      className="rounded bg-emerald-950/50 border border-emerald-500/30 py-1 text-emerald-300 font-bold"
                    >
                      {shiftedChar}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-3 text-center font-mono-classified">
            <span className="text-[10px] uppercase text-emerald-400 block mb-1">
              LIVE SHIFTED PREVIEW:
            </span>
            <span className="text-lg font-bold text-emerald-300 tracking-widest">
              {decodedPreview}
            </span>
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Pigpen Cipher' && Array.isArray(widgetPayload.shapes)) {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold block">
          // INTERCEPTED PIGPEN GEOMETRIC SYMBOLS
        </span>

        {/* Encrypted Pigpen Geometric Symbols Always Shown */}
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#283826] bg-[#070a07] p-5">
          {widgetPayload.shapes.map((shape: any, idx: number) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center rounded-xl border border-[#223020] bg-[#101710] p-2"
            >
              <PigpenSymbolSvg shape={shape} size={42} />
              <span className="mt-1 text-[10px] font-mono-classified text-[#6f7866]">
                #{idx + 1}
              </span>
            </div>
          ))}
        </div>

        {/* Interactive Clickable Pigpen Symbol-to-Letter Decoder Pad (Gated) */}
        <DecryptionHelperGate
          helperTitle="Interactive Pigpen Symbol-to-Letter Reference Keypad"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <span className="block text-[11px] font-mono-classified uppercase text-[#9ca38f]">
            // CLICK MATCHING PIGPEN SYMBOLS BELOW TO DECODE INTO ANSWER BAR:
          </span>
          <div className="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-13 gap-1.5">
            {Object.entries(CLIENT_PIGPEN_KEY).map(([letter, shape]) => (
              <button
                key={letter}
                type="button"
                onClick={() => {
                  onUpdateAnswer(currentAnswer + letter);
                  playTone(480, 35, 'sine');
                }}
                className="flex flex-col items-center justify-center rounded-xl border border-[#2a3928] bg-[#121a12] p-1.5 hover:border-amber-400 hover:bg-amber-500/15 transition cursor-pointer"
              >
                <PigpenSymbolSvg shape={shape} size={28} />
                <span className="mt-1 font-mono-classified text-xs font-bold text-emerald-300">
                  {letter}
                </span>
              </button>
            ))}
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Morse Code' && Array.isArray(widgetPayload.morseWords)) {
    const modes = widgetPayload.modes || { audio: true, light: true, visualDots: true };
    const morseWords: string[][] = widgetPayload.morseWords;

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
          <Radio className="w-4 h-4 text-amber-400" />
          <span>// MORSE CODE TELEGRAPH & SIGNAL BEACON</span>
        </span>

        {/* Audio & Flashing Signal Light Console (Always Shown per Admin Channel Selection) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center rounded-xl border border-[#263624] bg-[#080b08] p-5">
          <div className="space-y-3 text-center sm:text-left">
            <div className="text-xs font-mono-classified text-[#9ca38f]">
              Active Channels:{' '}
              {modes.audio && <span className="text-amber-300 font-bold">[AUDIO 660Hz] </span>}
              {modes.light && <span className="text-orange-400 font-bold">[SIGNAL LAMP] </span>}
              {modes.visualDots && <span className="text-emerald-300 font-bold">[VISUAL TAPE]</span>}
            </div>

            {(modes.audio || modes.light) && (
              <button
                type="button"
                onClick={playMorseSequence}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 font-mono-classified text-xs font-bold uppercase transition cursor-pointer ${
                  morsePlaying
                    ? 'bg-red-500 text-white'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-[0_0_20px_rgba(234,179,8,0.3)]'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>
                  {morsePlaying ? 'STOP TRANSMISSION' : '▶ TRANSMIT MORSE SIGNAL'}
                </span>
              </button>
            )}
          </div>

          {modes.light && (
            <div className="flex flex-col items-center justify-center">
              <div
                className={`w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-75 ${
                  morseLightOn
                    ? 'border-amber-200 bg-amber-400 shadow-[0_0_60px_#fbbf24,0_0_100px_#ea580c] scale-105'
                    : 'border-[#283626] bg-[#111711] shadow-inner'
                }`}
              >
                <Lightbulb
                  className={`w-9 h-9 ${morseLightOn ? 'text-black' : 'text-[#3a4a38]'}`}
                />
              </div>
              <span className="mt-2 text-[10px] font-mono-classified uppercase tracking-widest text-[#8e9682]">
                OPTICAL SIGNAL LANTERN
              </span>
            </div>
          )}
        </div>

        {modes.visualDots && (
          <div className="rounded-xl border border-[#263624] bg-[#080b08] p-4 space-y-2">
            <span className="text-[10px] font-mono-classified uppercase tracking-widest text-amber-400/80 block">
              // TELEGRAPH PAPER TAPE READOUT
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {morseWords.map((word, wIdx) => (
                <React.Fragment key={wIdx}>
                  {word.map((letterMorse, lIdx) => (
                    <div
                      key={`${wIdx}-${lIdx}`}
                      className="rounded-lg border border-amber-500/40 bg-[#131c13] px-3 py-2 font-mono-classified text-lg font-bold tracking-[0.25em] text-amber-300"
                    >
                      {letterMorse.replace(/\./g, '•').replace(/-/g, '−')}
                    </div>
                  ))}
                  {wIdx < morseWords.length - 1 && (
                    <span className="px-2 font-mono-classified text-sm text-[#6f7866]">/</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Morse Reference Chart Helper (Gated) */}
        <DecryptionHelperGate
          helperTitle="International Morse Code Reference Decoder Chart"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <span className="text-[10px] font-mono-classified uppercase text-[#9ca38f] block">
            // CLICK ANY MORSE LETTER TO APPEND TO YOUR ANSWER:
          </span>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-1.5">
            {CLIENT_MORSE_REF.map((item) => (
              <button
                key={item.char}
                type="button"
                onClick={() => onUpdateAnswer(currentAnswer + item.char)}
                className="flex items-center justify-between rounded-lg border border-[#243222] bg-[#121912] px-2.5 py-1.5 font-mono-classified text-xs hover:border-amber-400 cursor-pointer"
              >
                <strong className="text-white">{item.char}</strong>
                <span className="text-amber-400">
                  {item.code.replace(/\./g, '•').replace(/-/g, '−')}
                </span>
              </button>
            ))}
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Cryptex') {
    const charset: string = widgetPayload.charset || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const wheels = cryptexIndices.length > 0 ? cryptexIndices : [0, 0, 0, 0, 0];

    return (
      <div className="rounded-2xl border border-amber-500/50 bg-[#0c130c] p-6 space-y-5 shadow-inner">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold">
            // {wheels.length}-WHEEL MECHANICAL CRYPTEX CYLINDER
          </span>
          <span className="text-[11px] font-mono-classified text-emerald-400">
            ALIGN CENTER ROW TO DECRYPT
          </span>
        </div>

        <div className="flex items-center justify-center gap-2 sm:gap-3 py-3 overflow-x-auto">
          <div className="hidden sm:flex h-40 w-8 rounded-l-2xl border-2 border-amber-500/60 bg-gradient-to-b from-amber-700/40 via-amber-500/20 to-amber-900/40 items-center justify-center font-mono-classified text-xs text-amber-300">
            🐸
          </div>

          {wheels.map((charIdx, wIdx) => {
            const prevChar = charset[(charIdx - 1 + charset.length) % charset.length];
            const currChar = charset[charIdx];
            const nextChar = charset[(charIdx + 1) % charset.length];

            return (
              <div
                key={wIdx}
                className="flex flex-col items-center rounded-xl border-2 border-amber-500/50 bg-gradient-to-b from-[#070a07] via-[#182217] to-[#070a07] p-1.5 shadow-[0_0_20px_rgba(0,0,0,0.8)]"
              >
                <button
                  type="button"
                  onClick={() => spinCryptexWheel(wIdx, -1)}
                  className="w-12 py-1 text-amber-400 hover:text-white flex justify-center cursor-pointer"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>

                <div className="w-12 h-7 flex items-center justify-center font-mono-classified text-xs text-[#64705e] select-none">
                  {prevChar}
                </div>

                <div className="w-12 h-12 rounded-lg border-2 border-amber-400 bg-amber-500/20 flex items-center justify-center font-mono-classified text-2xl font-extrabold text-amber-300 shadow-[0_0_15px_rgba(234,179,8,0.3)] select-none">
                  {currChar}
                </div>

                <div className="w-12 h-7 flex items-center justify-center font-mono-classified text-xs text-[#64705e] select-none">
                  {nextChar}
                </div>

                <button
                  type="button"
                  onClick={() => spinCryptexWheel(wIdx, 1)}
                  className="w-12 py-1 text-amber-400 hover:text-white flex justify-center cursor-pointer"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
            );
          })}

          <div className="hidden sm:flex h-40 w-8 rounded-r-2xl border-2 border-amber-500/60 bg-gradient-to-b from-amber-700/40 via-amber-500/20 to-amber-900/40 items-center justify-center font-mono-classified text-xs text-amber-300">
            🔒
          </div>
        </div>
      </div>
    );
  }

  if (wType === 'Binary' && Array.isArray(widgetPayload.binaryBytes)) {
    const decimalValue = bitSwitches.reduce(
      (acc, bit, idx) => acc + bit * Math.pow(2, 7 - idx),
      0
    );
    const asciiChar =
      decimalValue >= 32 && decimalValue <= 126 ? String.fromCharCode(decimalValue) : '?';

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold block">
          // INTERCEPTED 8-BIT BINARY STREAM
        </span>

        {/* Binary Bytes Always Shown */}
        <div className="flex flex-wrap gap-2.5 rounded-xl border border-[#253423] bg-[#070a07] p-4">
          {widgetPayload.binaryBytes.map((byteStr: string, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setBitSwitches(byteStr.split('').map(Number));
                playTone(540, 35, 'sine');
              }}
              className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 font-mono-classified text-sm font-bold text-emerald-300 hover:border-amber-400 cursor-pointer"
            >
              <span className="block text-[9px] text-[#7c8572]">BYTE #{idx + 1}</span>
              {byteStr}
            </button>
          ))}
        </div>

        {/* Interactive 8-Bit Toggle ASCII Calculator Helper (Gated) */}
        <DecryptionHelperGate
          helperTitle="8-Bit Binary-to-ASCII Switch Calculator"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <div className="flex items-center justify-between text-xs font-mono-classified">
            <span className="text-[#9ca38f]">
              CLICK A BYTE ABOVE OR TOGGLE BITS BELOW TO DECODE ASCII:
            </span>
            <span className="text-amber-300 font-bold">
              DECIMAL: {decimalValue} → CHAR: "{asciiChar}"
            </span>
          </div>

          <div className="grid grid-cols-8 gap-1.5">
            {[128, 64, 32, 16, 8, 4, 2, 1].map((weight, idx) => {
              const on = bitSwitches[idx] === 1;
              return (
                <button
                  key={weight}
                  type="button"
                  onClick={() => {
                    const next = [...bitSwitches];
                    next[idx] = on ? 0 : 1;
                    setBitSwitches(next);
                  }}
                  className={`flex flex-col items-center rounded-lg border py-2 font-mono-classified cursor-pointer ${
                    on
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-bold'
                      : 'border-[#243222] bg-[#111711] text-[#6f7866]'
                  }`}
                >
                  <span className="text-[10px]">{weight}</span>
                  <span className="text-base">{on ? '1' : '0'}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={asciiChar === '?'}
              onClick={() => onUpdateAnswer(currentAnswer + asciiChar)}
              className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-3.5 py-1.5 font-mono-classified text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-black transition cursor-pointer disabled:opacity-40"
            >
              + Append "{asciiChar}" to Answer
            </button>
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (
    (wType === 'Letter to Music Note Cipher' || wType === 'Number to Music Note Cipher') &&
    Array.isArray(widgetPayload.notes)
  ) {
    const isNumberMode = wType === 'Number to Music Note Cipher';
    const unitWord = isNumberMode ? 'Number' : 'Letter';
    const unitWordUpper = isNumberMode ? 'NUMBERS' : 'LETTERS';
    const notes: Array<any> = widgetPayload.notes;
    const availableLetters: Array<{ letter: string; freqHz: number; noteLabel: string }> =
      Array.isArray(widgetPayload.availableLetters) && widgetPayload.availableLetters.length > 0
        ? widgetPayload.availableLetters
        : (isNumberMode ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
            .split('')
            .map((l, i) => ({
              letter: l,
              freqHz: 261.63 * Math.pow(2, i / 12),
              noteLabel: `N${i + 1}`,
            }));

    const sheetNoteMode: string = widgetPayload.musicShowSheetNotes || 'hidden';
    const keyNoteMode: string = widgetPayload.musicShowKeyNotes || 'hidden';

    const showSheetNoteNames =
      sheetNoteMode === 'always' || (sheetNoteMode === 'helper' && helperOpen);
    const showKeyNoteNames =
      keyNoteMode === 'always' || (keyNoteMode === 'helper' && helperOpen);
    const usesHelperForNoteNames =
      sheetNoteMode === 'helper' || keyNoteMode === 'helper';

    const playFullMelody = async () => {
      unlockMobileAudio();
      for (const n of notes) {
        if (!n.isSpace && n.freqHz) {
          playTone(n.freqHz, 320, 'triangle');
        }
        await new Promise((r) => setTimeout(r, 380));
      }
    };

    const svgWidth = Math.max(520, notes.length * 52 + 90);

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
            <Music className="w-4 h-4 text-amber-400" />
            <span>// MUSICAL STAFF CIPHER & ACOUSTIC LETTER SYNTHESIZER</span>
          </span>
          <button
            type="button"
            onClick={playFullMelody}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 font-mono-classified text-xs font-bold uppercase text-black hover:bg-amber-400 cursor-pointer shadow"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>▶ Play Cipher Melody</span>
          </button>
        </div>

        {/* SVG Sheet Music Staff (Click any note on the staff to hear it!) */}
        <div className="overflow-x-auto rounded-xl border border-[#263624] bg-[#080b08] p-4 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono-classified text-[#9ca38f]">
            <span>// CLICK ANY NOTE ON THE SHEET MUSIC TO HEAR ITS PITCH</span>
            <span>{notes.filter((n) => !n.isSpace).length} NOTES IN SEQUENCE</span>
          </div>
          <svg width={svgWidth} height={155} viewBox={`0 0 ${svgWidth} 155`}>
            {[45, 58, 71, 84, 97].map((y, idx) => (
              <line
                key={idx}
                x1="20"
                y1={y}
                x2={svgWidth - 20}
                y2={y}
                stroke="#3a4e37"
                strokeWidth="1.5"
              />
            ))}

            <text x="26" y="88" fill="#fbbf24" fontSize="54" fontFamily="serif">
              𝄞
            </text>

            {notes.map((n, idx) => {
              const x = 90 + idx * 48;
              if (n.isSpace) {
                return (
                  <line
                    key={idx}
                    x1={x}
                    y1="45"
                    x2={x}
                    y2="97"
                    stroke="#fbbf24"
                    strokeDasharray="4 4"
                  />
                );
              }
              const pitchLabel = n.noteLabel || '';
              return (
                <g
                  key={idx}
                  className="cursor-pointer hover:opacity-80"
                  onClick={() => playTone(n.freqHz, 350, 'triangle')}
                >
                  {n.staffY >= 110 && (
                    <line
                      x1={x - 12}
                      y1={110}
                      x2={x + 12}
                      y2={110}
                      stroke="#fbbf24"
                      strokeWidth="1.5"
                    />
                  )}
                  <ellipse
                    cx={x}
                    cy={n.staffY}
                    rx="7"
                    ry="5"
                    transform={`rotate(-18 ${x} ${n.staffY})`}
                    fill="#fbbf24"
                  />
                  <line
                    x1={n.stemUp ? x + 6 : x - 6}
                    y1={n.staffY}
                    x2={n.stemUp ? x + 6 : x - 6}
                    y2={n.stemUp ? n.staffY - 28 : n.staffY + 28}
                    stroke="#fbbf24"
                    strokeWidth="2"
                  />
                  {n.sharp && (
                    <text
                      x={x - 18}
                      y={n.staffY + 4}
                      fill="#34d399"
                      fontSize="13"
                      fontWeight="bold"
                    >
                      ♯
                    </text>
                  )}
                  <text
                    x={x}
                    y="142"
                    textAnchor="middle"
                    fill={showSheetNoteNames ? '#fbbf24' : '#525e4e'}
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {showSheetNoteNames ? pitchLabel : `#${idx + 1}`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Always-Visible Acoustic Synthesizer Pad showing ONLY the configured available letters/numbers */}
        <div className="rounded-xl border border-[#283826] bg-[#090d09] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono-classified uppercase text-amber-400 font-bold block">
                // ACOUSTIC {unitWord.toUpperCase()} SYNTHESIZER PAD ({availableLetters.length}{' '}
                AVAILABLE {unitWordUpper}
                {isNumberMode
                  ? `: 0 TO ${availableLetters[availableLetters.length - 1]?.letter}`
                  : ''}
                )
              </span>
              <span className="text-[11px] font-mono-classified text-[#9ca38f]">
                Click any {unitWord.toLowerCase()} below to hear the musical note it represents and
                match the melody by ear!
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-[#2c3d29] bg-[#0c120c] p-0.5 text-[11px] font-mono-classified">
                <button
                  type="button"
                  onClick={() => setMusicClickMode('listen_only')}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                    musicClickMode === 'listen_only'
                      ? 'bg-amber-500 text-black font-bold'
                      : 'text-[#9ca38f] hover:text-white'
                  }`}
                >
                  🔊 Listen & Compare
                </button>
                <button
                  type="button"
                  onClick={() => setMusicClickMode('listen_and_type')}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                    musicClickMode === 'listen_and_type'
                      ? 'bg-amber-500 text-black font-bold'
                      : 'text-[#9ca38f] hover:text-white'
                  }`}
                >
                  ✍️ Listen & Type
                </button>
              </div>
            </div>
          </div>

          <div
            className={`grid gap-2 ${
              availableLetters.length <= 6
                ? 'grid-cols-3 sm:grid-cols-6'
                : availableLetters.length <= 12
                ? 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8'
                : 'grid-cols-6 sm:grid-cols-9 md:grid-cols-13'
            }`}
          >
            {availableLetters.map((item) => {
              const isSelected = lastAuditionedLetter === item.letter;
              return (
                <button
                  key={item.letter}
                  type="button"
                  onClick={() => {
                    playTone(item.freqHz, 320, 'triangle');
                    setLastAuditionedLetter(item.letter);
                    if (musicClickMode === 'listen_and_type') {
                      onUpdateAnswer(currentAnswer + item.letter);
                    }
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border py-3 px-2 transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/25 text-white shadow-[0_0_12px_rgba(234,179,8,0.3)]'
                      : 'border-[#283826] bg-[#121a12] text-white hover:border-amber-400 hover:bg-amber-500/15'
                  }`}
                >
                  <span className="font-mono-classified text-base font-extrabold">
                    {item.letter}
                  </span>
                  {showKeyNoteNames && (
                    <span className="text-[10px] font-mono-classified text-amber-400 mt-0.5">
                      {item.noteLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Append Bar when in Listen & Compare mode */}
          {musicClickMode === 'listen_only' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1e2a1d] text-xs font-mono-classified">
              <span className="text-[#9ca38f]">
                Last Auditioned {unitWord}:{' '}
                <strong className="text-amber-300">{lastAuditionedLetter || 'None'}</strong>
              </span>
              <div className="flex items-center gap-2">
                {lastAuditionedLetter && (
                  <button
                    type="button"
                    onClick={() => onUpdateAnswer(currentAnswer + lastAuditionedLetter)}
                    className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                  >
                    + Add "{lastAuditionedLetter}" to Answer
                  </button>
                )}
                {currentAnswer.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateAnswer(currentAnswer.slice(0, -1))}
                    className="rounded-lg border border-[#2c3d29] bg-[#141d14] px-2.5 py-1 text-[#b9c0ae] hover:text-white cursor-pointer"
                  >
                    ⌫ Backspace
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Optional Gated Note-Name Reveal Helper (Only shown if Admin configured Sheet Notes or Button Notes as 'helper') */}
        {usesHelperForNoteNames && (
          <DecryptionHelperGate
            helperTitle="Musical Note Pitch Labels (C4–C6)"
            mode={helperMode}
            reqAttempts={reqAttempts}
            reqMinutes={reqMinutes}
            failedAttempts={failedAttempts}
            elapsedSeconds={elapsedSeconds}
            isSolved={isSolved}
            isOpen={helperOpen}
            onToggleOpen={() => setHelperOpen(!helperOpen)}
          >
            <div className="text-xs font-mono-classified text-emerald-300 text-center">
              ✓ Musical Note Pitch Labels are now active above!
            </div>
          </DecryptionHelperGate>
        )}
      </div>
    );
  }

  if (wType === 'Numerical Puzzle') {
    const pressDigit = (d: string) => {
      onUpdateAnswer(currentAnswer + d);
      playTone(600 + Number(d) * 45, 45, 'sine');
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold block text-center">
          // TACTICAL COMBINATION KEYPAD
        </span>

        <div className="mx-auto max-w-xs space-y-3">
          <div className="rounded-xl border-2 border-emerald-500/40 bg-[#060906] px-4 py-3 text-center font-mono-classified text-2xl font-bold tracking-[0.35em] text-emerald-400 shadow-inner min-h-[54px]">
            {currentAnswer || '----'}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pressDigit(digit)}
                className="rounded-xl border border-[#2c3d29] bg-[#141d14] py-3 font-mono-classified text-lg font-bold text-white hover:border-amber-400 hover:bg-amber-500/20 cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onUpdateAnswer('')}
              className="rounded-xl border border-red-500/30 bg-red-950/30 py-3 font-mono-classified text-xs font-bold text-red-300 hover:bg-red-950/50 cursor-pointer"
            >
              CLR
            </button>
            <button
              type="button"
              onClick={() => pressDigit('0')}
              className="rounded-xl border border-[#2c3d29] bg-[#141d14] py-3 font-mono-classified text-lg font-bold text-white hover:border-amber-400 hover:bg-amber-500/20 cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => onUpdateAnswer(currentAnswer.slice(0, -1))}
              className="rounded-xl border border-[#2c3d29] bg-[#141d14] py-3 font-mono-classified text-xs font-bold text-amber-300 hover:border-amber-400 flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (wType === 'Sudoku' && sudokuGrid.length === 4) {
    const FROG_SYMBOLS: Record<number, string> = {
      1: sudokuSymbolMode ? '1 🕶️' : '1',
      2: sudokuSymbolMode ? '2 🚬' : '2',
      3: sudokuSymbolMode ? '3 🍺' : '3',
      4: sudokuSymbolMode ? '4 ⚽' : '4',
    };

    const initial: number[][] = widgetPayload.initialGrid;
    const solution: number[][] = widgetPayload.solutionGrid;

    const isSudokuSolved =
      sudokuGrid.length === 4 &&
      sudokuGrid.every((row, r) => row.every((val, c) => val === solution[r][c]));

    const cycleCell = (r: number, c: number) => {
      if (initial[r][c] !== 0) return;
      const next = sudokuGrid.map((row) => [...row]);
      next[r][c] = (next[r][c] % 4) + 1;
      setSudokuGrid(next);
      playTone(440 + next[r][c] * 60, 40, 'sine');

      const nowSolved = next.every((row, ri) =>
        row.every((val, ci) => val === solution[ri][ci])
      );
      if (nowSolved && widgetPayload.unlockedCode) {
        onUpdateAnswer(widgetPayload.unlockedCode);
      }
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold">
            // 4x4 TACTICAL ZIPFELKRÖTENFROSCH SUDOKU
          </span>
          <button
            type="button"
            onClick={() => setSudokuSymbolMode(!sudokuSymbolMode)}
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-mono-classified text-amber-300 cursor-pointer"
          >
            {sudokuSymbolMode ? 'Switch to Numbers Only' : 'Switch to Frog Relics'}
          </button>
        </div>

        <p className="text-xs text-[#9ca38f] font-mono-classified">
          Click any editable cell to cycle through the 4 Syndicate Relics (1:🕶️ Shades, 2:🚬 Cigar,
          3:🍺 Bierpul, 4:⚽ Gold Football). Every row, column, and 2x2 box must contain all 4!
        </p>

        <div className="mx-auto max-w-xs grid grid-cols-4 gap-2 p-3 rounded-2xl border border-[#283826] bg-[#070a07]">
          {sudokuGrid.map((row, r) =>
            row.map((val, c) => {
              const isLocked = initial[r][c] !== 0;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => cycleCell(r, c)}
                  className={`h-14 rounded-xl font-mono-classified text-sm font-bold flex items-center justify-center transition ${
                    isLocked
                      ? 'border border-[#263524] bg-[#111711] text-[#8d9683] cursor-not-allowed'
                      : val > 0
                      ? 'border-2 border-amber-400 bg-amber-500/20 text-white cursor-pointer'
                      : 'border border-dashed border-amber-500/40 bg-[#131c13] text-amber-400/50 hover:border-amber-400 cursor-pointer'
                  }`}
                >
                  {val > 0 ? FROG_SYMBOLS[val] : '?'}
                </button>
              );
            })
          )}
        </div>

        {isSudokuSolved && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-center font-mono-classified text-xs text-emerald-300 font-bold">
            ✓ SUDOKU MATRIX SOLVED! Decryption key [{widgetPayload.unlockedCode}] loaded into answer
            terminal!
          </div>
        )}
      </div>
    );
  }

  if (wType === 'Hidden Message' && Array.isArray(widgetPayload.uvHotspots)) {
    const hotspots: Array<{ id: number; x: number; y: number; text: string }> =
      widgetPayload.uvHotspots;

    const handleMove = (clientX: number, clientY: number, rect: DOMRect) => {
      const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      setUvPos({ x, y });

      hotspots.forEach((h) => {
        const dist = Math.hypot(h.x - x, h.y - y);
        if (dist < 14 && !uvFoundIds.includes(h.id)) {
          setUvFoundIds((prev) => {
            const next = [...prev, h.id];
            if (next.length === hotspots.length && widgetPayload.fullSecret) {
              onUpdateAnswer(widgetPayload.fullSecret);
            }
            return next;
          });
          playTone(740, 60, 'sine');
        }
      });
    };

    return (
      <div className="rounded-2xl border border-purple-500/50 bg-[#0b0a10] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-purple-300 font-bold flex items-center gap-2">
            <Eye className="w-4 h-4 text-purple-400" />
            <span>// UV BLACKLIGHT INVISIBLE INK SCANNER</span>
          </span>
          <span className="text-xs font-mono-classified text-purple-300">
            UV FRAGMENTS ILLUMINATED: {uvFoundIds.length} / {hotspots.length}
          </span>
        </div>

        <div
          onMouseMove={(e) =>
            handleMove(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
          }
          onTouchMove={(e) => {
            const t = e.touches[0];
            if (t) handleMove(t.clientX, t.clientY, e.currentTarget.getBoundingClientRect());
          }}
          className="relative h-60 w-full rounded-xl border border-purple-500/40 bg-[#07060b] p-6 overflow-hidden cursor-crosshair select-none"
        >
          <p className="font-mono-classified text-xs text-[#3b3948] leading-relaxed">
            {widgetPayload.coverText}
          </p>

          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full"
            style={{
              left: `${uvPos.x}%`,
              top: `${uvPos.y}%`,
              background:
                'radial-gradient(circle, rgba(168,85,247,0.38) 0%, rgba(56,189,248,0.18) 45%, transparent 72%)',
              boxShadow: '0 0 40px rgba(168,85,247,0.25)',
            }}
          />

          {hotspots.map((h) => {
            const dist = Math.hypot(h.x - uvPos.x, h.y - uvPos.y);
            const visible = dist < 18 || uvFoundIds.includes(h.id);
            return (
              <div
                key={h.id}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2.5 py-1 font-mono-classified text-sm font-extrabold transition-opacity duration-200 ${
                  visible
                    ? 'opacity-100 border-cyan-400/60 bg-purple-950/80 text-cyan-300 shadow-[0_0_20px_#22d3ee]'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                {h.text}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (wType === 'Spot the Difference' && Array.isArray(widgetPayload.hotspots)) {
    const hotspots: Array<{
      id: number;
      x: number;
      y: number;
      radius: number;
      label: string;
      fragment: string;
    }> = widgetPayload.hotspots;

    const handleSpotClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      hotspots.forEach((h) => {
        const dist = Math.hypot(h.x - x, h.y - y);
        if (dist <= h.radius + 4 && !foundAnomalies.includes(h.id)) {
          setFoundAnomalies((prev) => {
            const next = [...prev, h.id];
            if (next.length === hotspots.length && widgetPayload.fullSecret) {
              onUpdateAnswer(widgetPayload.fullSecret);
            }
            return next;
          });
          playTone(820, 80, 'sine');
        }
      });
    };

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-amber-400" />
            <span>// DUAL-FEED SURVEILLANCE ANOMALY SCANNER (SPOT THE DIFFERENCE)</span>
          </span>
          <span className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-mono-classified font-bold text-amber-300">
            ANOMALIES SPOTTED: {foundAnomalies.length} / {hotspots.length}
          </span>
        </div>

        <p className="text-xs font-mono-classified text-[#9ca38f]">
          Compare the Original Reference Feed (Left) with the Altered Intercept Feed (Right). Click
          on the {hotspots.length} anomalies on the RIGHT image to extract the secret code!
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#263624] bg-black/60 p-2">
            <span className="block text-[10px] font-mono-classified uppercase text-[#9ca38f] mb-1.5">
              FEED A // ORIGINAL BASELINE
            </span>
            <div className="relative overflow-hidden rounded-lg">
              <img
                src="/assets/frog-hero.jpg"
                alt="Baseline Feed"
                className="w-full h-56 object-cover select-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/40 bg-black/60 p-2">
            <span className="block text-[10px] font-mono-classified uppercase text-amber-400 mb-1.5">
              FEED B // ALTERED INTERCEPT (CLICK ANOMALIES HERE)
            </span>
            <div
              onClick={handleSpotClick}
              className="relative overflow-hidden rounded-lg cursor-crosshair"
            >
              <img
                src="/assets/frog-hero.jpg"
                alt="Altered Feed"
                className="w-full h-56 object-cover select-none"
              />
              {hotspots.map((h) => {
                const isFound = foundAnomalies.includes(h.id);
                return (
                  <div
                    key={h.id}
                    style={{ left: `${h.x}%`, top: `${h.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all ${
                      isFound
                        ? 'w-11 h-11 border-2 border-emerald-400 bg-emerald-500/30 flex items-center justify-center shadow-[0_0_15px_#10b981]'
                        : 'w-5 h-5 bg-amber-400/35 border border-orange-500/50 hover:scale-125'
                    }`}
                  >
                    {isFound && (
                      <span className="font-mono-classified text-xs font-extrabold text-white">
                        {h.fragment}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (wType === 'Polybius Square' && Array.isArray(widgetPayload.coordinates)) {
    const grid = [
      ['A', 'B', 'C', 'D', 'E'],
      ['F', 'G', 'H', 'I', 'K'],
      ['L', 'M', 'N', 'O', 'P'],
      ['Q', 'R', 'S', 'T', 'U'],
      ['V', 'W', 'X', 'Y', 'Z'],
    ];

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold block">
          // INTERCEPTED POLYBIUS COORDINATE PAIRS (ROW, COLUMN)
        </span>

        {/* Raw Coordinates Always Shown */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#253423] bg-[#080b08] p-4">
          <span className="text-xs font-mono-classified text-[#9ca38f] mr-2">
            COORDINATE PAIRS:
          </span>
          {widgetPayload.coordinates.map((coord: string, idx: number) => (
            <span
              key={idx}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono-classified text-base font-bold text-amber-300"
            >
              {coord}
            </span>
          ))}
        </div>

        {/* Interactive 5x5 Polybius Grid Helper (Gated) */}
        <DecryptionHelperGate
          helperTitle="5x5 Polybius Square Coordinate Matrix"
          mode={helperMode}
          reqAttempts={reqAttempts}
          reqMinutes={reqMinutes}
          failedAttempts={failedAttempts}
          elapsedSeconds={elapsedSeconds}
          isSolved={isSolved}
          isOpen={helperOpen}
          onToggleOpen={() => setHelperOpen(!helperOpen)}
        >
          <div className="mx-auto max-w-sm overflow-hidden rounded-xl border border-[#283826] bg-[#090d09] p-3">
            <div className="grid grid-cols-6 gap-1.5 font-mono-classified text-xs text-center">
              <div className="py-1.5 text-[#6f7866]">R\C</div>
              {[1, 2, 3, 4, 5].map((col) => (
                <div key={col} className="py-1.5 font-bold text-amber-400">
                  C{col}
                </div>
              ))}

              {grid.map((rowChars, rIdx) => (
                <React.Fragment key={rIdx}>
                  <div className="flex items-center justify-center font-bold text-amber-400">
                    R{rIdx + 1}
                  </div>
                  {rowChars.map((ch, cIdx) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        onUpdateAnswer(currentAnswer + ch);
                        playTone(420 + (rIdx * 5 + cIdx) * 15, 35, 'sine');
                      }}
                      className="rounded-lg border border-[#263524] bg-[#131b13] py-2 font-bold text-white hover:border-amber-400 hover:bg-amber-500/20 cursor-pointer"
                    >
                      {ch}
                      <span className="block text-[9px] text-[#7c8572]">
                        {rIdx + 1}
                        {cIdx + 1}
                      </span>
                    </button>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
        </DecryptionHelperGate>
      </div>
    );
  }

  if (wType === 'Frequency Tuner') {
    const targetF = widgetPayload.targetFreq || 4;
    const targetA = widgetPayload.targetAmp || 38;
    const targetP = widgetPayload.targetPhase || 90;
    const isLocked =
      userFreq === targetF &&
      Math.abs(userAmp - targetA) <= 3 &&
      Math.abs(userPhase - targetP) <= 15;

    return (
      <div className="rounded-2xl border border-amber-500/40 bg-[#0c130c] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono-classified uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>// TACTICAL OSCILLOSCOPE WAVE TUNER</span>
          </span>
          <span
            className={`rounded-lg px-2.5 py-0.5 text-xs font-mono-classified font-bold ${
              isLocked
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {isLocked ? '✓ SIGNAL LOCKED' : 'ALIGN EMERALD WAVE TO AMBER CARRIER'}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={560}
          height={140}
          className="w-full h-36 rounded-xl border border-[#263624] bg-[#060906]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono-classified text-xs">
          <div>
            <label className="block text-[#9ca38f] mb-1">FREQUENCY: {userFreq} Hz</label>
            <input
              type="range"
              min={1}
              max={8}
              step={1}
              value={userFreq}
              onChange={(e) => setUserFreq(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>
          <div>
            <label className="block text-[#9ca38f] mb-1">AMPLITUDE: {userAmp} dB</label>
            <input
              type="range"
              min={10}
              max={55}
              step={1}
              value={userAmp}
              onChange={(e) => setUserAmp(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>
          <div>
            <label className="block text-[#9ca38f] mb-1">PHASE SHIFT: {userPhase}°</label>
            <input
              type="range"
              min={0}
              max={180}
              step={15}
              value={userPhase}
              onChange={(e) => setUserPhase(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
};
