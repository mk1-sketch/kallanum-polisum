import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import {
  buildRoundDeck,
  resolvePolicePoints,
  shuffleArray
} from './shared/roles.js';
import { AVATARS, BOT_NAMES } from './shared/avatars.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS = 15;
const MIN_PLAYERS = 3;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 10000,
  pingTimeout: 20000
});

// Serve static app with smart browser caching to minimize Render bandwidth usage
const setSmartCacheHeaders = (res, filePath) => {
  if (filePath.endsWith('.html')) {
    res.setHeader('Cache-Control', 'no-cache');
  } else if (/\.(mp3|wav|ogg|m4a|webm)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=2592000'); // 30 days
  } else if (/\.(css|js|png|jpg|jpeg|svg|webp|ico|woff2?)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 day (ETag revalidates updates)
  }
};

app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  lastModified: true,
  setHeaders: setSmartCacheHeaders
}));
app.use('/shared', express.static(path.join(__dirname, 'shared'), {
  etag: true,
  lastModified: true,
  maxAge: '1d'
}));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), {
  etag: true,
  lastModified: true,
  maxAge: '30d',
  immutable: true
}));

// Utility: discover primary LAN IPv4 addresses so friends on same Wi-Fi can join via one link
function getLocalUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push({ interface: name, ip: net.address, url: `http://${net.address}:${port}` });
      }
    }
  }
  if (urls.length === 0) {
    urls.push({ interface: 'localhost', ip: '127.0.0.1', url: `http://localhost:${port}` });
  }
  return urls;
}

const AUDIO_DIR = path.join(__dirname, 'public', 'audio');
const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.m4a'];
const AUDIO_SLOTS = {
  policeAnnounce: 'police-announce',
  thiefCaught: 'thief-caught',
  thiefEscaped: 'thief-escaped'
};

function detectStaticAudioFiles() {
  const result = {};
  let files = [];
  try {
    files = fs.readdirSync(AUDIO_DIR);
  } catch {
    return result;
  }
  for (const [slot, base] of Object.entries(AUDIO_SLOTS)) {
    const match = files.find((f) => {
      const lower = f.toLowerCase();
      return AUDIO_EXTS.some((ext) => lower === `${base}${ext}`);
    });
    if (match) {
      result[slot] = `/audio/${encodeURIComponent(match)}`;
    }
  }
  return result;
}

app.get('/healthz', (req, res) => {
  res.status(200).send('ok');
});

app.get('/api/audio-files', (req, res) => {
  res.json(detectStaticAudioFiles());
});

app.get('/api/server-info', (req, res) => {
  const hostHeader = req.get('host') || `localhost:${PORT}`;
  const urls = getLocalUrls(PORT);
  res.json({
    port: PORT,
    primaryUrl: urls[0].url,
    requestUrl: `${req.protocol}://${hostHeader}`,
    urls
  });
});

app.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '');
  if (!text || text.length > 500) {
    return res.status(400).send('Invalid QR text');
  }
  try {
    const svg = await QRCode.toString(text, {
      type: 'svg',
      margin: 1,
      width: 220,
      color: { dark: '#2b190f', light: '#faf3e3' }
    });
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svg);
  } catch (err) {
    res.status(500).send('QR generation failed');
  }
});

// Active rooms map: code -> Room
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(10000 + Math.random() * 90000));
}

function makeId(prefix = 'p') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function clearRoomTimers(room) {
  if (room.autoPickTimer) {
    clearTimeout(room.autoPickTimer);
    room.autoPickTimer = null;
  }
  if (room.accusationTimer) {
    clearTimeout(room.accusationTimer);
    room.accusationTimer = null;
  }
  if (room.crowdVoteTimer) {
    clearTimeout(room.crowdVoteTimer);
    room.crowdVoteTimer = null;
  }
  if (room.spotlightTimer) {
    clearTimeout(room.spotlightTimer);
    room.spotlightTimer = null;
  }
  if (room.botTimers && room.botTimers.length) {
    room.botTimers.forEach((id) => clearTimeout(id));
    room.botTimers = [];
  }
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
  }
}

function sanitizeName(raw, fallback = 'Player') {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return cleaned || fallback;
}

function sanitizeSettings(input = {}) {
  const rounds = Math.max(1, Math.min(10, Number(input.totalRounds) || 10));
  const pickMode = input.pickMode === 'auto' ? 'auto' : 'manual';
  const policePointsMode = input.policePointsMode === 'random' ? 'random' : 'fixed';
  const policePointsValue = Math.min(
    200,
    Math.max(100, Math.round((Number(input.policePointsValue) || 150) / 10) * 10)
  );
  const autoPickSeconds = [0, 30, 60].includes(Number(input.autoPickSeconds))
    ? Number(input.autoPickSeconds)
    : 0;
  const accusationSeconds = [0, 30, 60].includes(Number(input.accusationSeconds))
    ? Number(input.accusationSeconds)
    : 0;
  const audioMode = ['mp3', 'sfx', 'off'].includes(input.audioMode)
    ? input.audioMode
    : 'mp3';
  return {
    totalRounds: rounds,
    pickMode,
    policePointsMode,
    policePointsValue,
    autoPickSeconds,
    accusationSeconds,
    audioMode
  };
}

function buildPublicPlayerList(room) {
  return room.players.map((p, seatIndex) => ({
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    isHost: p.id === room.hostId,
    isBot: Boolean(p.isBot),
    connected: Boolean(p.isBot || p.connected),
    score: p.score,
    seatIndex,
    hasPicked: room.round ? Boolean(room.round.picksByPlayer[p.id] !== undefined) : false,
    policeAnnounced: room.round && room.round.announcedPoliceId === p.id
  }));
}

function buildRoundHistorySummary(room) {
  return room.roundHistory.map((h) => ({
    roundNumber: h.roundNumber,
    policeId: h.policeId,
    thiefId: h.thiefId,
    accusedId: h.accusedId,
    caught: h.caught,
    policePoints: h.policePoints,
    pointsByPlayer: h.pointsByPlayer,
    rolesByPlayer: h.rolesByPlayer,
    crowdBonusByPlayer: h.crowdBonusByPlayer || {},
    crowdVoteCounts: h.crowdVoteCounts || {},
    crowdVotes: h.crowdVotes || {}
  }));
}

function computeAwards(room) {
  const history = room.roundHistory || [];
  if (history.length === 0) return [];
  const byId = Object.fromEntries(room.players.map((p) => [p.id, p]));

  const stats = {};
  for (const p of room.players) {
    stats[p.id] = {
      catches: 0,
      escapes: 0,
      stolenPts: 0,
      wronglyBlamed: 0,
      royalDraws: 0,
      crowdHits: 0,
      bestJump: 0,
      lowestRank: 1
    };
  }

  const running = Object.fromEntries(room.players.map((p) => [p.id, 0]));
  history.forEach((h, roundIdx) => {
    for (const p of room.players) {
      const s = stats[p.id];
      const role = h.rolesByPlayer?.[p.id];
      if (h.policeId === p.id && h.caught) s.catches += 1;
      if (h.thiefId === p.id && !h.caught) {
        s.escapes += 1;
        s.stolenPts += h.policePoints || 0;
      }
      if (!h.caught && h.accusedId === p.id) s.wronglyBlamed += 1;
      if (role === 'king' || role === 'queen') s.royalDraws += 1;
      if ((h.crowdBonusByPlayer?.[p.id] || 0) > 0) s.crowdHits += 1;
      running[p.id] += h.pointsByPlayer?.[p.id] || 0;
    }

    // Track lowest rank reached before the final round for Comeback Star
    if (roundIdx < history.length - 1) {
      const ordered = [...room.players].sort((a, b) => running[b.id] - running[a.id]);
      ordered.forEach((p, idx) => {
        const rank = idx + 1;
        if (rank > stats[p.id].lowestRank) stats[p.id].lowestRank = rank;
      });
    }
  });

  const finalOrdered = [...room.players].sort((a, b) => b.score - a.score);
  const finalRank = {};
  finalOrdered.forEach((p, idx) => {
    finalRank[p.id] = idx + 1;
    stats[p.id].bestJump = Math.max(0, stats[p.id].lowestRank - (idx + 1));
  });

  const pickWinner = (scoreFn) => {
    let best = null;
    for (const p of room.players) {
      const val = scoreFn(stats[p.id], p);
      if (val <= 0) continue;
      if (!best || val > best.score || (val === best.score && p.score > best.playerScore)) {
        best = { playerId: p.id, score: val, playerScore: p.score };
      }
    }
    return best;
  };

  const awards = [];
  const used = [
    ['sherlock', pickWinner((s) => s.catches), (w) => stats[w.playerId].catches],
    ['phantom', pickWinner((s) => s.escapes * 1000 + s.stolenPts), (w) => stats[w.playerId].escapes],
    ['innocent', pickWinner((s) => s.wronglyBlamed), (w) => stats[w.playerId].wronglyBlamed],
    ['royal', pickWinner((s) => s.royalDraws), (w) => stats[w.playerId].royalDraws],
    ['mindReader', pickWinner((s) => s.crowdHits), (w) => stats[w.playerId].crowdHits],
    ['comeback', history.length >= 2 ? pickWinner((s, p) => (finalRank[p.id] <= Math.ceil(room.players.length / 2) ? s.bestJump : 0)) : null, (w) => stats[w.playerId].bestJump]
  ];

  for (const [awardId, winner, valueFn] of used) {
    if (!winner) continue;
    const player = byId[winner.playerId];
    if (!player) continue;
    awards.push({
      awardId,
      playerId: player.id,
      name: player.name,
      avatarId: player.avatarId,
      value: valueFn(winner),
      extra: awardId === 'phantom' ? stats[winner.playerId].stolenPts : undefined
    });
  }
  return awards;
}

/**
 * Build a personalized state snapshot for ONE player so secret roles never leak.
 */
function buildStateForPlayer(room, playerId) {
  const round = room.round;
  let publicRound = null;
  let myAssignment = null;

  if (round) {
    const slips = round.slips.map((s, idx) => ({
      index: idx,
      pickedBy: s.pickedBy || null,
      pos: s.pos
    }));

    const isRevealed = room.phase === 'REVEAL' || room.phase === 'FINISHED';
    const isCrowdOrLater = room.phase === 'CROWD_VOTE' || room.phase === 'SPOTLIGHT' || isRevealed;
    const policeSlip = round.slips.find((s) => s.roleId === 'police');
    const policeId = policeSlip ? policeSlip.pickedBy : null;
    const crowdVoters = room.players.filter((p) => p.id !== policeId);
    const crowdVotesObj = round.crowdVotes || {};

    publicRound = {
      roundNumber: round.roundNumber,
      policePoints: round.policePoints,
      pickMode: round.pickMode,
      pickedCount: Object.keys(round.picksByPlayer).length,
      totalCount: room.players.length,
      slips,
      announcedPoliceId: round.announcedPoliceId || null,
      autoPickDeadline: round.autoPickDeadline || null,
      accusationDeadline: room.phase === 'DISCUSSION' ? (round.accusationDeadline || null) : null,
      crowdVoteDeadline: room.phase === 'CROWD_VOTE' ? (round.crowdVoteDeadline || null) : null,
      crowdAccusedId: isCrowdOrLater ? (round.pendingAccusedId || round.result?.accusedId || null) : null,
      crowdVoteCount: Object.keys(crowdVotesObj).length,
      crowdVoteTotal: crowdVoters.length,
      myCrowdVote: crowdVotesObj[playerId] || null,
      spotlight: room.phase === 'SPOTLIGHT' ? (round.pendingSpotlight || null) : null,
      dealId: round.dealId,
      result: isRevealed ? round.result : null
    };

    const mySlipIndex = round.picksByPlayer[playerId];
    if (mySlipIndex !== undefined && round.slips[mySlipIndex]) {
      const slip = round.slips[mySlipIndex];
      myAssignment = {
        slipIndex: mySlipIndex,
        roleId: slip.roleId,
        basePoints: slip.basePoints,
        roundPoints: isRevealed && round.result ? round.result.pointsByPlayer[playerId] : null
      };
    }
  }

  return {
    roomCode: room.code,
    phase: room.phase,
    hostId: room.hostId,
    settings: room.settings,
    players: buildPublicPlayerList(room),
    round: publicRound,
    myAssignment,
    roundHistory: buildRoundHistorySummary(room),
    awards: room.phase === 'FINISHED' ? computeAwards(room) : [],
    youId: playerId
  };
}

function broadcastRoomState(room) {
  for (const player of room.players) {
    if (player.isBot || !player.socketId) continue;
    io.to(player.socketId).emit('room:state', buildStateForPlayer(room, player.id));
  }
}

function createSlipPositions(count) {
  // Clean evenly-spaced concentric layout inside the emerald felt center (zero overlap even for 15 slips!)
  const positions = [];
  const rotJitter = () => (Math.random() - 0.5) * 0.55;

  if (count <= 4) {
    const r = 1.05;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / 4;
      positions.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, rotY: rotJitter() });
    }
    return positions;
  }

  if (count <= 8) {
    // 1 in center (if odd), rest neatly spaced on one crisp ring
    const ringCount = count % 2 === 1 ? count - 1 : count;
    const r = count <= 6 ? 1.38 : 1.56;
    if (count % 2 === 1) {
      positions.push({ x: 0, z: 0, rotY: rotJitter() });
    }
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, rotY: rotJitter() });
    }
    return positions;
  }

  // 9–15 players: inner ring + outer ring inside the emerald felt (max radius 2.08)
  const innerCount = count <= 11 ? 3 : count <= 13 ? 4 : 5;
  const outerCount = count - innerCount;
  const innerR = innerCount <= 3 ? 0.85 : 0.98;
  const outerR = 2.02;

  for (let i = 0; i < innerCount; i++) {
    const a = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
    positions.push({ x: Math.cos(a) * innerR, z: Math.sin(a) * innerR, rotY: rotJitter() });
  }
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2 - Math.PI / 2 + Math.PI / outerCount;
    positions.push({ x: Math.cos(a) * outerR, z: Math.sin(a) * outerR, rotY: rotJitter() });
  }
  return positions;
}

function startRound(room, roundNumber) {
  clearRoomTimers(room);
  const policePoints = resolvePolicePoints(room.settings);
  const rawDeck = buildRoundDeck(room.players.length, policePoints);
  const shuffled = shuffleArray(rawDeck);
  const positions = createSlipPositions(room.players.length);

  const slips = shuffled.map((entry, idx) => ({
    index: idx,
    roleId: entry.roleId,
    basePoints: entry.points,
    pickedBy: null,
    pos: positions[idx]
  }));

  room.round = {
    dealId: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    roundNumber,
    policePoints,
    pickMode: room.settings.pickMode,
    slips,
    picksByPlayer: {},
    announcedPoliceId: null,
    autoPickDeadline: null,
    accusationDeadline: null,
    crowdVoteDeadline: null,
    pendingPoliceId: null,
    pendingAccusedId: null,
    crowdVotes: {},
    pendingSpotlight: null,
    result: null
  };

  room.phase = 'PICKING';

  if (room.settings.pickMode === 'auto') {
    // Brief toss animation then assign all automatically
    broadcastRoomState(room);
    const t = setTimeout(() => {
      if (room.phase !== 'PICKING' || !room.round) return;
      assignRemainingSlips(room);
    }, 1450);
    room.botTimers.push(t);
    return;
  }

  if (room.settings.autoPickSeconds > 0) {
    room.round.autoPickDeadline = Date.now() + room.settings.autoPickSeconds * 1000;
    room.autoPickTimer = setTimeout(() => {
      if (room.phase === 'PICKING' && room.round) {
        assignRemainingSlips(room);
      }
    }, room.settings.autoPickSeconds * 1000);
  }

  broadcastRoomState(room);
  scheduleBotPicks(room);
}

function scheduleBotPicks(room) {
  if (room.phase !== 'PICKING' || !room.round) return;
  const dealId = room.round.dealId;
  const bots = room.players.filter((p) => p.isBot && room.round.picksByPlayer[p.id] === undefined);
  bots.forEach((bot, idx) => {
    const delay = 1100 + idx * 240 + Math.floor(Math.random() * 450);
    const timer = setTimeout(() => {
      if (room.phase !== 'PICKING' || !room.round || room.round.dealId !== dealId) return;
      if (room.round.picksByPlayer[bot.id] !== undefined) return;
      const available = room.round.slips.filter((s) => !s.pickedBy);
      if (available.length === 0) return;
      const chosen = available[Math.floor(Math.random() * available.length)];
      performPickSlip(room, bot.id, chosen.index);
    }, delay);
    room.botTimers.push(timer);
  });
}

function performPickSlip(room, playerId, slipIndex) {
  if (room.phase !== 'PICKING' || !room.round) return false;
  if (room.round.picksByPlayer[playerId] !== undefined) return false;
  const slip = room.round.slips[slipIndex];
  if (!slip || slip.pickedBy) return false;

  slip.pickedBy = playerId;
  room.round.picksByPlayer[playerId] = slipIndex;

  io.to(room.code).emit('round:slipPicked', {
    playerId,
    slipIndex
  });

  if (Object.keys(room.round.picksByPlayer).length >= room.players.length) {
    enterDiscussionPhase(room);
  } else {
    broadcastRoomState(room);
  }
  return true;
}

function assignRemainingSlips(room) {
  if (room.phase !== 'PICKING' || !room.round) return;
  const remainingSlips = shuffleArray(room.round.slips.filter((s) => !s.pickedBy));
  const waitingPlayers = room.players.filter((p) => room.round.picksByPlayer[p.id] === undefined);

  waitingPlayers.forEach((player, i) => {
    const slip = remainingSlips[i];
    if (!slip) return;
    slip.pickedBy = player.id;
    room.round.picksByPlayer[player.id] = slip.index;
  });

  enterDiscussionPhase(room);
}

function enterDiscussionPhase(room) {
  if (room.autoPickTimer) {
    clearTimeout(room.autoPickTimer);
    room.autoPickTimer = null;
  }
  room.round.autoPickDeadline = null;
  room.phase = 'DISCUSSION';

  const policeSlip = room.round.slips.find((s) => s.roleId === 'police');
  const policePlayer = policeSlip && room.players.find((p) => p.id === policeSlip.pickedBy);

  // Optional Accusation Countdown Timer (30s / 60s)
  if (room.settings.accusationSeconds > 0 && policePlayer) {
    const ms = room.settings.accusationSeconds * 1000;
    room.round.accusationDeadline = Date.now() + ms;
    const dealId = room.round.dealId;
    room.accusationTimer = setTimeout(() => {
      if (room.phase !== 'DISCUSSION' || !room.round || room.round.dealId !== dealId) return;
      const suspects = room.players.filter((p) => p.id !== policePlayer.id);
      if (suspects.length === 0) return;
      const pick = suspects[Math.floor(Math.random() * suspects.length)];
      startCrowdVote(room, policePlayer.id, pick.id);
    }, ms);
  } else {
    room.round.accusationDeadline = null;
  }

  broadcastRoomState(room);

  // If a bot drew Police, let it announce & make a fun guess after a short pause
  if (policePlayer && policePlayer.isBot) {
    const dealId = room.round.dealId;
    const t1 = setTimeout(() => {
      if (room.phase !== 'DISCUSSION' || !room.round || room.round.dealId !== dealId) return;
      room.round.announcedPoliceId = policePlayer.id;
      io.to(room.code).emit('round:policeAnnounced', {
        playerId: policePlayer.id,
        name: policePlayer.name
      });
      broadcastRoomState(room);
    }, 1500);

    const t2 = setTimeout(() => {
      if (room.phase !== 'DISCUSSION' || !room.round || room.round.dealId !== dealId) return;
      const suspects = room.players.filter((p) => p.id !== policePlayer.id);
      if (suspects.length === 0) return;
      const pick = suspects[Math.floor(Math.random() * suspects.length)];
      startCrowdVote(room, policePlayer.id, pick.id);
    }, 3400);

    room.botTimers.push(t1, t2);
  }
}

const CROWD_VOTE_MS = 15000;
const CROWD_BONUS_POINTS = 10;
const SPOTLIGHT_MS = 2850;

function startCrowdVote(room, policeId, accusedId) {
  if (room.phase !== 'DISCUSSION' || !room.round) return false;
  const policeSlip = room.round.slips.find((s) => s.roleId === 'police');
  const thiefSlip = room.round.slips.find((s) => s.roleId === 'thief');
  if (!policeSlip || !thiefSlip) return false;
  if (policeSlip.pickedBy !== policeId) return false;
  if (accusedId === policeId) return false;
  if (!room.players.some((p) => p.id === accusedId)) return false;

  clearRoomTimers(room);

  room.round.accusationDeadline = null;
  room.round.announcedPoliceId = policeId;
  room.round.pendingPoliceId = policeId;
  room.round.pendingAccusedId = accusedId;
  room.round.crowdVotes = {};
  room.round.crowdVoteDeadline = Date.now() + CROWD_VOTE_MS;
  room.phase = 'CROWD_VOTE';

  const accusedPlayer = room.players.find((p) => p.id === accusedId);
  io.to(room.code).emit('round:crowdVoteStarted', {
    policeId,
    accusedId,
    accusedName: accusedPlayer?.name || '',
    deadline: room.round.crowdVoteDeadline
  });

  broadcastRoomState(room);

  // Schedule 15s crowd vote expiry
  const dealId = room.round.dealId;
  room.crowdVoteTimer = setTimeout(() => {
    if (room.phase === 'CROWD_VOTE' && room.round && room.round.dealId === dealId) {
      startSpotlightReveal(room);
    }
  }, CROWD_VOTE_MS);

  // Schedule non-Police bots to cast quick secret votes
  const voterBots = room.players.filter((p) => p.isBot && p.id !== policeId);
  const candidates = room.players.filter((p) => p.id !== policeId);
  voterBots.forEach((bot, idx) => {
    const delay = 850 + idx * 180 + Math.floor(Math.random() * 550);
    const t = setTimeout(() => {
      if (room.phase !== 'CROWD_VOTE' || !room.round || room.round.dealId !== dealId) return;
      if (room.round.crowdVotes[bot.id]) return;
      const valid = candidates.filter((c) => c.id !== bot.id);
      const pool = valid.length > 0 ? valid : candidates;
      if (pool.length === 0) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      performCrowdVote(room, bot.id, pick.id);
    }, delay);
    room.botTimers.push(t);
  });

  return true;
}

function performCrowdVote(room, voterId, targetId) {
  if (room.phase !== 'CROWD_VOTE' || !room.round) return false;
  const policeId = room.round.pendingPoliceId;
  if (voterId === policeId) return false;
  if (targetId === policeId) return false;
  if (room.round.crowdVotes[voterId]) return false;
  if (!room.players.some((p) => p.id === voterId)) return false;
  if (!room.players.some((p) => p.id === targetId)) return false;

  room.round.crowdVotes[voterId] = targetId;

  const nonPoliceCount = room.players.filter((p) => p.id !== policeId).length;
  const votedCount = Object.keys(room.round.crowdVotes).length;
  if (votedCount >= nonPoliceCount) {
    startSpotlightReveal(room);
  } else {
    broadcastRoomState(room);
  }
  return true;
}

function startSpotlightReveal(room) {
  if ((room.phase !== 'CROWD_VOTE' && room.phase !== 'DISCUSSION') || !room.round) return false;
  const policeSlip = room.round.slips.find((s) => s.roleId === 'police');
  const thiefSlip = room.round.slips.find((s) => s.roleId === 'thief');
  if (!policeSlip || !thiefSlip) return false;

  const policeId = room.round.pendingPoliceId || policeSlip.pickedBy;
  const accusedId = room.round.pendingAccusedId;
  if (!accusedId) return false;

  clearRoomTimers(room);

  const thiefId = thiefSlip.pickedBy;
  const caught = accusedId === thiefId;
  const policePoints = room.round.policePoints;
  const crowdVotes = { ...(room.round.crowdVotes || {}) };

  const pointsByPlayer = {};
  const basePointsByPlayer = {};
  const crowdBonusByPlayer = {};
  const crowdVoteCounts = {};
  const rolesByPlayer = {};

  for (const [, targetId] of Object.entries(crowdVotes)) {
    crowdVoteCounts[targetId] = (crowdVoteCounts[targetId] || 0) + 1;
  }

  for (const player of room.players) {
    const slipIdx = room.round.picksByPlayer[player.id];
    const slip = room.round.slips[slipIdx];
    rolesByPlayer[player.id] = slip.roleId;

    let basePts = slip.basePoints;
    if (!caught) {
      if (player.id === policeId) basePts = 0;
      else if (player.id === thiefId) basePts = policePoints;
    } else {
      if (player.id === policeId) basePts = policePoints;
      else if (player.id === thiefId) basePts = 0;
    }

    // Only innocent (non-Police, non-Thief) voters who point at the real Thief earn +10 bonus!
    const guessedRight =
      player.id !== policeId &&
      player.id !== thiefId &&
      crowdVotes[player.id] === thiefId;
    const bonusPts = guessedRight ? CROWD_BONUS_POINTS : 0;

    basePointsByPlayer[player.id] = basePts;
    crowdBonusByPlayer[player.id] = bonusPts;
    pointsByPlayer[player.id] = basePts + bonusPts;
    player.score += basePts + bonusPts;
  }

  const result = {
    roundNumber: room.round.roundNumber,
    policeId,
    thiefId,
    accusedId,
    caught,
    policePoints,
    pointsByPlayer,
    basePointsByPlayer,
    crowdBonusByPlayer,
    crowdVoteCounts,
    crowdVotes,
    rolesByPlayer
  };

  room.round.result = result;
  room.round.announcedPoliceId = policeId;
  room.round.crowdVoteDeadline = null;
  room.round.pendingSpotlight = {
    accusedId,
    policeId,
    caught
  };
  room.roundHistory.push(result);

  const accusedPlayer = room.players.find((p) => p.id === accusedId);
  const dealId = room.round.dealId;

  // Dramatic Spotlight & Drumroll phase before flipping everyone's role cards!
  room.phase = 'SPOTLIGHT';
  broadcastRoomState(room);
  io.to(room.code).emit('round:spotlight', {
    accusedId,
    policeId,
    caught,
    accusedName: accusedPlayer?.name || '',
    durationMs: SPOTLIGHT_MS
  });

  room.spotlightTimer = setTimeout(() => {
    if (room.phase !== 'SPOTLIGHT' || !room.round || room.round.dealId !== dealId) return;
    room.round.pendingSpotlight = null;
    room.phase = 'REVEAL';
    broadcastRoomState(room);
    io.to(room.code).emit('round:revealed', result);
  }, SPOTLIGHT_MS);

  return true;
}

function getNextBotDetails(room) {
  const usedNames = new Set(room.players.map((p) => p.name.toLowerCase()));
  const usedAvatars = new Set(room.players.map((p) => p.avatarId));
  const name = BOT_NAMES.find((n) => !usedNames.has(n.toLowerCase())) || `Bot ${room.players.length + 1}`;
  const avatar = AVATARS.find((a) => !usedAvatars.has(a.id)) || AVATARS[room.players.length % AVATARS.length];
  return { name, avatarId: avatar.id };
}

function scheduleRoomCleanupIfEmpty(room) {
  const hasRealConnected = room.players.some((p) => !p.isBot && p.connected);
  if (hasRealConnected) {
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
    return;
  }
  if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
  room.cleanupTimer = setTimeout(() => {
    const stillEmpty = !room.players.some((p) => !p.isBot && p.connected);
    if (stillEmpty) {
      clearRoomTimers(room);
      rooms.delete(room.code);
    }
  }, 5 * 60 * 1000);
}

io.on('connection', (socket) => {
  let activeRoomCode = null;
  let activePlayerId = null;

  socket.emit('audio:map', detectStaticAudioFiles());

  function getActiveRoom() {
    if (!activeRoomCode) return null;
    return rooms.get(activeRoomCode) || null;
  }

  function joinSocketToPlayer(room, player) {
    activeRoomCode = room.code;
    activePlayerId = player.id;
    player.socketId = socket.id;
    player.connected = true;
    socket.join(room.code);
    scheduleRoomCleanupIfEmpty(room);
  }

  socket.on('room:create', (payload = {}, cb) => {
    const code = generateRoomCode();
    const playerId = makeId('p');
    const token = makeId('t');
    const name = sanitizeName(payload.name, 'Host');
    const avatarId = AVATARS.some((a) => a.id === payload.avatarId) ? payload.avatarId : AVATARS[0].id;

    const hostPlayer = {
      id: playerId,
      token,
      socketId: socket.id,
      name,
      avatarId,
      isBot: false,
      connected: true,
      score: 0
    };

    const room = {
      code,
      hostId: playerId,
      phase: 'LOBBY',
      settings: sanitizeSettings(payload.settings),
      players: [hostPlayer],
      round: null,
      roundHistory: [],
      autoPickTimer: null,
      accusationTimer: null,
      crowdVoteTimer: null,
      spotlightTimer: null,
      botTimers: [],
      cleanupTimer: null
    };

    rooms.set(code, room);
    joinSocketToPlayer(room, hostPlayer);
    broadcastRoomState(room);

    cb?.({
      ok: true,
      roomCode: code,
      playerId,
      token
    });
  });

  socket.on('room:join', (payload = {}, cb) => {
    const code = String(payload.code || '').trim();
    const room = rooms.get(code);
    if (!room) {
      return cb?.({ ok: false, error: 'roomNotFound' });
    }
    if (room.phase !== 'LOBBY') {
      return cb?.({ ok: false, error: 'gameInProgress' });
    }
    if (room.players.length >= MAX_PLAYERS) {
      return cb?.({ ok: false, error: 'roomFull' });
    }

    const playerId = makeId('p');
    const token = makeId('t');
    const name = sanitizeName(payload.name, `Player ${room.players.length + 1}`);
    const usedAvatars = new Set(room.players.map((p) => p.avatarId));
    let avatarId = AVATARS.some((a) => a.id === payload.avatarId) ? payload.avatarId : null;
    if (!avatarId || usedAvatars.has(avatarId)) {
      const free = AVATARS.find((a) => !usedAvatars.has(a.id));
      avatarId = avatarId || free?.id || AVATARS[0].id;
    }

    const player = {
      id: playerId,
      token,
      socketId: socket.id,
      name,
      avatarId,
      isBot: false,
      connected: true,
      score: 0
    };

    room.players.push(player);
    joinSocketToPlayer(room, player);
    broadcastRoomState(room);

    cb?.({
      ok: true,
      roomCode: code,
      playerId,
      token
    });
  });

  socket.on('room:rejoin', (payload = {}, cb) => {
    const code = String(payload.roomCode || '').trim();
    const room = rooms.get(code);
    if (!room) return cb?.({ ok: false, error: 'roomNotFound' });

    const player = room.players.find(
      (p) => !p.isBot && p.id === payload.playerId && p.token === payload.token
    );
    if (!player) return cb?.({ ok: false, error: 'roomNotFound' });

    joinSocketToPlayer(room, player);
    broadcastRoomState(room);
    cb?.({ ok: true, roomCode: code, playerId: player.id });
  });

  socket.on('room:updateSettings', (payload = {}) => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'LOBBY') return;
    room.settings = sanitizeSettings({ ...room.settings, ...payload });
    broadcastRoomState(room);
  });

  socket.on('room:addBot', (_, cb) => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'LOBBY') return;
    if (room.players.length >= MAX_PLAYERS) {
      return cb?.({ ok: false, error: 'roomFull' });
    }
    const details = getNextBotDetails(room);
    room.players.push({
      id: makeId('bot'),
      token: null,
      socketId: null,
      name: details.name,
      avatarId: details.avatarId,
      isBot: true,
      connected: true,
      score: 0
    });
    broadcastRoomState(room);
    cb?.({ ok: true });
  });

  socket.on('room:removeBots', () => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'LOBBY') return;
    room.players = room.players.filter((p) => !p.isBot);
    broadcastRoomState(room);
  });

  socket.on('room:kickPlayer', ({ targetId } = {}) => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'LOBBY') return;
    if (targetId === room.hostId) return;
    const target = room.players.find((p) => p.id === targetId);
    if (!target) return;
    if (target.socketId) {
      io.to(target.socketId).emit('room:kicked');
    }
    room.players = room.players.filter((p) => p.id !== targetId);
    broadcastRoomState(room);
  });

  socket.on('game:start', (_, cb) => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'LOBBY') return;
    if (room.players.length < MIN_PLAYERS) {
      return cb?.({ ok: false, error: 'needMorePlayers' });
    }
    room.players.forEach((p) => { p.score = 0; });
    room.roundHistory = [];
    startRound(room, 1);
    cb?.({ ok: true });
  });

  socket.on('round:pickSlip', ({ slipIndex } = {}, cb) => {
    const room = getActiveRoom();
    if (!room || !activePlayerId) return;
    const ok = performPickSlip(room, activePlayerId, Number(slipIndex));
    cb?.({ ok });
  });

  socket.on('round:autoPickRemaining', () => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'PICKING') return;
    assignRemainingSlips(room);
  });

  socket.on('round:announcePolice', (_, cb) => {
    const room = getActiveRoom();
    if (!room || room.phase !== 'DISCUSSION' || !room.round) return;
    const policeSlip = room.round.slips.find((s) => s.roleId === 'police');
    if (!policeSlip || policeSlip.pickedBy !== activePlayerId) {
      return cb?.({ ok: false });
    }
    if (room.round.announcedPoliceId !== activePlayerId) {
      room.round.announcedPoliceId = activePlayerId;
      const p = room.players.find((x) => x.id === activePlayerId);
      io.to(room.code).emit('round:policeAnnounced', {
        playerId: activePlayerId,
        name: p?.name || 'Police'
      });
      broadcastRoomState(room);
    }
    cb?.({ ok: true });
  });

  socket.on('round:accuse', ({ targetId } = {}, cb) => {
    const room = getActiveRoom();
    if (!room || room.phase !== 'DISCUSSION') return cb?.({ ok: false });
    const ok = startCrowdVote(room, activePlayerId, targetId);
    cb?.({ ok });
  });

  socket.on('round:crowdVote', ({ targetId } = {}, cb) => {
    const room = getActiveRoom();
    if (!room || room.phase !== 'CROWD_VOTE') return cb?.({ ok: false });
    const ok = performCrowdVote(room, activePlayerId, targetId);
    cb?.({ ok });
  });

  socket.on('round:skipCrowdVote', (_, cb) => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'CROWD_VOTE') {
      return cb?.({ ok: false });
    }
    const ok = startSpotlightReveal(room);
    cb?.({ ok });
  });

  socket.on('round:next', () => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId || room.phase !== 'REVEAL') return;
    const completed = room.round ? room.round.roundNumber : 0;
    if (completed >= room.settings.totalRounds) {
      room.phase = 'FINISHED';
      broadcastRoomState(room);
    } else {
      startRound(room, completed + 1);
    }
  });

  socket.on('round:redeal', () => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId) return;
    if (room.phase !== 'PICKING' && room.phase !== 'DISCUSSION' && room.phase !== 'CROWD_VOTE') return;
    const roundNum = room.round ? room.round.roundNumber : 1;
    startRound(room, roundNum);
  });

  socket.on('game:playAgain', () => {
    const room = getActiveRoom();
    if (!room || room.hostId !== activePlayerId) return;
    clearRoomTimers(room);
    room.phase = 'LOBBY';
    room.round = null;
    room.roundHistory = [];
    room.players.forEach((p) => { p.score = 0; });
    broadcastRoomState(room);
  });

  socket.on('room:getQr', async ({ url } = {}, cb) => {
    const text = String(url || '');
    if (!text || text.length > 500) return cb?.({ ok: false });
    try {
      const svg = await QRCode.toString(text, {
        type: 'svg',
        margin: 1,
        width: 220,
        color: { dark: '#2b190f', light: '#faf3e3' }
      });
      cb?.({ ok: true, svg });
    } catch {
      cb?.({ ok: false });
    }
  });

  socket.on('room:leave', () => {
    const room = getActiveRoom();
    if (!room || !activePlayerId) return;
    socket.leave(room.code);
    if (room.phase === 'LOBBY') {
      room.players = room.players.filter((p) => p.id !== activePlayerId);
      if (room.hostId === activePlayerId) {
        const nextHuman = room.players.find((p) => !p.isBot);
        room.hostId = nextHuman ? nextHuman.id : null;
      }
      if (!room.players.some((p) => !p.isBot)) {
        clearRoomTimers(room);
        rooms.delete(room.code);
      } else {
        broadcastRoomState(room);
      }
    } else {
      const p = room.players.find((x) => x.id === activePlayerId);
      if (p) p.connected = false;
      broadcastRoomState(room);
      scheduleRoomCleanupIfEmpty(room);
    }
    activeRoomCode = null;
    activePlayerId = null;
  });

  socket.on('disconnect', () => {
    const room = getActiveRoom();
    if (!room || !activePlayerId) return;
    const p = room.players.find((x) => x.id === activePlayerId);
    if (p && p.socketId === socket.id) {
      p.connected = false;
      p.socketId = null;
      broadcastRoomState(room);
      scheduleRoomCleanupIfEmpty(room);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const urls = getLocalUrls(PORT);
  console.log('\n===================================================');
  console.log('  കള്ളനും പോലീസും (Kallanum Polisum) is LIVE!');
  console.log('  100% Free Local Wi-Fi Multiplayer Server');
  console.log('---------------------------------------------------');
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const entry of urls) {
    console.log(`  Wi-Fi:   ${entry.url}   (${entry.interface})`);
  }
  console.log('===================================================\n');
});
