# കള്ളനും പോലീസും (Kallanum Polisum) — 3D Multiplayer Party Game

A **free, vibrant 3D multiplayer party game** for **3 to 15 players** that runs smoothly on phones, tablets, laptops, and TVs — no login or account required.

**Live Game:** https://kallanum-polisum.onrender.com/

## Highlights

- **Vibrant Ludo-Inspired 3D Table** — Clean headerless UI with floating corner controls, bright Ludo colors, and sculpted 3D figurines with legs, rounded shoes with white soles, waist belts, and articulated arms & hands with thumbs.
- **Full Bilingual Support (`EN / മലയാളം`)** — Switch seamlessly between English and Malayalam anytime, with responsive mobile layouts across narrow phones (`360px+`), landscape, tablets, and desktops.
- **Competitive Points Hierarchy (`250 → 100`)** — Mathematically balanced so Police catches, Thief escapes, and `+10` crowd votes genuinely swing 1st, 2nd, and 3rd place:
  - **King (രാജാവ്):** `250`
  - **Queen (രാജ്ഞി):** `230`
  - **Minister (മന്ത്രി):** `210`
  - **General (സേനാപതി):** `195`
  - **Judge (ജഡ്ജി):** `180`
  - **Merchant (വ്യാപാരി):** `170`
  - **Doctor (ഡോക്ടർ):** `160`
  - **Teacher (അധ്യാപകൻ):** `150`
  - **Farmer (കർഷകൻ):** `140`
  - **Artisan (ശിൽപി):** `130`
  - **Coolie (കൂലി):** `120`
  - **Guard (കാവൽക്കാരൻ):** `110`
  - **Helper (സഹായി):** `100`
  - **Police (പോലീസ്):** `100–200` *(fixed or random, default `150`)*
  - **Thief (കള്ളൻ):** `0` *(steals the Police's points if Police guesses wrong)*
- **Effortless Slip Picking** — Choose **Manual 3D Pick** (tap a glowing folded chit on the 3D table or use the quick-pick slip tray below) or **Auto-Assign** (with optional auto-pick fallback timer).
- **Accusation Countdown Timer** — Optional **`Off` / `30s` / `60s`** lobby setting with a live ticking countdown and urgent red pulse/ticks in the last 10 seconds. Auto-picks a suspect if time runs out.
- **Crowd "Point-the-Finger" Secret Vote (`+10` Bonus)** — After Police arrests a suspect (without revealing if they were right), all non-Police players get 15 seconds (or host presses **Reveal Now**) to secretly vote on who the real Thief is. The Thief gets the same UI as a decoy; **innocent voters who guess correctly earn `+10` bonus points**.
- **Dramatic Spotlight & Drumroll Arrest Reveal** — Dims the scene, focuses a 3D spotlight cone and camera onto the accused player, plays a rising snare drumroll + heartbeat SFX, flashes **`CAUGHT!`** / **`INNOCENT!`**, then opens full lighting with confetti and role flips.
- **3D Reveal Props** — Golden gemmed crown (**King**), rose-gold tiara (**Queen**), navy police cap with pulsing red/blue siren (**Police**), dropping iron jail bars cage (**caught Thief**), and golden loot money bag with coins (**escaped Thief**).
- **Creative End-of-Game Match Awards** — Bilingual award cards on the Champion Podium:
  - *Sherlock of the Table / മികച്ച പോലീസ്*
  - *Phantom Thief / കള്ളൻ രാജാവ്*
  - *Wrongly Blamed / പാവം നിരപരാധി*
  - *Royal Magnet / കൊട്ടാരം ഭാഗ്യവാൻ*
  - *Mind Reader / ബുദ്ധിശാലി*
  - *Comeback Star / അട്ടിമറി വീരൻ*
- **Anti-Cheat Server** — Roles, Police identity (until announced), and Police accuracy during `CROWD_VOTE` are kept strictly server-side until `SPOTLIGHT` / `REVEAL`.
- **Up to 10 Rounds** — Includes room codes & QR sharing, test bots for solo testing, session reconnect, live Players Status modal, collapsible Reveal sheet, round-by-round Scoreboard, and Champion Podium.

## Custom Audio Effects (`public/audio/`)

Drop optional custom sound clips into `public/audio/` on GitHub (`.mp3`, `.wav`, `.ogg`, or `.m4a`). The server auto-detects them via `/api/audio-files`, plays them for everyone in the room, falls back to built-in Web Audio SFX if absent, and automatically stops playback when the next round starts or players leave:

| Situation | Filename |
|---|---|
| Police announces themselves | `police-announce.mp3` |
| Thief is caught | `thief-caught.mp3` |
| Thief escapes (wrong guess) | `thief-escaped.mp3` |

## Game Flow

`LOBBY` → `PICKING` → `DISCUSSION` → `CROWD_VOTE` → `SPOTLIGHT` → `REVEAL` → `FINISHED`

## Free Online Deployment (GitHub + Render)

1. Push or upload these project files to your GitHub repository (**do not upload `node_modules/`**):
   - `package.json`, `package-lock.json`, `server.js`, `render.yaml`, `.gitignore`, `README.md`, `public/`, `shared/`
2. Connect the repository on [render.com](https://render.com) as a **Web Service** (or **Blueprint**, using `render.yaml`):
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. Every push or file upload to `main` automatically redeploys your live link.

> **Note:** Render's free web service sleeps after 15 minutes of inactivity and takes ~30–60 seconds to wake up on the first visit. Once awake, gameplay stays fast and responsive for all 15 players.

## Run Locally on Home Wi-Fi

```bash
npm install
npm start
```

Share the printed Wi-Fi URL (or show the **Show QR** code in the Lobby) with anyone on the same router or mobile hotspot.
