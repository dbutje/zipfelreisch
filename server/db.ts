import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { hashPassword } from './auth.ts';

dotenv.config();

const dbPath = path.resolve(process.cwd(), process.env.DB_PATH || './data/mystery.sqlite');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(dbPath);

// Enable WAL mode and foreign keys for concurrency & integrity
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function tryAddColumn(table: string, columnDef: string): void {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${columnDef};`);
  } catch {
    // Column already exists
  }
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'operative',
      avatar_badge TEXT NOT NULL DEFAULT 'toad-operative',
      preview_mode INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_active_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      unlock_mode TEXT NOT NULL DEFAULT 'both',
      unlock_scope TEXT NOT NULL DEFAULT 'individual',
      password_hash TEXT NOT NULL DEFAULT '',
      password_plain_hint TEXT NOT NULL DEFAULT '',
      assigned_user_ids_json TEXT NOT NULL DEFAULT '[]',
      consensus_keys_json TEXT NOT NULL DEFAULT '[]',
      content TEXT NOT NULL DEFAULT '',
      additional_clues_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '',
      images_json TEXT NOT NULL DEFAULT '[]',
      video_url TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      is_globally_unlocked INTEGER NOT NULL DEFAULT 0,
      first_unlocked_by_user_id INTEGER,
      first_unlocked_by_name TEXT,
      first_unlocked_at TEXT,
      first_unlock_method TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS puzzles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      puzzle_type TEXT NOT NULL DEFAULT 'Riddle',
      difficulty TEXT NOT NULL DEFAULT 'Level 2 // Field Operative',
      description TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      accepted_answers_json TEXT NOT NULL DEFAULT '[]',
      hints_json TEXT NOT NULL DEFAULT '[]',
      hint_unlock_mode TEXT NOT NULL DEFAULT 'immediate',
      hint_attempts_threshold INTEGER NOT NULL DEFAULT 2,
      success_message TEXT NOT NULL DEFAULT 'ACCESS GRANTED. Decryption verified.',
      explanation TEXT NOT NULL DEFAULT '',
      next_clue_text TEXT NOT NULL DEFAULT '',
      unlocks_section_id INTEGER,
      section_id INTEGER,
      requires_section_id INTEGER,
      assigned_user_ids_json TEXT NOT NULL DEFAULT '[]',
      widget_config_json TEXT NOT NULL DEFAULT '{}',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      first_solved_by_user_id INTEGER,
      first_solved_by_name TEXT,
      first_solved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_puzzle_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      puzzle_id INTEGER NOT NULL,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      is_solved INTEGER NOT NULL DEFAULT 0,
      solved_at TEXT,
      last_attempt_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, puzzle_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (puzzle_id) REFERENCES puzzles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_section_unlocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      section_id INTEGER NOT NULL,
      unlock_method TEXT NOT NULL DEFAULT 'Passcode',
      unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, section_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      username TEXT NOT NULL,
      event_type TEXT NOT NULL,
      target_id INTEGER,
      target_title TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      is_first_blood INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe schema migrations for existing databases
  tryAddColumn('sections', "assigned_user_ids_json TEXT NOT NULL DEFAULT '[]'");
  tryAddColumn('sections', "consensus_keys_json TEXT NOT NULL DEFAULT '[]'");
  tryAddColumn('sections', "visibility_mode TEXT NOT NULL DEFAULT 'always_visible'");
  tryAddColumn('sections', 'visible_after_section_id INTEGER');
  tryAddColumn('sections', 'visible_after_puzzle_id INTEGER');
  tryAddColumn('sections', "reveal_scope TEXT NOT NULL DEFAULT 'global'");
  tryAddColumn('puzzles', "assigned_user_ids_json TEXT NOT NULL DEFAULT '[]'");
  tryAddColumn('puzzles', 'requires_section_id INTEGER');
  tryAddColumn('puzzles', "widget_config_json TEXT NOT NULL DEFAULT '{}'");
  tryAddColumn('puzzles', 'is_hidden_initially INTEGER NOT NULL DEFAULT 0');
  tryAddColumn('puzzles', 'visible_after_section_id INTEGER');
  tryAddColumn('puzzles', "reveals_section_ids_json TEXT NOT NULL DEFAULT '[]'");
  tryAddColumn('puzzles', "reveals_puzzle_ids_json TEXT NOT NULL DEFAULT '[]'");
  tryAddColumn('user_puzzle_progress', 'first_opened_at TEXT');

  // Normalize any legacy 'participant' role to 'operative'
  db.exec("UPDATE users SET role = 'operative' WHERE role = 'participant';");

  seedInitialDataIfNeeded();

  // Ensure demo Protocol 02 is embedded in Dossier 02 and Protocol 03 is embedded in Dossier 03 if not yet assigned
  try {
    const sec2Row = db
      .prepare("SELECT id FROM sections WHERE title LIKE 'Dossier 02:%'")
      .get() as { id: number } | undefined;
    const sec3Row = db
      .prepare("SELECT id FROM sections WHERE title LIKE 'Dossier 03:%'")
      .get() as { id: number } | undefined;
    if (sec2Row) {
      db.prepare(
        "UPDATE puzzles SET section_id = ? WHERE title LIKE 'Protocol 02:%' AND section_id IS NULL"
      ).run(sec2Row.id);
    }
    if (sec3Row) {
      db.prepare(
        "UPDATE puzzles SET section_id = ? WHERE title LIKE 'Protocol 03:%' AND section_id IS NULL"
      ).run(sec3Row.id);
    }
  } catch {
    // Ignore if demo rows were renamed/deleted
  }
}

function seedInitialDataIfNeeded(): void {
  const existingSettings = db.prepare('SELECT COUNT(*) as count FROM site_settings').get() as { count: number };
  if (existingSettings.count === 0) {
    const defaultSettings: Record<string, string> = {
      site_title: 'OPERATION: UNKNOWN',
      site_codename: 'SYNDICATE ZIPFELKRÖTENFROSCH',
      intro_message:
        'An assignment has been prepared. Your objective is to uncover the destination. Information is classified. Access must be earned.',
      mission_briefing_subtext:
        'By order of Der Zipfelkrötenfrosch: Only operatives who crack the encrypted protocols will receive the rendezvous coordinates, packing dossier, and departure schedule.',
      mission_status_label: 'ACTIVE INVESTIGATION // PHASE I',
      countdown_enabled: 'false',
      countdown_date: '',
      countdown_heading: 'TIME UNTIL DEPARTURE',
      countdown_completed_message: 'THE OPERATION HAS COMMENCED. RENDEZVOUS AT DESIGNATED COORDINATES.',
      visual_theme: 'zipfel_syndicate',
      group_invite_code: process.env.GROUP_INVITE_CODE || 'ZIPFEL2026',
      show_demo_credentials: 'true',
      footer_text: 'CLASSIFIED TERMINAL // DIRECTORATE OF DER ZIPFELKRÖTENFROSCH // UNAUTHORIZED ACCESS PROHIBITED',
    };

    const insertSetting = db.prepare('INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(defaultSettings)) {
      insertSetting.run(key, value);
    }
  }

  // Ensure Admin and Demo Friends exist
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const adminUser = process.env.ADMIN_USERNAME || 'Director';
    const adminPass = process.env.ADMIN_PASSWORD || 'zipfel-admin';

    db.prepare(
      'INSERT INTO users (username, password_hash, role, avatar_badge) VALUES (?, ?, ?, ?)'
    ).run(adminUser, hashPassword(adminPass), 'admin', 'golden-toad-director');

    db.prepare(
      'INSERT INTO users (username, password_hash, role, avatar_badge) VALUES (?, ?, ?, ?)'
    ).run('AgentKroete', hashPassword('zipfel123'), 'operative', 'cigar-specialist');

    db.prepare(
      'INSERT INTO users (username, password_hash, role, avatar_badge) VALUES (?, ?, ?, ?)'
    ).run('AgentLukas', hashPassword('zipfel123'), 'operative', 'golden-chain');
  } else {
    // Ensure AgentLukas exists for testing multi-user consensus & personalized puzzles
    const lukas = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').get('AgentLukas');
    if (!lukas) {
      db.prepare(
        'INSERT INTO users (username, password_hash, role, avatar_badge) VALUES (?, ?, ?, ?)'
      ).run('AgentLukas', hashPassword('zipfel123'), 'operative', 'golden-chain');
    }
  }

  const kroeteUser = db
    .prepare('SELECT id, username FROM users WHERE username = ? COLLATE NOCASE')
    .get('AgentKroete') as { id: number; username: string } | undefined;
  const lukasUser = db
    .prepare('SELECT id, username FROM users WHERE username = ? COLLATE NOCASE')
    .get('AgentLukas') as { id: number; username: string } | undefined;

  // Seed Sections and Puzzles if sections table is empty
  const sectionCount = db.prepare('SELECT COUNT(*) as count FROM sections').get() as { count: number };
  if (sectionCount.count === 0) {
    const insertSection = db.prepare(`
      INSERT INTO sections (
        title, subtitle, description, unlock_mode, unlock_scope,
        password_hash, password_plain_hint, assigned_user_ids_json, consensus_keys_json,
        content, additional_clues_json,
        image_url, images_json, video_url, attachments_json,
        display_order, is_visible, is_globally_unlocked
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Section 1: Initial Briefing (Unlocked by default)
    const sec1 = insertSection.run(
      'Dossier 01: Initial Mission Briefing [DEMO]',
      'EYES ONLY // SYNDICATE INDUCTION',
      'Mandatory starting dossier for all summoned operatives of the Zipfelkrötenfrosch circle.',
      'always_unlocked',
      'global',
      '',
      'Always Unlocked',
      '[]',
      '[]',
      `Welcome to the digital command terminal of **Operation: Unknown**, overseen by our supreme mascot and patron, **Der Zipfelkrötenfrosch**.

In the weeks ahead, our group will embark on a classified weekend expedition. The destination, itinerary, and operational requirements are locked behind encrypted dossiers within this system.

### How This Investigation Works
1. **Individual, Global & Multi-Operative Consensus Dossiers**:
   - **Individual Dossiers**: Require *each friend* to solve the puzzle or enter the passcode on their own account.
   - **Global Syndicate Vaults**: The *first friend* to crack the lock opens the vault for the entire group and earns First Blood on the Hall of Fame.
   - **Multi-Operative Consensus Vaults**: Every friend has a **Personalized Puzzle** visible only to them. Each friend must solve their personal puzzle to obtain their personal key and enter it into the Consensus Vault. The vault only opens after **every friend** has entered their personal password!`,
      JSON.stringify([
        {
          label: 'PATRON PROFILE',
          value: 'Asian Horned Frog (Zipfelkrötenfrosch) — Equipped with black Wayfarer shades, Cuban cigar, frothy German Bierpul, and solid gold football chain.',
        },
        {
          label: 'FIRST DIRECTIVE',
          value: 'Proceed to the Puzzles terminal to solve both the group protocols and your Personalized Operative Puzzle!',
        },
      ]),
      '/assets/frog-hero.jpg',
      JSON.stringify(['/assets/frog-hero.jpg', '/assets/frog-reference.jpg']),
      '',
      JSON.stringify([]),
      1,
      1,
      1
    );

    // Section 2: Individual Unlock via Puzzle 1 (or password BLACKBIRD)
    const sec2 = insertSection.run(
      'Dossier 02: The Syndicate Safe House [DEMO]',
      'CLEARANCE LEVEL 2 // INDIVIDUAL ACCESS',
      'Contains initial reconnaissance on our staging ground. Automatically unlocks when you solve Protocol 01.',
      'both',
      'individual',
      hashPassword('BLACKBIRD', true),
      'Unlocked by Protocol 01 (Demo password: BLACKBIRD)',
      '[]',
      '[]',
      `### Safe House Reconnaissance [DEMO CONTENT]

Congratulations, Operative. You have decrypted **Protocol 01** and gained individual clearance to **Dossier 02**.

Because this section is configured with **Individual Unlock Scope**, each member of the Zipfelkrötenfrosch groupchat must unlock this dossier on their own account before they can read these lines.`,
      JSON.stringify([
        {
          label: 'SAFE HOUSE PASSCODE VERIFIED',
          value: 'CODENAME: BLACKBIRD',
        },
      ]),
      '/assets/frog-reference.jpg',
      JSON.stringify(['/assets/frog-reference.jpg']),
      '',
      JSON.stringify([]),
      2,
      1,
      0
    );

    // Section 3: Global Unlock via Puzzle 2 (or password 1947)
    const sec3 = insertSection.run(
      'Dossier 03: Intercepted Transmission Log [DEMO]',
      'CLEARANCE LEVEL 3 // GLOBAL SYNDICATE VAULT',
      'Once ANY operative solves Protocol 02 or enters the vault code, this section unlocks for the entire groupchat and records the First Solver!',
      'both',
      'global',
      hashPassword('1947', true),
      'Unlocked by Protocol 02 (Demo password: 1947)',
      '[]',
      '[]',
      `### Global Syndicate Breakthrough! [DEMO CONTENT]

This dossier is a **Global Unlock Section**. The operative whose name is stamped on the **First Blood Banner** above cracked the seal and opened this intelligence file for every friend in the Zipfelkrötenfrosch syndicate!`,
      JSON.stringify([
        {
          label: 'TRANSMISSION FREQUENCY',
          value: '194.7 MHz // ENCRYPTED AMPHIBIAN BAND',
        },
      ]),
      '/assets/frog-seal.jpg',
      JSON.stringify(['/assets/frog-seal.jpg']),
      '',
      JSON.stringify([]),
      3,
      1,
      0
    );

    // Section 4: Manual Password Only (GOLDENFROG)
    insertSection.run(
      'Dossier 04: Classified Rendezvous Parameters [DEMO]',
      'CLEARANCE LEVEL 4 // DIRECT PASSCODE REQUIRED',
      'Requires a manual security password entered directly into this dossier lock. Solve Protocol 03 to discover the password!',
      'password',
      'individual',
      hashPassword('GOLDENFROG', true),
      'Manual Password Only (Demo password discovered in Protocol 03: GOLDENFROG)',
      '[]',
      '[]',
      `### Manual Password Dossier Unlocked! [DEMO CONTENT]

You have successfully unlocked **Dossier 04** using the manual passcode discovered in Protocol 03!`,
      JSON.stringify([
        {
          label: 'DIRECT PASSCODE USED',
          value: 'GOLDENFROG',
        },
      ]),
      '/assets/frog-hero.jpg',
      JSON.stringify(['/assets/frog-hero.jpg']),
      '',
      JSON.stringify([]),
      4,
      1,
      0
    );

    // Section 5: Multi-Operative Consensus Section (Unlocks ONLY after each friend enters their personal password!)
    const consensusKeys = [];
    if (kroeteUser) {
      consensusKeys.push({
        userId: kroeteUser.id,
        username: kroeteUser.username,
        passwordPlain: 'KROETE-ALPHA',
        passwordHash: hashPassword('KROETE-ALPHA', true),
      });
    }
    if (lukasUser) {
      consensusKeys.push({
        userId: lukasUser.id,
        username: lukasUser.username,
        passwordPlain: 'LUKAS-OMEGA',
        passwordHash: hashPassword('LUKAS-OMEGA', true),
      });
    }

    insertSection.run(
      'Dossier 05: The Grand Consensus Destination Vault [DEMO]',
      'CLEARANCE LEVEL 5 // MULTI-OPERATIVE CONSENSUS LOCK',
      'Requires EVERY operative to solve their personal puzzle, obtain their personal password, and enter it here. Unlocks only after all required friends have entered their personal key!',
      'password',
      'consensus',
      hashPassword('MASTER-ZIPFEL', true),
      'Consensus Lock (AgentKroete: KROETE-ALPHA | AgentLukas: LUKAS-OMEGA)',
      '[]',
      JSON.stringify(consensusKeys),
      `### 🏆 ALL OPERATIVES VERIFIED — GRAND CONSENSUS VAULT UNLOCKED! [DEMO]

Every required friend in the **Zipfelkrötenfrosch** syndicate solved their personal puzzle and entered their unique personal key into this vault!

Because **Multi-Operative Consensus** was required, no single operative could open this dossier alone—teamwork across the entire groupchat made this unlock possible!`,
      JSON.stringify([
        {
          label: 'CONSENSUS STATUS',
          value: '100% OF OPERATIVE KEYS VERIFIED',
        },
      ]),
      '/assets/frog-hero.jpg',
      JSON.stringify(['/assets/frog-hero.jpg']),
      '',
      JSON.stringify([]),
      5,
      1,
      0
    );

    // Insert the Example Puzzles
    const insertPuzzle = db.prepare(`
      INSERT INTO puzzles (
        title, puzzle_type, difficulty, description, instructions,
        image_url, audio_url, video_url, attachments_json,
        accepted_answers_json, hints_json, hint_unlock_mode, hint_attempts_threshold,
        success_message, explanation, next_clue_text,
        unlocks_section_id, section_id, requires_section_id, assigned_user_ids_json,
        display_order, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Puzzle 1 -> Unlocks Section 2 automatically
    insertPuzzle.run(
      'Protocol 01: The Operation Codename Anagram [DEMO]',
      'Anagram',
      'Level 1 // Initiate',
      'An encrypted bird-of-prey codename guards the entrance to the Syndicate Safe House. Solving this challenge automatically unlocks Dossier 02.',
      `Rearrange the letters of the scrambled cipher below to reveal the 9-letter nocturnal reconnaissance aircraft & avian codename:

CIPHER:  B - R - I - D - K - C - A - L - B

(Demo test answer: **BLACKBIRD**)`,
      '',
      '',
      '',
      '[]',
      JSON.stringify(['BLACKBIRD', 'black bird', 'ZIPFEL']),
      JSON.stringify([
        'It is a compound word combining a dark color (BLACK) and a winged creature (BIRD).',
        'Demo Answer: Type BLACKBIRD to unlock Dossier 02!',
      ]),
      'immediate',
      0,
      'CODENAME VERIFIED: "BLACKBIRD". Dossier 02 (The Syndicate Safe House) has been automatically unlocked!',
      'BLACKBIRD is an anagram of B-R-I-D-K-C-A-L-B.',
      'Proceed to Dossier 02 or tackle Protocol 02.',
      Number(sec2.lastInsertRowid),
      Number(sec1.lastInsertRowid),
      null,
      '[]',
      1,
      1
    );

    // Puzzle 2 -> Unlocks Section 3 (Global Section) automatically
    insertPuzzle.run(
      'Protocol 02: The Syndicate Vault Year [DEMO]',
      'Numerical Puzzle',
      'Level 2 // Field Operative',
      'Solving this puzzle automatically triggers a GLOBAL UNLOCK for Dossier 03!',
      `Inspect the Official Syndicate Seal below and enter the 4-digit intelligence founding year:
- First digit: The single patron toad sitting in the center (1).
- Second digit: Three squared (9).
- Third digit: The number of golden footballs engraved around the outer ring (4).
- Fourth digit: Lucky prime number seven (7).

(Demo Answer: **1947**)`,
      '/assets/frog-seal.jpg',
      '',
      '',
      '[]',
      JSON.stringify(['1947', '4', 'nineteen forty seven']),
      JSON.stringify([
        'Combine the four digits described in the instructions: 1 - 9 - 4 - 7.',
        'Demo Answer: Enter 1947 to globally unlock Dossier 03!',
      ]),
      'after_attempts',
      2,
      'FREQUENCY LOCKED: 1947! You have triggered a GLOBAL SYNDICATE UNLOCK for Dossier 03!',
      'The four digits form 1947.',
      'Check Dossier 03 to see the First Solver attribution badge!',
      Number(sec3.lastInsertRowid),
      null,
      null,
      '[]',
      2,
      1
    );

    // Puzzle 3 -> Reveals manual password GOLDENFROG for Section 4
    insertPuzzle.run(
      'Protocol 03: Anatomy of Der Zipfelkrötenfrosch [DEMO]',
      'Riddle',
      'Level 3 // Senior Cryptographer',
      'Examine the official character blueprint of our groupchat mascot. Solving this riddle reveals the secret manual password required to unlock Dossier 04.',
      `Study the classified blueprint of **Der Zipfelkrötenfrosch** attached below:

"In my right hand foams a cold German brew,
Around my neck hangs a golden chain in full view.
What sport's sphere hangs as the golden pendant upon my chest?"

(Accepts: **FOOTBALL**, **SOCCER**, **FUSSBALL**, **VOETBAL**, or **PARIS**)`,
      '/assets/frog-reference.jpg',
      '',
      '',
      '[]',
      JSON.stringify(['FOOTBALL', 'SOCCER', 'FUSSBALL', 'VOETBAL', 'PARIS', 'GOLDENFROG']),
      JSON.stringify(['Type FOOTBALL, SOCCER, FUSSBALL, VOETBAL, or PARIS.']),
      'immediate',
      0,
      'RIDDLE SOLVED! The secret manual password for Dossier 04 is: GOLDENFROG',
      'The blueprint highlights the golden football/soccer medallion on the frog\'s chest.',
      'Go to Dossiers → Dossier 04 and enter the password: GOLDENFROG',
      null,
      null,
      null,
      '[]',
      3,
      1
    );

    // Personalized Puzzle 4 -> ONLY visible to AgentKroete! Reveals personal key KROETE-ALPHA for Dossier 05 Consensus Lock
    if (kroeteUser) {
      insertPuzzle.run(
        'Personal Assignment: AgentKroete’s Cigar Cipher [DEMO]',
        'Personalized Puzzle',
        'Personal Clearance // Eyes Only',
        'This personalized puzzle is ONLY visible to AgentKroete! Solve it to acquire your personal password for Dossier 05 (The Grand Consensus Vault).',
        `Greetings, **AgentKroete**. This transmission is encrypted specifically for your terminal—no other operative can see this puzzle.

To obtain your personal key fragment for **Dossier 05 (The Grand Consensus Destination Vault)**, answer this question:

What is the Dutch/German word for the thick cigar smoked by Der Zipfelkrötenfrosch on the blueprint?
(Accepts: **SIGAAR**, **CIGAR**, **ZIGARRE**, or **CUBAN**)`,
        '/assets/frog-reference.jpg',
        '',
        '',
        '[]',
        JSON.stringify(['SIGAAR', 'CIGAR', 'ZIGARRE', 'CUBAN', 'DIKKE CUBAAN']),
        JSON.stringify(['Type SIGAAR or CIGAR.']),
        'immediate',
        0,
        'PERSONAL CHALLENGE SOLVED! Your personal consensus password for Dossier 05 is: KROETE-ALPHA',
        'Each operative receives a unique personal password from their private puzzle.',
        'Go to Dossier 05: The Grand Consensus Destination Vault and enter your personal password: KROETE-ALPHA',
        null,
        null,
        null,
        JSON.stringify([kroeteUser.id]),
        4,
        1
      );
    }

    // Personalized Puzzle 5 -> ONLY visible to AgentLukas! Reveals personal key LUKAS-OMEGA for Dossier 05 Consensus Lock
    if (lukasUser) {
      insertPuzzle.run(
        'Personal Assignment: AgentLukas’s Brewmaster Challenge [DEMO]',
        'Personalized Puzzle',
        'Personal Clearance // Eyes Only',
        'This personalized puzzle is ONLY visible to AgentLukas! Solve it to acquire your personal password for Dossier 05 (The Grand Consensus Vault).',
        `Greetings, **AgentLukas**. This transmission is encrypted specifically for your terminal—no other operative can see this puzzle.

To obtain your personal key fragment for **Dossier 05 (The Grand Consensus Destination Vault)**, answer this question:

What beverage is foaming inside the dimpled mug held by Der Zipfelkrötenfrosch?
(Accepts: **BEER**, **BIER**, **BIERPUL**, or **BREW**)`,
        '/assets/frog-reference.jpg',
        '',
        '',
        '[]',
        JSON.stringify(['BEER', 'BIER', 'BIERPUL', 'DUITSE BIERPUL', 'BREW']),
        JSON.stringify(['Type BEER or BIER.']),
        'immediate',
        0,
        'PERSONAL CHALLENGE SOLVED! Your personal consensus password for Dossier 05 is: LUKAS-OMEGA',
        'Each operative receives a unique personal password from their private puzzle.',
        'Go to Dossier 05: The Grand Consensus Destination Vault and enter your personal password: LUKAS-OMEGA',
        null,
        null,
        null,
        JSON.stringify([lukasUser.id]),
        5,
        1
      );
    }
  } else {
    // If database already existed from earlier boot, seed the Consensus Section & Personalized Puzzles if not present yet
    const hasConsensusSection = db
      .prepare("SELECT id FROM sections WHERE unlock_scope = 'consensus'")
      .get();
    if (!hasConsensusSection && kroeteUser && lukasUser) {
      const consensusKeys = [
        {
          userId: kroeteUser.id,
          username: kroeteUser.username,
          passwordPlain: 'KROETE-ALPHA',
          passwordHash: hashPassword('KROETE-ALPHA', true),
        },
        {
          userId: lukasUser.id,
          username: lukasUser.username,
          passwordPlain: 'LUKAS-OMEGA',
          passwordHash: hashPassword('LUKAS-OMEGA', true),
        },
      ];

      db.prepare(`
        INSERT INTO sections (
          title, subtitle, description, unlock_mode, unlock_scope,
          password_hash, password_plain_hint, assigned_user_ids_json, consensus_keys_json,
          content, additional_clues_json,
          image_url, images_json, video_url, attachments_json,
          display_order, is_visible, is_globally_unlocked
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'Dossier 05: The Grand Consensus Destination Vault [DEMO]',
        'CLEARANCE LEVEL 5 // MULTI-OPERATIVE CONSENSUS LOCK',
        'Requires EVERY operative to solve their personal puzzle, obtain their personal password, and enter it here. Unlocks only after all required friends have entered their personal key!',
        'password',
        'consensus',
        hashPassword('MASTER-ZIPFEL', true),
        'Consensus Lock (AgentKroete: KROETE-ALPHA | AgentLukas: LUKAS-OMEGA)',
        '[]',
        JSON.stringify(consensusKeys),
        `### 🏆 ALL OPERATIVES VERIFIED — GRAND CONSENSUS VAULT UNLOCKED! [DEMO]

Every required friend in the **Zipfelkrötenfrosch** syndicate solved their personal puzzle and entered their unique personal key into this vault!

Because **Multi-Operative Consensus** was required, no single operative could open this dossier alone—teamwork across the entire groupchat made this unlock possible!`,
        JSON.stringify([
          {
            label: 'CONSENSUS STATUS',
            value: '100% OF OPERATIVE KEYS VERIFIED',
          },
        ]),
        '/assets/frog-hero.jpg',
        JSON.stringify(['/assets/frog-hero.jpg']),
        '',
        JSON.stringify([]),
        5,
        1,
        0
      );

      const insertPuzzle = db.prepare(`
        INSERT INTO puzzles (
          title, puzzle_type, difficulty, description, instructions,
          image_url, audio_url, video_url, attachments_json,
          accepted_answers_json, hints_json, hint_unlock_mode, hint_attempts_threshold,
          success_message, explanation, next_clue_text,
          unlocks_section_id, section_id, requires_section_id, assigned_user_ids_json,
          display_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insertPuzzle.run(
        'Personal Assignment: AgentKroete’s Cigar Cipher [DEMO]',
        'Personalized Puzzle',
        'Personal Clearance // Eyes Only',
        'This personalized puzzle is ONLY visible to AgentKroete! Solve it to acquire your personal password for Dossier 05 (The Grand Consensus Vault).',
        `Greetings, **AgentKroete**. This transmission is encrypted specifically for your terminal—no other operative can see this puzzle.

To obtain your personal key fragment for **Dossier 05 (The Grand Consensus Destination Vault)**, answer this question:

What is the Dutch/German word for the thick cigar smoked by Der Zipfelkrötenfrosch on the blueprint?
(Accepts: **SIGAAR**, **CIGAR**, **ZIGARRE**, or **CUBAN**)`,
        '/assets/frog-reference.jpg',
        '',
        '',
        '[]',
        JSON.stringify(['SIGAAR', 'CIGAR', 'ZIGARRE', 'CUBAN', 'DIKKE CUBAAN']),
        JSON.stringify(['Type SIGAAR or CIGAR.']),
        'immediate',
        0,
        'PERSONAL CHALLENGE SOLVED! Your personal consensus password for Dossier 05 is: KROETE-ALPHA',
        'Each operative receives a unique personal password from their private puzzle.',
        'Go to Dossier 05: The Grand Consensus Destination Vault and enter your personal password: KROETE-ALPHA',
        null,
        null,
        null,
        JSON.stringify([kroeteUser.id]),
        4,
        1
      );

      insertPuzzle.run(
        'Personal Assignment: AgentLukas’s Brewmaster Challenge [DEMO]',
        'Personalized Puzzle',
        'Personal Clearance // Eyes Only',
        'This personalized puzzle is ONLY visible to AgentLukas! Solve it to acquire your personal password for Dossier 05 (The Grand Consensus Vault).',
        `Greetings, **AgentLukas**. This transmission is encrypted specifically for your terminal—no other operative can see this puzzle.

To obtain your personal key fragment for **Dossier 05 (The Grand Consensus Destination Vault)**, answer this question:

What beverage is foaming inside the dimpled mug held by Der Zipfelkrötenfrosch?
(Accepts: **BEER**, **BIER**, **BIERPUL**, or **BREW**)`,
        '/assets/frog-reference.jpg',
        '',
        '',
        '[]',
        JSON.stringify(['BEER', 'BIER', 'BIERPUL', 'DUITSE BIERPUL', 'BREW']),
        JSON.stringify(['Type BEER or BIER.']),
        'immediate',
        0,
        'PERSONAL CHALLENGE SOLVED! Your personal consensus password for Dossier 05 is: LUKAS-OMEGA',
        'Each operative receives a unique personal password from their private puzzle.',
        'Go to Dossier 05: The Grand Consensus Destination Vault and enter your personal password: LUKAS-OMEGA',
        null,
        null,
        null,
        JSON.stringify([lukasUser.id]),
        5,
        1
      );
    }
  }

  // Seed interactive widget showcase puzzles if Morse Code demo isn't present yet
  const hasMorseDemo = db.prepare("SELECT id FROM puzzles WHERE puzzle_type = 'Morse Code'").get();
  if (!hasMorseDemo) {
    const insertWidgetDemo = db.prepare(`
      INSERT INTO puzzles (
        title, puzzle_type, difficulty, description, instructions,
        accepted_answers_json, hints_json, hint_unlock_mode,
        success_message, explanation, widget_config_json, display_order, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'immediate', ?, ?, ?, ?, 1)
    `);

    insertWidgetDemo.run(
      'Protocol 06: The Lighthouse Morse Beacon [DEMO]',
      'Morse Code',
      'Level 2 // Signal Specialist',
      'Interactive Morse Code puzzle featuring 660Hz audio telegraph transmission, flashing optical beacon lamp, and visual dots/dashes!',
      'Transmit the intercepted Morse Code signal below using the Audio Telegraph, Flashing Signal Lamp, or Visual Tape, and decode the 5-letter European capital city:',
      JSON.stringify(['PARIS']),
      JSON.stringify(['Use the Show Morse Reference Chart button inside the widget to decode the 5 letters: .--. .- .-. .. ... (PARIS).']),
      'MORSE SIGNAL DECODED: PARIS!',
      'The Morse sequence .--. .- .-. .. ... spells PARIS.',
      JSON.stringify({ morseAudio: true, morseLight: true, morseVisualDots: true }),
      6
    );

    insertWidgetDemo.run(
      'Protocol 07: The 5-Wheel Golden Cryptex [DEMO]',
      'Cryptex',
      'Level 2 // Mechanical Lock',
      'Spin the 5 mechanical Cryptex wheels to align the German word for FROG / TOAD!',
      'Rotate the 5 brass Cryptex wheels below so the center alignment window spells the 5-letter English word for a cigar-smoking amphibian:',
      JSON.stringify(['TOADS', 'FROGS']),
      JSON.stringify(['Spin the 5 wheels to spell T - O - A - D - S (or F - R - O - G - S).']),
      'CRYPTEX UNLOCKED!',
      'The 5 rotating cylinder wheels aligned to unlock the Cryptex.',
      JSON.stringify({ cryptexWheels: 5 }),
      7
    );

    insertWidgetDemo.run(
      'Protocol 08: The Freemason Pigpen Seal [DEMO]',
      'Pigpen Cipher',
      'Level 3 // Geometric Cryptographer',
      'Translate the geometric Pigpen symbols using the interactive clickable symbol decoder pad!',
      'Match each geometric Pigpen symbol in the intercepted transmission with the clickable Pigpen decoder keypad below:',
      JSON.stringify(['FROSCH', 'ZIPFEL']),
      JSON.stringify(['Click the matching geometric shapes in the keypad below to spell F-R-O-S-C-H.']),
      'PIGPEN CIPHER CRACKED: FROSCH!',
      'Each geometric grid/wedge corresponds to a letter in the Pigpen cipher.',
      JSON.stringify({}),
      8
    );

    insertWidgetDemo.run(
      'Protocol 09: Symphony of the Horned Toad [DEMO]',
      'Letter to Music Note Cipher',
      'Level 3 // Acoustic Cryptographer',
      'Listen to the synthesized musical staff melody and match the notes on the chromatic cipher keyboard!',
      'Click "Play Cipher Melody" (or click individual notes on the musical staff) and match each pitch (C4, F4, E5, etc.) on the Note-to-Letter keyboard below:',
      JSON.stringify(['BIER']),
      JSON.stringify(['Match the 4 notes on the staff using the pitch labels underneath each note: B - I - E - R.']),
      'MELODY DECODED: BIER!',
      'The four musical pitches correspond to B - I - E - R.',
      JSON.stringify({}),
      9
    );
  }
}

export function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}
