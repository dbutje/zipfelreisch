# 🐸 Operation: Zipfelkrötenfrosch — Secret Weekend Mystery & Digital Escape Room

An interactive mystery, digital escape room, and classified intelligence terminal built for the **Zipfelkrötenfrosch** friend group's secret weekend trip.

Friends log into the Syndicate Terminal using their operative name and password (gated by a secret **Group Invite Code** so only members of the groupchat can register), solve riddles, anagrams, and cryptograms, unlock **Individual** and **Global** classified dossiers, compete for **First Blood** attribution on the Hall of Fame, and watch the live departure countdown once the date is announced.

---

## ✨ Key Features

- **🐸 Zipfelkrötenfrosch Escape Room Aesthetic**: Inspired by the groupchat mascot (*Der Zipfelkrötenfrosch* — horned frog with black Wayfarer sunglasses, smoldering Cuban cigar, solid-gold football medallion chain, and frothy German Bierpul). Includes 4 switchable themes in the Admin Panel.
- **🔒 Real Server-Side Security & Gated Friend Registration**:
  - Passwords and section passcodes are hashed with cryptographic `scrypt` + random salts (`node:crypto`) and verified with `timingSafeEqual`.
  - Friends must enter the secret **Group Invite Code** (default: `ZIPFEL2026`, changeable in Admin settings) to create an account, preventing strangers from registering.
  - Locked section contents and unrevealed puzzle answers are **never** sent to the frontend or exposed in HTML/JavaScript/API responses.
- **🌍 Individual vs. Global Unlocking Sections (with First Solver Attribution)**:
  - **Individual Unlock Sections**: Require each friend to solve the puzzle or enter the section password themselves.
  - **Global Unlock Sections**: Unlock for the **entire friend group** as soon as the first friend solves the linked puzzle or enters the passcode, permanently recording and displaying who achieved **First Blood** (*"First Unlocked By Operative [Name]"*).
- **🧩 No-Code Data-Driven Puzzle Engine**:
  - Create unlimited puzzles (Riddles, Anagrams, Cryptograms, Numerical Puzzles, Image/Audio/Video challenges, etc.) directly from the **Director CMS (Admin Panel)** without touching code:
    1. Click **Create New Puzzle**
    2. Give it a name
    3. Write the riddle / instructions
    4. Enter the correct answer (supports multiple accepted answers, checked case-insensitively and whitespace-trimmed)
    5. Choose which section it automatically unlocks
    6. Save & publish!
- **⏱️ Dynamic Departure Countdown Timer**:
  - **Completely hidden** initially when no event date is configured.
  - Once you configure and enable the weekend date in the Admin Panel, the countdown automatically appears on the homepage, ticks every second, and shows a custom completion message when the date arrives.
- **👁️ Admin Visitor Preview Mode**:
  - Test the website, solve puzzles, and unlock sections as a normal visitor, then reset your preview progress with a single click.

---

## 📁 Project Folder Structure

```text
ZipfelKreutenReis/
├── .env.example                 # Environment variable template
├── .env                         # Local environment configuration
├── package.json                 # Scripts and dependencies
├── vite.config.ts               # Vite React + Tailwind v4 configuration & API proxy
├── index.html                   # HTML entry point with tactical fonts
├── public/
│   └── assets/                  # Stylized Zipfelkrötenfrosch artwork & blueprint
│       ├── frog-hero.jpg        # Command room briefing illustration
│       ├── frog-seal.jpg        # Golden Syndicate seal badge
│       └── frog-reference.jpg   # Original Zipfelkrötenfrosch reference blueprint
├── data/
│   └── mystery.sqlite           # Persistent SQLite database (auto-created & seeded)
├── uploads/                     # Uploaded puzzle/section images, audio, videos, and files
├── server/
│   ├── index.ts                 # Express server entry point & static bundle host
│   ├── db.ts                    # SQLite connection, schema migrations, and demo seed data
│   ├── auth.ts                  # Scrypt password hashing, answer normalization, HMAC tokens
│   ├── middleware.ts            # Session authentication & admin role guards
│   ├── test-qa.ts               # Automated QA & security verification suite
│   └── routes/
│       ├── authRoutes.ts        # Login, invite-gated registration, session, preview mode
│       ├── publicRoutes.ts      # Public settings, mission telemetry, leaderboard
│       ├── puzzleRoutes.ts      # Secure puzzle listing, answer verification, auto-unlocks
│       ├── sectionRoutes.ts     # Dossier listing (locked content stripped) & passcode unlock
│       └── adminRoutes.ts       # Full CMS CRUD for settings, puzzles, sections, users, uploads
└── src/
    ├── main.tsx                 # React application mount
    ├── App.tsx                  # Routing & layout
    ├── index.css                # Tailwind CSS & custom escape room themes
    ├── types.ts                 # Shared TypeScript interfaces
    ├── api.ts                   # API client with automatic Bearer token & file upload support
    ├── context/
    │   └── AuthContext.tsx      # Global auth, settings, telemetry, and preview mode state
    ├── components/
    │   ├── Navbar.tsx           # Escape room navigation bar & Preview Mode control banner
    │   ├── CountdownTimer.tsx   # Dynamic countdown (hidden when unconfigured)
    │   ├── TypewriterText.tsx   # Classified typewriter text effect
    │   ├── FrogMascotBadge.tsx  # Zipfelkrötenfrosch emblem with glowing cigar ember
    │   ├── PuzzleSolverModal.tsx# Interactive decryption terminal with media & hints
    │   └── SectionUnlockModal.tsx # Direct dossier password unlock dialog
    └── pages/
        ├── LoginPage.tsx        # Operative Login & Invite-Code Gated Registration
        ├── HomePage.tsx         # Mission Briefing, Telemetry, Countdown, Dossiers & Feed
        ├── PuzzlesPage.tsx      # Filterable Decryption Terminal
        ├── SectionsPage.tsx     # Classified Dossiers reader & lock gates
        ├── ArchivePage.tsx      # First Blood Hall of Fame & Frog Mascot Blueprint
        └── AdminPage.tsx        # No-Code Director CMS
```

---

## 🚀 Running the Project Locally

### Prerequisites
- **Node.js v22.5+** (uses Node's built-in native `node:sqlite` module — zero C++ build tools required).

### 1. Install Dependencies
```bash
npm install
```

### 2. Start in Development Mode (Frontend + Backend with Live Reload)
```bash
npm run dev
```
- **Frontend (Vite)**: `http://localhost:5173`
- **Backend API (Express)**: `http://localhost:3001`

### 3. Build & Run in Production Mode (Single Port)
```bash
npm run build
npm start
```
- Opens the complete full-stack application at `http://localhost:3001`.

### 4. Run Automated QA & Security Tests
```bash
npm run test:api
```

---

## 🔑 Default Credentials & Initial Demo Content

On first startup, the SQLite database (`./data/mystery.sqlite`) is automatically created and populated with demonstration content marked `[DEMO]`:

| Role | Username | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Admin (Organizer)** | `Director` | `zipfel-admin` | Full access to **Director CMS (`/admin`)** and **Visitor Preview Mode** |
| **Demo Friend** | `AgentKroete` | `zipfel123` | Pre-created friend account for testing participant view |
| **Group Invite Code** | — | `ZIPFEL2026` | Required for friends to register new accounts on the Login screen |

> **Tip**: A convenient **Quick-Login Helper** box is visible on the Login screen during initial testing. Before sharing the website URL with your friends, go to **Director CMS → 3. Settings & Countdown** and uncheck *"Show Quick-Testing Helper on Login Screen"*.

### Included Demonstration Walkthrough
1. **Dossier 01: Initial Mission Briefing [DEMO]** — Always unlocked starting briefing.
2. **Protocol 01: The Operation Codename Anagram [DEMO]** — Enter `BLACKBIRD` to automatically unlock **Dossier 02: The Syndicate Safe House [DEMO]** (*Individual Unlock Section*).
3. **Protocol 02: The Syndicate Vault Year [DEMO]** — Inspect the Golden Frog Seal and enter `1947` to trigger a **Global Syndicate Unlock** for **Dossier 03: Intercepted Transmission Log [DEMO]** (*Global Unlock Section* — unlocks for all friends and records your name as First Solver!).
4. **Protocol 03: Anatomy of Der Zipfelkrötenfrosch [DEMO]** — Inspect the frog blueprint and enter `FOOTBALL` (or `SOCCER` / `FUSSBALL` / `VOETBAL` / `PARIS`). The success message reveals the manual passcode `GOLDENFROG`, which you can enter directly on **Dossier 04: Classified Rendezvous Parameters [DEMO]**.

---

## 🛠️ How to Manage the Website (Admin Guide)

### 1. Accessing the Admin Panel
Log in with `Director` / `zipfel-admin` and click **Director CMS** in the top navigation bar (or visit `/admin`).

### 2. Creating Puzzles & Riddles (No Code Required)
1. Open **Director CMS → 1. Puzzles** and click **+ Create New Puzzle**.
2. **Give it a name** (e.g., *"Protocol 04: The Secret Train Station"*).
3. **Write the riddle / instructions** in the text area.
4. **Enter the correct answer(s)** separated by commas (e.g., `MUNICH, München, Muenchen`). Answers are checked case-insensitively and trimmed of spaces.
5. **Choose which section it unlocks** from the dropdown menu (or leave as *None* if the puzzle simply reveals a clue in its Success Message).
6. *(Optional)* Add hints (available immediately or revealed after $X$ wrong attempts) and upload images, audio, video, or downloadable files.
7. Click **Save & Publish Puzzle**.

### 3. Creating Individual vs. Global Password-Protected Sections
1. Open **Director CMS → 2. Dossiers** and click **+ Create New Section**.
2. Enter the **Section Title**, **Subtitle**, and **Teaser Description**.
3. Choose the **Unlock Scope**:
   - **Individual**: Every friend must solve the linked puzzle or enter the password themselves.
   - **Global**: As soon as *one* friend unlocks it, it unlocks for the entire group and stamps *"First Unlocked By [Friend Name]"* at the top.
4. Choose the **Unlock Method** (*Puzzle Unlock OR Direct Password*, *Direct Password Only*, *Linked Puzzle Only*, or *Always Unlocked*).
5. Write your multi-paragraph content, add clue cards, upload images/files, and click **Save Dossier Section**.

### 4. Configuring the Departure Countdown Timer
1. Initially, no countdown is shown anywhere on the website.
2. Once the weekend date is decided, go to **Director CMS → 3. Settings & Countdown**.
3. Pick the **Weekend Departure Date & Time**, check **Enable Countdown Display**, customize the heading (e.g., `TIME UNTIL DEPARTURE`), and click **Save All Settings**.
4. The live countdown immediately appears on the homepage.

---

## 🌐 Deploying the Website Online

Because the production build (`npm run build && npm start`) serves both the React frontend and Express/SQLite backend from a single Node.js process, deploying online is straightforward on **Render**, **Railway**, **Fly.io**, or any Linux VPS.

### Recommended Deployment Setup (Railway / Render / Fly.io)
1. **Persistent Volume**: Mount a persistent disk volume for `./data` (SQLite database) and `./uploads` (uploaded media files).
2. **Build Command**:
   ```bash
   npm install && npm run build
   ```
3. **Start Command**:
   ```bash
   npm start
   ```
4. **Environment Variables** (configure in your hosting dashboard):
   - `PORT=3001`
   - `JWT_SECRET=<generate-a-long-random-secret-string>`
   - `ADMIN_USERNAME=Director`
   - `ADMIN_PASSWORD=<your-strong-admin-password>`
   - `GROUP_INVITE_CODE=<your-secret-groupchat-code>`
   - `DB_PATH=./data/mystery.sqlite`
   - `UPLOAD_DIR=./uploads`
