export type HelperUnlockMode =
  | 'disabled'
  | 'immediate'
  | 'after_attempts'
  | 'after_time'
  | 'after_attempts_or_time';

export interface WidgetConfig {
  // General source text to encode (defaults to primary accepted answer if omitted)
  cipherSourceText?: string;
  // Decryption Helper Gating
  helperUnlockMode?: HelperUnlockMode;
  helperUnlockAttempts?: number;
  helperUnlockMinutes?: number;
  // Morse Code options
  morseAudio?: boolean;
  morseLight?: boolean;
  morseVisualDots?: boolean;
  // Caesar Cipher options
  caesarShift?: number;
  // Cryptex options
  cryptexWheels?: number;
  // Music Note Cipher options
  musicShowSheetNotes?: 'hidden' | 'helper' | 'always';
  musicShowKeyNotes?: 'hidden' | 'helper' | 'always';
  musicAvailableLetters?: string;
  musicNumberCount?: number;
  // Hidden Message (UV Light) options
  uvCoverText?: string;
  // Sudoku options
  sudokuSize?: 4 | 6;
  // Spot the difference options
  differenceCount?: number;
}

const MORSE_MAP: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

// Geometric description of each Pigpen symbol A-Z so no plaintext letter is sent in DOM
export interface PigpenShape {
  kind: 'grid' | 'x' | 'space';
  // For 'grid': which borders are drawn (top, right, bottom, left)
  borders?: Array<'top' | 'right' | 'bottom' | 'left'>;
  // For 'x': which V-wedge direction ('v-down' | 'v-right' | 'v-left' | 'v-up')
  wedge?: 'v-down' | 'v-right' | 'v-left' | 'v-up';
  dot?: boolean;
}

const PIGPEN_SHAPES: Record<string, PigpenShape> = {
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

// Music note mapping A-Z -> distinct notes with staff position & frequency
export interface EncodedMusicNote {
  stepIndex: number;
  freqHz: number;
  staffY: number; // SVG Y position on staff
  sharp: boolean;
  stemUp: boolean;
  noteLabel: string;
}

export interface AvailableMusicLetter {
  letter: string;
  freqHz: number;
  noteLabel: string;
}

const CHROMATIC_NOTES: Array<{ label: string; freq: number; diatonicStep: number; sharp: boolean }> = [
  { label: 'C4', freq: 261.63, diatonicStep: 0, sharp: false },
  { label: 'C#4', freq: 277.18, diatonicStep: 0, sharp: true },
  { label: 'D4', freq: 293.66, diatonicStep: 1, sharp: false },
  { label: 'D#4', freq: 311.13, diatonicStep: 1, sharp: true },
  { label: 'E4', freq: 329.63, diatonicStep: 2, sharp: false },
  { label: 'F4', freq: 349.23, diatonicStep: 3, sharp: false },
  { label: 'F#4', freq: 369.99, diatonicStep: 3, sharp: true },
  { label: 'G4', freq: 392.0, diatonicStep: 4, sharp: false },
  { label: 'G#4', freq: 415.3, diatonicStep: 4, sharp: true },
  { label: 'A4', freq: 440.0, diatonicStep: 5, sharp: false },
  { label: 'A#4', freq: 466.16, diatonicStep: 5, sharp: true },
  { label: 'B4', freq: 493.88, diatonicStep: 6, sharp: false },
  { label: 'C5', freq: 523.25, diatonicStep: 7, sharp: false },
  { label: 'C#5', freq: 554.37, diatonicStep: 7, sharp: true },
  { label: 'D5', freq: 587.33, diatonicStep: 8, sharp: false },
  { label: 'D#5', freq: 622.25, diatonicStep: 8, sharp: true },
  { label: 'E5', freq: 659.25, diatonicStep: 9, sharp: false },
  { label: 'F5', freq: 698.46, diatonicStep: 10, sharp: false },
  { label: 'F#5', freq: 739.99, diatonicStep: 10, sharp: true },
  { label: 'G5', freq: 783.99, diatonicStep: 11, sharp: false },
  { label: 'G#5', freq: 830.61, diatonicStep: 11, sharp: true },
  { label: 'A5', freq: 880.0, diatonicStep: 12, sharp: false },
  { label: 'A#5', freq: 932.33, diatonicStep: 12, sharp: true },
  { label: 'B5', freq: 987.77, diatonicStep: 13, sharp: false },
  { label: 'C6', freq: 1046.5, diatonicStep: 14, sharp: false },
  { label: 'C#6', freq: 1108.73, diatonicStep: 14, sharp: true },
];

// Natural (white-key) notes C4..C6 for smaller letter pools (<= 15 letters) so pitches are super distinct by ear
const NATURAL_NOTES = CHROMATIC_NOTES.filter((n) => !n.sharp);

// Deterministic shuffle using puzzleId seed so scrambled tiles don't change on every refresh
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed || 1337;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  // Ensure it's not accidentally identical to original
  if (copy.length > 1 && copy.every((val, idx) => val === arr[idx])) {
    const tmp = copy[0];
    copy[0] = copy[copy.length - 1];
    copy[copy.length - 1] = tmp;
  }
  return copy;
}

export function buildSafeWidgetPayload(
  puzzleId: number,
  puzzleType: string,
  primaryAnswerRaw: string,
  widgetConfigRaw: string
): Record<string, any> {
  let config: WidgetConfig = {};
  try {
    config = JSON.parse(widgetConfigRaw || '{}') || {};
  } catch {
    config = {};
  }

  const sourceText = String(config.cipherSourceText || primaryAnswerRaw || 'ZIPFEL')
    .trim()
    .toUpperCase();

  const helperRules = {
    helperUnlockMode: config.helperUnlockMode || 'after_attempts_or_time',
    helperUnlockAttempts: Math.max(1, Number(config.helperUnlockAttempts) || 3),
    helperUnlockMinutes: Math.max(1, Number(config.helperUnlockMinutes) || 5),
  };

  const attachHelperRules = (payload: Record<string, any>) => ({
    ...payload,
    ...helperRules,
  });

  switch (puzzleType) {
    case 'Anagram': {
      const words = sourceText.split(/\s+/).filter(Boolean);
      const lettersOnly = words.join('').split('');
      const scrambled = seededShuffle(lettersOnly, puzzleId + 42);
      return attachHelperRules({
        widgetType: 'Anagram',
        tiles: scrambled,
        wordLengths: words.map((w) => w.length),
        totalLength: lettersOnly.length,
      });
    }

    case 'Cryptogram': {
      // Monoalphabetic substitution cipher
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const shuffledAlphabet = seededShuffle(alphabet, puzzleId * 97 + 11);
      // Avoid self-mapping where possible
      for (let i = 0; i < 26; i++) {
        if (shuffledAlphabet[i] === alphabet[i]) {
          const swapIdx = (i + 1) % 26;
          const t = shuffledAlphabet[i];
          shuffledAlphabet[i] = shuffledAlphabet[swapIdx];
          shuffledAlphabet[swapIdx] = t;
        }
      }
      const encMap: Record<string, string> = {};
      alphabet.forEach((ch, idx) => {
        encMap[ch] = shuffledAlphabet[idx];
      });

      const encryptedText = sourceText
        .split('')
        .map((ch) => (encMap[ch] ? encMap[ch] : ch))
        .join('');

      return attachHelperRules({
        widgetType: 'Cryptogram',
        encryptedText,
      });
    }

    case 'Caesar Cipher': {
      const shift = Math.max(1, Math.min(25, Number(config.caesarShift) || 13));
      const ciphertext = sourceText
        .split('')
        .map((ch) => {
          const code = ch.charCodeAt(0);
          if (code >= 65 && code <= 90) {
            return String.fromCharCode(((code - 65 + shift) % 26) + 65);
          }
          return ch;
        })
        .join('');

      return attachHelperRules({
        widgetType: 'Caesar Cipher',
        ciphertext,
      });
    }

    case 'Pigpen Cipher': {
      const shapes: PigpenShape[] = sourceText.split('').map((ch) => {
        if (PIGPEN_SHAPES[ch]) return PIGPEN_SHAPES[ch];
        return { kind: 'space' };
      });
      return attachHelperRules({
        widgetType: 'Pigpen Cipher',
        shapes,
      });
    }

    case 'Morse Code': {
      const words = sourceText.split(/\s+/).filter(Boolean);
      const morseWords: string[][] = words.map((w) =>
        w
          .split('')
          .map((ch) => MORSE_MAP[ch] || '')
          .filter(Boolean)
      );

      const audio = config.morseAudio !== false;
      const light = config.morseLight !== false;
      const visualDots = config.morseVisualDots !== false;

      return attachHelperRules({
        widgetType: 'Morse Code',
        morseWords,
        modes: {
          audio,
          light,
          visualDots,
        },
      });
    }

    case 'Binary': {
      const cleanChars = sourceText.replace(/\s+/g, ' ').split('');
      const binaryBytes = cleanChars.map((ch) =>
        ch.charCodeAt(0).toString(2).padStart(8, '0')
      );
      return attachHelperRules({
        widgetType: 'Binary',
        binaryBytes,
      });
    }

    case 'Letter to Music Note Cipher': {
      const rawCustomPool = String(config.musicAvailableLetters || '')
        .toUpperCase()
        .replace(/[^A-Z]/g, '');

      const answerLetters = sourceText.replace(/[^A-Z]/g, '').split('');
      let poolLetters: string[];

      if (rawCustomPool.length > 0) {
        // Combine custom configured letters + any required answer letters so the puzzle is always solvable
        const combined = new Set([...rawCustomPool.split(''), ...answerLetters]);
        poolLetters = Array.from(combined).sort();
      } else {
        poolLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      }

      // Select note scale based on pool size so smaller letter pools have wide, easily distinguishable pitch steps
      const useNaturalScale = poolLetters.length <= NATURAL_NOTES.length;
      const letterNoteMap = new Map<string, EncodedMusicNote>();
      const availableLetters: AvailableMusicLetter[] = [];

      poolLetters.forEach((letter, idx) => {
        let noteDef;
        if (useNaturalScale) {
          // If 5 or fewer letters, spread across major triad/pentatonic steps (0, 2, 4, 6, 7...) for even wider ear separation
          const naturalIdx =
            poolLetters.length <= 5 ? Math.min(NATURAL_NOTES.length - 1, idx * 2) : idx;
          noteDef = NATURAL_NOTES[naturalIdx] || NATURAL_NOTES[idx];
        } else {
          noteDef = CHROMATIC_NOTES[idx] || CHROMATIC_NOTES[CHROMATIC_NOTES.length - 1];
        }

        const staffY = 115 - noteDef.diatonicStep * 6.5;
        const encoded: EncodedMusicNote = {
          stepIndex: idx,
          freqHz: noteDef.freq,
          staffY,
          sharp: noteDef.sharp,
          stemUp: noteDef.diatonicStep < 6,
          noteLabel: noteDef.label,
        };
        letterNoteMap.set(letter, encoded);
        availableLetters.push({
          letter,
          freqHz: noteDef.freq,
          noteLabel: noteDef.label,
        });
      });

      const notes: Array<EncodedMusicNote | { isSpace: true }> = sourceText
        .split('')
        .map((ch) => {
          const mapped = letterNoteMap.get(ch);
          if (mapped) return mapped;
          return { isSpace: true };
        });

      return attachHelperRules({
        widgetType: 'Letter to Music Note Cipher',
        notes,
        availableLetters,
        musicShowSheetNotes: config.musicShowSheetNotes || 'hidden',
        musicShowKeyNotes: config.musicShowKeyNotes || 'hidden',
      });
    }

    case 'Number to Music Note Cipher': {
      const answerDigits = sourceText
        .replace(/[^0-9]/g, '')
        .split('')
        .map(Number);
      const maxDigitInAnswer = answerDigits.length > 0 ? Math.max(...answerDigits) : 3;
      const requestedCount = Math.max(2, Math.min(26, Number(config.musicNumberCount) || 10));
      // Ensure count covers the highest digit in the answer (starting from 0 upwards)
      const finalCount = Math.max(requestedCount, maxDigitInAnswer + 1);

      const poolNumbers = Array.from({ length: finalCount }, (_, i) => String(i));
      const useNaturalScale = poolNumbers.length <= NATURAL_NOTES.length;
      const numberNoteMap = new Map<string, EncodedMusicNote>();
      const availableLetters: AvailableMusicLetter[] = [];

      poolNumbers.forEach((numStr, idx) => {
        let noteDef;
        if (useNaturalScale) {
          const naturalIdx =
            poolNumbers.length <= 5 ? Math.min(NATURAL_NOTES.length - 1, idx * 2) : idx;
          noteDef = NATURAL_NOTES[naturalIdx] || NATURAL_NOTES[idx];
        } else {
          noteDef = CHROMATIC_NOTES[idx] || CHROMATIC_NOTES[CHROMATIC_NOTES.length - 1];
        }

        const staffY = 115 - noteDef.diatonicStep * 6.5;
        const encoded: EncodedMusicNote = {
          stepIndex: idx,
          freqHz: noteDef.freq,
          staffY,
          sharp: noteDef.sharp,
          stemUp: noteDef.diatonicStep < 6,
          noteLabel: noteDef.label,
        };
        numberNoteMap.set(numStr, encoded);
        availableLetters.push({
          letter: numStr,
          freqHz: noteDef.freq,
          noteLabel: noteDef.label,
        });
      });

      const digitSource = answerDigits.length > 0 ? sourceText : '2031';
      const notes: Array<EncodedMusicNote | { isSpace: true }> = digitSource
        .split('')
        .map((ch) => {
          const mapped = numberNoteMap.get(ch);
          if (mapped) return mapped;
          return { isSpace: true };
        });

      return attachHelperRules({
        widgetType: 'Number to Music Note Cipher',
        notes,
        availableLetters,
        musicShowSheetNotes: config.musicShowSheetNotes || 'hidden',
        musicShowKeyNotes: config.musicShowKeyNotes || 'hidden',
      });
    }

    case 'Polybius Square': {
      // 5x5 Polybius Grid (I/J combined)
      const polyAlphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
      const coords: string[] = sourceText.split('').map((ch) => {
        const norm = ch === 'J' ? 'I' : ch;
        const idx = polyAlphabet.indexOf(norm);
        if (idx === -1) return ' ';
        const row = Math.floor(idx / 5) + 1;
        const col = (idx % 5) + 1;
        return `${row}${col}`;
      });
      return attachHelperRules({
        widgetType: 'Polybius Square',
        coordinates: coords,
      });
    }

    case 'Cryptex': {
      const cleanWord = sourceText.replace(/[^A-Z0-9]/g, '');
      const wheelCount = Number(config.cryptexWheels) || Math.max(3, Math.min(10, cleanWord.length || 5));
      const isNumeric = /^[0-9]+$/.test(cleanWord);
      return {
        widgetType: 'Cryptex',
        wheelCount,
        charset: isNumeric ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      };
    }

    case 'Numerical Puzzle': {
      const cleanNum = sourceText.replace(/\s+/g, '');
      return {
        widgetType: 'Numerical Puzzle',
        expectedLength: cleanNum.length || 4,
      };
    }

    case 'Sudoku': {
      // 4x4 Tactical Frog/Number Sudoku where completing the board verifies mastery & reveals the secret answer!
      // Solution:
      // 1 2 3 4
      // 3 4 1 2
      // 2 1 4 3
      // 4 3 2 1
      return {
        widgetType: 'Sudoku',
        size: 4,
        initialGrid: [
          [1, 0, 3, 0],
          [0, 4, 0, 2],
          [2, 0, 4, 0],
          [0, 3, 0, 1],
        ],
        solutionGrid: [
          [1, 2, 3, 4],
          [3, 4, 1, 2],
          [2, 1, 4, 3],
          [4, 3, 2, 1],
        ],
        vaultPositions: [
          [0, 1], // 2
          [1, 0], // 3
          [2, 1], // 1
          [3, 0], // 4
        ],
        unlockedCode: sourceText,
      };
    }

    case 'Hidden Message': {
      // Split the secret answer into 3 UV fragments hidden at coordinates on the blacklight canvas
      const len = sourceText.length;
      const p1 = Math.ceil(len / 3);
      const p2 = Math.ceil((len * 2) / 3);
      const frag1 = sourceText.slice(0, p1);
      const frag2 = sourceText.slice(p1, p2);
      const frag3 = sourceText.slice(p2);

      return {
        widgetType: 'Hidden Message',
        coverText:
          config.uvCoverText ||
          'SYNDICATE DECLASSIFIED MEMORANDUM // SUBJECT: ROUTINE SUPPLY INVENTORY. NOTHING OF INTEREST REPORTED IN SECTOR 7.',
        uvHotspots: [
          { id: 1, x: 22, y: 32, text: `[1/3]: ${frag1}` },
          { id: 2, x: 74, y: 48, text: `[2/3]: ${frag2 || '•'}` },
          { id: 3, x: 45, y: 78, text: `[3/3]: ${frag3 || '•'}` },
        ],
        fullSecret: sourceText,
      };
    }

    case 'Spot the Difference': {
      // Divide secret answer across 4 tactical anomalies on the surveillance feed
      const chars = sourceText.split('');
      const hotspots = [
        {
          id: 1,
          x: 28,
          y: 26,
          radius: 9,
          label: 'Wayfarer Lens Reflection Anomaly',
          fragment: chars.slice(0, Math.ceil(chars.length / 4)).join(''),
        },
        {
          id: 2,
          x: 64,
          y: 34,
          radius: 9,
          label: 'Cigar Ember Thermal Spike',
          fragment: chars
            .slice(Math.ceil(chars.length / 4), Math.ceil(chars.length / 2))
            .join(''),
        },
        {
          id: 3,
          x: 52,
          y: 62,
          radius: 9,
          label: 'Golden Football Medallion Inscription',
          fragment: chars
            .slice(Math.ceil(chars.length / 2), Math.ceil((chars.length * 3) / 4))
            .join(''),
        },
        {
          id: 4,
          x: 34,
          y: 56,
          radius: 9,
          label: 'Bierpul Foam Crest Marker',
          fragment: chars.slice(Math.ceil((chars.length * 3) / 4)).join(''),
        },
      ];
      return {
        widgetType: 'Spot the Difference',
        hotspots,
        fullSecret: sourceText,
      };
    }

    case 'Frequency Tuner': {
      return {
        widgetType: 'Frequency Tuner',
        targetFreq: 4,
        targetAmp: 38,
        targetPhase: 90,
        unlockedCode: sourceText,
      };
    }

    default:
      return {
        widgetType: 'Standard',
      };
  }
}
