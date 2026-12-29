# കള്ളനും പോലീസും (Kallanum Polisum) — 3D Multiplayer Party Game

A **free, colorful 3D multiplayer party game** for **3 to 15 players** inspired by the classic Kerala childhood paper-chit game (*Kallanum Polisum* / *Raja Mantri Chor Sipahi*).

Anyone can open one link on a **phone, tablet, laptop, or TV**, enter a **4-digit room code**, and play together in real time — **no login, no account, and no app download required!**

**Live Demo:** https://kallanum-polisum.onrender.com/

---

## Table of Contents

1. [What Is This Game?](#1-what-is-this-game)
2. [How to Play (Step by Step)](#2-how-to-play-step-by-step)
3. [Roles & Competitive Points (`250 → 100`)](#3-roles--competitive-points-250--100)
4. [Special Features & End-of-Game Awards](#4-special-features--end-of-game-awards)
5. [How to Recreate & Host Your Own Free Copy (GitHub + Render)](#5-how-to-recreate--host-your-own-free-copy-github--render)
6. [How to Add Custom Sound Effects (MP3 / WAV)](#6-how-to-add-custom-sound-effects-mp3--wav)
7. [How to Update Files Later on GitHub](#7-how-to-update-files-later-on-github)
8. [How to Run It Locally on Home Wi-Fi (No Internet Needed)](#8-how-to-run-it-locally-on-home-wi-fi-no-internet-needed)
9. [Project Folder Structure (What Every File Does)](#9-project-folder-structure-what-every-file-does)
10. [How the Game Works Behind the Scenes](#10-how-the-game-works-behind-the-scenes)
11. [Troubleshooting & FAQ](#11-troubleshooting--faq)

---

## 1. What Is This Game?

Every round, folded paper chits containing secret roles and points are shuffled and tossed onto a **vibrant 3D Ludo-style table**:

- **Police (`പോലീസ്`)** and **Thief (`കള്ളൻ`)** are always in every match.
- The remaining seats fill from **King (`രാജാവ്`)** down to **Helper (`സഹായി`)** depending on how many people are playing (3 to 15 players).
- Each player picks a secret paper chit. **Only the Police** must speak up and guess who the Thief is!
- After the Police picks a suspect, the **rest of the table gets a secret crowd vote** for **`+10` bonus points**!
- Then the lights dim for a **dramatic 3D Spotlight & Drumroll** arrest reveal, role cards flip open with **3D props**, points are added, and after **up to 10 rounds**, the player with the highest total score wins!

### Highlights
- **3 to 15 players** (plus **Test Bots** so you can try the game alone)
- **Full Bilingual UI (`EN / മലയാളം`)** — switch anytime with the top-right toggle
- **Headerless Ludo-inspired 3D design** — clean floating controls, works smoothly on small phones (`360px+`), landscape phones, tablets, laptops, and TVs
- **Sculpted 3D characters** — 15 unique avatars with legs, shoes with white soles, belts, articulated arms & hands with thumbs, and expressive faces
- **Built-in sound effects + custom MP3 support** — synced to everyone in the room
- **Anti-cheat server** — nobody can peek at other players' roles or see whether the Police guessed right before the reveal

---

## 2. How to Play (Step by Step)

### Step A — Create or Join a Room
1. Open the game link on every player's phone or computer.
2. *(Optional)* Switch between **`EN`** and **`മലയാളം`** in the top-right corner.
3. **Host (person starting the game):**
   - Click **Create Room**.
   - Type your **nickname**, choose a **character face**, and click **Start New Room**.
   - You will get a **4-digit Room Code** (for example `4498`), a shareable link, and a **Show QR** button.
4. **Other players:**
   - Click **Join Room** *(or simply scan the Host's QR code / tap the shared link)*.
   - Type your **nickname**, enter the **4-digit Room Code**, choose a **character face**, and click **Join Game**.

### Step B — Lobby Settings (Host Only)
Before starting, the Host can configure **Game Settings**:
- **Rounds:** Choose `1`, `2`, `3`, `5`, `7`, or `10` rounds.
- **Slip Picking:**
  - **Manual 3D Pick** — players tap a glowing folded slip on the 3D table *(or tap a numbered slip button in the tray at the bottom)*.
  - **Auto-Assign** — slips are shuffled and handed out automatically after a quick toss animation.
- **Police Points:**
  - **Fixed** — choose any value from `100` to `200` (default `150`).
  - **Random (100–200)** — picks a random multiple of 10 each round.
- **Auto-Pick Fallback:** `Off`, `30s`, or `60s` (automatically picks remaining slips in Manual mode if someone takes too long).
- **Accusation Timer:** `Off`, `30s`, or `60s` (adds a live ticking countdown for Police to arrest; pulses red with ticks in the last 10 seconds and auto-picks a suspect if time runs out).
- **Catch / Escape Audio:** Choose **`MP3`** *(plays your uploaded clips, with built-in SFX fallback)*, **`SFX`** *(skips custom MP3s and plays short built-in sounds only)*, or **`Off`** *(no announce, catch, or escape audio for the match)*.
- **Add Test Bot:** Want to test solo or fill seats? Click **Add Test Bot** (and **Clear Bots** to remove them). At least **3 players total** are required to click **Start Game**.

### Step C — Round Flow
Every round follows this exact sequence:

```text
LOBBY → PICKING → DISCUSSION → CROWD_VOTE → SPOTLIGHT → REVEAL → FINISHED
```

1. **PICKING — Take Your Paper Slip**
   - Tap any glowing chit on the 3D table *(or a slip number in the quick-pick tray below)*.
   - Your **Secret Role Card** appears at the bottom. Tap **Peek / Hide** anytime to hide your screen from friends sitting beside you!
2. **DISCUSSION — Find the Thief!**
   - Everyone keeps their role secret.
   - Whoever drew **Police (`പോലീസ്`)** tells the group they are the Police *(or taps **Announce I'm Police** to play the siren sound for everyone)*.
   - Talk, bluff, and watch faces! Then the Police taps a player's **3D face** *(or name chip at the bottom)* and taps **Confirm Arrest**.
3. **CROWD_VOTE — Secret Point-the-Finger Vote (`+10` Bonus!)**
   - **Before** anyone finds out whether the Police was right or wrong, all non-Police players get **15 seconds** to secretly vote on who they think the real Thief is.
   - The Thief sees the exact same voting bar as a decoy so their role never leaks.
   - **Scoring rule:** Only **innocent** (non-Police, non-Thief) players who vote for the **real Thief** earn **`+10` bonus points**.
   - The Host can press **Reveal Now** to skip waiting once everyone is ready.
4. **SPOTLIGHT — Dramatic Arrest Reveal**
   - The room lights dim, a **3D spotlight cone** shines on the accused player, the camera zooms in, and a **drumroll + heartbeat sound** plays.
   - The banner flashes **`CAUGHT!`** *(if Police was right)* or **`INNOCENT!`** *(if Police was wrong)*.
5. **REVEAL — Role Flip, 3D Props & Scoreboard**
   - Full lighting returns, confetti pops, and everyone's role card flips open with **3D props**!
   - **Points awarded:**
     - **Police guessed RIGHT:** Police keeps their `100–200` points · Thief gets `0`.
     - **Police guessed WRONG:** Police gets **`0`** · Thief **steals** the Police's `100–200` points!
     - **Everyone else:** Keeps their own role points.
     - **Correct innocent crowd voters:** Get **`+10` bonus points** (`+10 VOTE` badge).
   - Host taps **Next Round** *(or **See Final Winner** after the last round)*.
6. **FINISHED — Champion Podium & Match Awards**
   - Shows the **Top 3 Podium**, **Creative Match Awards**, and full **round-by-round Scoreboard**.
   - Host can tap **Play Again** to jump back to the Lobby with the same players!

---

## 3. Roles & Competitive Points (`250 → 100`)

The points are balanced mathematically (tested across thousands of simulated 5-, 8-, 10-, and 15-player matches) so that **every match stays close and competitive** for 1st, 2nd, and 3rd place. Catching/escaping as Police or Thief and earning `+10` crowd votes can genuinely flip the podium!

| Order | Role (English) | Role (Malayalam) | Points | Notes |
|---:|---|---|---:|---|
| 1 | 👑 King | രാജാവ് | **250** | Always in play (3+ players) |
| 2 | 👸 Queen | രാജ്ഞി | **230** | Added at 4+ players |
| 3 | 📜 Minister | മന്ത്രി | **210** | Added at 5+ players |
| 4 | ⚔️ General | സേനാപതി | **195** | Added at 6+ players |
| 5 | ⚖️ Judge | ജഡ്ജി | **180** | Added at 7+ players |
| 6 | 🪙 Merchant | വ്യാപാരി | **170** | Added at 8+ players |
| 7 | 🩺 Doctor | ഡോക്ടർ | **160** | Added at 9+ players |
| 8 | 📚 Teacher | അധ്യാപകൻ | **150** | Added at 10+ players |
| 9 | 🌾 Farmer | കർഷകൻ | **140** | Added at 11+ players |
| 10 | 🏺 Artisan | ശിൽപി | **130** | Added at 12+ players |
| 11 | 🧺 Coolie | കൂലി | **120** | Added at 13+ players |
| 12 | 🛡️ Guard | കാവൽക്കാരൻ | **110** | Added at 14+ players |
| 13 | 🤝 Helper | സഹായി | **100** | Added at 15 players |
| ★ | 👮 Police | പോലീസ് | **100–200** | Always in play *(default `150`)* |
| ★ | 🥷 Thief | കള്ളൻ | **0** | Always in play *(steals Police's points if escaped!)* |

- **Crowd Secret Vote Bonus:** **`+10` pts** (for innocent voters who correctly identify the real Thief — equals one full role tier step!)

---

## 4. Special Features & End-of-Game Awards

### 3D Reveal Props
During the `REVEAL` phase, key characters automatically receive animated 3D props:
- **King:** Golden crown with colored jewels
- **Queen:** Rose-gold tiara with crystal crest
- **Police:** Navy police cap with a pulsing red/blue siren beacon
- **Thief (caught):** Iron jail bars cage that drops down with a bounce
- **Thief (escaped):** Golden loot money bag with stacked gold coins

### Match Awards (Shown on Champion Podium)
Awards are computed automatically from real match stats *(only shown when a player qualifies)*:
- 🕵️ **Sherlock of the Table / മികച്ച പോലീസ്** — Most Thieves caught
- 🦊 **Phantom Thief / കള്ളൻ രാജാവ്** — Most escapes & Police points stolen
- 😇 **Wrongly Blamed / പാവം നിരപരാധി** — Falsely arrested most times
- 👑 **Royal Magnet / കൊട്ടാരം ഭാഗ്യവാൻ** — Drew King or Queen most times
- 🧠 **Mind Reader / ബുദ്ധിശാലി** — Most correct `+10` crowd votes
- 🚀 **Comeback Star / അട്ടിമറി വീരൻ** — Biggest rank climb across rounds

---

## 5. How to Recreate & Host Your Own Free Copy (GitHub + Render)

You do **not** need to know coding to put your own copy online for free! Follow these exact steps:

### Part 1: Create Your GitHub Repository & Upload Files

1. **Create a free GitHub account** at [github.com](https://github.com) and sign in.
2. **Create a new repository:**
   - Click the **`+`** icon in the top-right corner → click **New repository**.
   - **Repository name:** `kallanum-polisum`
   - Select **Public** (or Private — both work with Render).
   - Click **Create repository**.
3. **Upload the game files:**
   - If you downloaded the `.zip` file, **unzip (extract) it first** on your computer/phone.
   - Make sure you see these items *(⚠️ **NEVER upload `node_modules/`** — Render installs it automatically!)*:
     - `package.json`
     - `package-lock.json`
     - `server.js`
     - `render.yaml`
     - `.gitignore`
     - `README.md`
     - `public/` folder *(contains `index.html`, `css/`, `js/`, `audio/`)*
     - `shared/` folder *(contains `avatars.js`, `i18n.js`, `roles.js`)*
   - On your new GitHub repository page, click **uploading an existing file** *(or **Add file → Upload files**)*.
   - **Drag and drop** all the files and both folders (`public` and `shared`) into the upload box.
   - Scroll down, type a short message like `Initial upload`, and click the green **Commit changes** button.
   - Wait until the page refreshes and confirm you can see `server.js`, `package.json`, `public/`, and `shared/` listed in your repository.

> **Easy shortcut:** If you are viewing someone else's public repo on GitHub, you can also click the **Fork** button in the top-right corner to copy the entire repository into your own GitHub account in one click!

### Part 2: Deploy Free on Render (Get a Shareable Link)

1. Go to [render.com](https://render.com) and click **Get Started for Free** (sign in with your GitHub account — no credit card needed for the free plan).
2. Click the **New +** button in the top-right corner → click **Web Service**.
3. Connect/select your **`kallanum-polisum`** GitHub repository and click **Connect**.
4. Check these exact settings *(Render reads `render.yaml` automatically, so most fill in by themselves)*:
   - **Name:** `kallanum-polisum` *(or any name you like)*
   - **Runtime:** `Node`
   - **Branch:** `main`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/healthz`
5. Click **Create Web Service** *(or **Deploy Web Service**)*.
6. Wait **1–2 minutes** while Render installs packages and builds your server. When you see **`Live`** in green, click the URL at the top (like `https://your-app-name.onrender.com`) and share that single link with everyone!

> **Good to know about Render Free Tier:**
> - Free services automatically **go to sleep after 15 minutes** with no visitors.
> - When someone opens the link after it sleeps, it takes **30–60 seconds to wake up**. Once awake, gameplay is fast and smooth for all 15 players!
> - Every room lives in memory on the server, so if the server restarts, simply create a new room code.

---

## 6. How to Add Custom Sound Effects (MP3 / WAV)

You can replace the built-in sounds with your own funny audio clips — everyone in the room will hear them!

Supported formats: `.mp3`, `.wav`, `.ogg`, or `.m4a`.

| Exact Filename to Use | When It Plays |
|---|---|
| `police-announce.mp3` | When Police clicks **Announce I'm Police** (or bot Police announces) |
| `thief-caught.mp3` | When Police catches the real Thief |
| `thief-escaped.mp3` | When Police guesses wrong and the Thief escapes |

*(You can use `.wav`, `.ogg`, or `.m4a` instead of `.mp3` — just keep the exact base name, e.g., `thief-caught.wav`.)*

### Exact Steps to Upload Audio on GitHub
1. Rename your sound clips on your phone/computer to the **exact lowercase filenames** above.
2. Open your repository on GitHub and click into the **`public`** folder → then click into the **`audio`** folder.
3. Click **Add file** (top right) → click **Upload files**.
4. Drag and drop your audio file(s) into the upload box.
5. Scroll down and click the green **Commit changes** button.
6. Render automatically redeploys in ~1 minute. The server auto-detects the files inside `public/audio/` — no code changes needed!

> **Tip:** Keep clips short (2–6 seconds) so they feel punchy and load fast on mobile data. Whenever a new round starts, players leave, or someone returns to the Lobby, any still-playing audio clip **automatically stops**.

---

## 7. How to Update Files Later on GitHub

1. Open your GitHub repository page (make sure you are in the **exact same folder** as the file you want to replace — root for `server.js` / `README.md`, `shared/` for `roles.js`, `public/js/` for `main.js`, etc.).
2. Click **Add file → Upload files**.
3. Drag in the updated file(s) with the **exact same filename**.
4. Click **Commit changes**.
5. GitHub **overwrites** the old file cleanly (it does **not** create duplicates or bloat your live app). Render detects the new commit and automatically updates your live game link within ~1–2 minutes!
6. Uploading code updates without touching `public/audio/` leaves your uploaded MP3 files **safely untouched**.

---

## 8. How to Run It Locally on Home Wi-Fi (No Internet Needed)

Want to play directly on a home router or mobile hotspot without uploading anywhere?

### Prerequisites
- Install **Node.js** (version `18` or newer — version `22` recommended) from [nodejs.org](https://nodejs.org).

### Steps
1. Download or unzip the project folder onto your laptop/PC.
2. Open a **Terminal** (Mac/Linux) or **Command Prompt / PowerShell** (Windows) **inside the `kallanum-polisum` folder**.
3. Run these two commands:
   ```bash
   npm install
   npm start
   ```
4. Look at the printed link in your terminal:
   ```text
   Local:   http://localhost:3000
   Wi-Fi:   http://192.168.1.5:3000
   ```
5. Open the **`Wi-Fi:`** URL on every phone connected to the same Wi-Fi network *(or open the host's screen and tap **Show QR** in the Lobby so everyone can scan and join!)*.

*(All 3D libraries — including Three.js and Socket.IO — are served locally by Node, so it works 100% offline once `npm install` finishes!)*

---

## 9. Project Folder Structure (What Every File Does)

```text
kallanum-polisum/
├── server.js              # Multiplayer game server (rooms, timers, crowd vote, awards, anti-cheat)
├── package.json           # Project info, scripts (npm start), and dependencies
├── package-lock.json      # Exact locked package versions for reliable builds
├── render.yaml            # Automatic Render free-tier deployment config
├── .gitignore             # Tells Git to ignore node_modules/ and temp files
├── README.md              # This guide
├── shared/                # Shared rules used by BOTH server and browser
│   ├── roles.js           # All 15 roles, descriptions, and competitive 250→100 points
│   ├── avatars.js         # All 15 character styles, colors, hair, hats & bot names
│   └── i18n.js            # Complete English & മലയാളം UI text dictionary
└── public/                # Frontend shown in the browser
    ├── index.html         # Page layout, floating HUD, Lobby, Reveal sheet, Podium & modals
    ├── css/
    │   └── styles.css     # Vibrant Ludo theme + responsive mobile/tablet/Malayalam styles
    ├── audio/
    │   └── README.txt     # Reminder for optional police-announce/thief-caught/thief-escaped clips
    └── js/
        ├── main.js        # UI logic, Socket.IO sync, timers, crowd vote & awards rendering
        ├── scene3d.js     # Three.js 3D table, characters (legs/hands), spotlight, props & confetti
        ├── textures.js    # Canvas-generated Ludo board, paper slips, role cards & avatar portraits
        └── sound.js       # Web Audio SFX (paper toss, tick, drumroll, siren) + custom MP3 player
```

---

## 10. How the Game Works Behind the Scenes

- **Express** (`server.js`) serves the webpage, fonts/icons, local Three.js files, QR code generator (`/api/qr`), and custom audio list (`/api/audio-files`).
- **Socket.IO** keeps every player's phone synchronized instantly with zero page reloads.
- **Anti-Cheat by Design:** The server sends each player a **personalized state snapshot** — your own role is included, while everyone else's role is omitted until `REVEAL`. Even during `CROWD_VOTE`, the server does **not** send whether the Police was right or wrong.
- **Reconnection Support:** If a player accidentally refreshes or loses signal briefly on mobile, their session token in `sessionStorage` reconnects them right back to their seat and score!
- **Three.js** renders the 3D table, characters, folded slips, spotlight cone, reveal props, and confetti directly inside the browser using WebGL.

---

## 11. Troubleshooting & FAQ

- **The live link loads slowly the first time:**
  Render's free tier sleeps after 15 minutes of inactivity. Wait **30–60 seconds** and it will wake up normally.
- **Players can't find the room code:**
  Make sure they entered the exact 4-digit code and that the game is still in the **Lobby** (new players cannot join mid-round).
- **Audio isn't playing on a phone:**
  1. Check the phone isn't on silent/muted mode and the game's sound orb icon isn't muted.
  2. Mobile browsers require **at least one tap** on the screen before allowing audio — once a player taps **Join / Create** or picks a slip, sounds unlock automatically.
  3. Double-check custom audio filenames in `public/audio/` are lowercase (`police-announce.mp3`, `thief-caught.mp3`, `thief-escaped.mp3`).
- **I uploaded files to GitHub, but the game didn't change:**
  1. Confirm the file was placed inside the **exact same folder** (not accidentally in a duplicate subfolder).
  2. Wait 1–2 minutes for Render to finish redeploying (check the **Events / Logs** tab on Render).
  3. Hard-refresh your browser (`Ctrl + Shift + R` on PC, or close and reopen the tab on mobile).
- **Will uploading updated files make my repo bigger every time?**
  No duplicate files appear in your live app — uploading with the exact same filename and folder **overwrites** the old file. Git keeps small history snapshots in the background (only a few KB for code/text files).
- **Can I play solo to test it?**
  Yes! Click **Create Room** → click **Add Test Bot** twice (or more) → click **Start Game**.
- **Do players need a Google/iCloud/GitHub account to play?**
  No — only the link and the 4-digit room code!

---

Enjoy playing **കള്ളനും പോലീസും (Kallanum Polisum)** with your friends and family!
