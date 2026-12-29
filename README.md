# കള്ളനും പോലീസും (Kallanum Polisum) — 3D Multiplayer Party Game

A **free 3D multiplayer party game** for **3 to 15 players** that works on phones, tablets, laptops, and TVs!

## Free Online Deployment (GitHub + Render — Shareable Link Anywhere)

1. Go to [github.com](https://github.com) and create a free account + **new repository** named `kallanum-polisum`.
2. Upload the project files (or push with `git`) — **do not upload `node_modules/`**:
   - `package.json`
   - `package-lock.json`
   - `server.js`
   - `render.yaml`
   - `.gitignore`
   - `README.md`
   - `public/`
   - `shared/`
3. Go to [render.com](https://render.com) and create a free account (no credit card required).
4. Click **New → Web Service**, connect your `kallanum-polisum` GitHub repository, and check the settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
   - *(Render also detects `render.yaml` automatically if you choose **New → Blueprint**!)*
5. Click **Deploy Web Service**. After ~1–2 minutes you get a free live link like `https://kallanum-polisum.onrender.com` that anyone can open from any device on Wi-Fi or mobile data!

> **Note:** Render's free web service sleeps after 15 minutes with no activity and takes ~30–60 seconds to wake up on the first visit. Once awake, gameplay stays fast and smooth for all 15 players.

## Optional: Run Locally on Home Wi-Fi

```bash
npm install
npm start
```

Share the printed Wi-Fi URL (or show the **Show QR** code in the Lobby) with anyone on the same router or mobile hotspot.

## Highlights

- **Up to 15 Players** with classic Kerala hierarchy: King (1000) → Queen (900) → Minister (800) → General (700) → Judge (600) → Merchant (500) → Doctor (450) → Teacher (400) → Farmer (350) → Artisan (300) → Coolie (250) → Guard (200) → Helper (150) + **Police (100–200)** + **Thief (0)**.
- **Vintage Kerala Print** responsive design with live **EN / മലയാളം** language switcher, crisp SVG icons, and mobile haptics.
- **Two Slip Modes**: Interactive **3D Manual Paper Slip Pick** or **Auto-Assign** (with optional fallback timer).
- **Authentic Police Reveal**: Only the Police player knows their role until they tell the team (or press *Announce I'm Police*) and arrest a suspect.
- **Anti-Cheat Server**: Roles stay hidden on the server until the arrest is confirmed.
- **Up to 10 Rounds**, live **Players Status** drawer, collapsible **Reveal** bottom sheet, round-by-round **Scoreboard**, and **Champion Podium**.
