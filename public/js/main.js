import { ALL_ROLES, HIERARCHY_ROLES, ROLE_MAP, SPECIAL_ROLES, getRoleDesc, getRoleName } from '/shared/roles.js';
import { AVATARS, AVATAR_MAP } from '/shared/avatars.js';
import { I18N, t } from '/shared/i18n.js';
import { KallanumScene3D } from './scene3d.js';
import { getAvatarPortraitUrl } from './textures.js';
import { sfx } from './sound.js';

const SESSION_KEY = 'kp_session_v1';
const LANG_KEY = 'kp_lang_v1';

// App state
let lang = localStorage.getItem(LANG_KEY) === 'ml' ? 'ml' : 'en';
let formMode = 'create'; // 'create' | 'join'
let selectedAvatarId = AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
let roomState = null;
let serverInfo = null;
let secretVisible = true;
let lastDealId = null;
let pendingAccuseId = null;
let countdownTimer = null;
let lastTickSec = null;
let spotlightVerdictTimer = null;
let revealCollapsed = false;
let lobbyTab = 'players';

// DOM helper
const $ = (id) => document.getElementById(id);

function svgIcon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

// Initialize 3D scene immediately on the welcome table
const scene3d = new KallanumScene3D($('scene-container'), {
  onSlipClick: (slipIndex) => {
    if (!roomState || roomState.phase !== 'PICKING' || roomState.myAssignment) return;
    sfx.playPick();
    socket.emit('round:pickSlip', { slipIndex }, (res) => {
      if (res?.ok) {
        secretVisible = true;
      }
    });
  },
  onSeatClick: (playerId) => {
    if (!roomState || roomState.phase !== 'DISCUSSION') return;
    if (roomState.myAssignment?.roleId !== 'police') return;
    if (playerId === roomState.youId) return;
    openAccuseModal(playerId);
  }
});
scene3d.showPreviewTable();

// Socket.IO connection
const socket = window.io({
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000
});

// Unlock mobile Web Audio / HTML5 Audio on first user interaction so every player hears server events
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true, passive: true });
document.addEventListener('keydown', () => sfx.unlock(), { once: true, passive: true });

// Fetch server LAN URLs & custom audio files
async function loadServerInfo() {
  try {
    const res = await fetch('/api/server-info');
    if (res.ok) {
      serverInfo = await res.json();
      renderLobby();
    }
  } catch {
    // Fallback to window.location.origin
  }
}
loadServerInfo();

async function loadAudioFiles() {
  try {
    const res = await fetch('/api/audio-files');
    if (res.ok) {
      const map = await res.json();
      sfx.setStaticAudioMap(map);
    }
  } catch {
    // Socket.IO audio:map also delivers this
  }
}
loadAudioFiles();

socket.on('audio:map', (map) => {
  sfx.setStaticAudioMap(map);
});

function getShareBaseUrl() {
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (isLocal && serverInfo?.primaryUrl) return serverInfo.primaryUrl;
  return window.location.origin;
}

function getShareJoinUrl(code) {
  return `${getShareBaseUrl()}/?code=${encodeURIComponent(code)}`;
}

// Toast notifications
function showToast(message, variant = 'default', duration = 3400) {
  const container = $('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.22s';
    setTimeout(() => el.remove(), 240);
  }, duration);
}

// Language switching
function setLanguage(nextLang) {
  lang = nextLang === 'ml' ? 'ml' : 'en';
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang;
  $('lang-en').classList.toggle('active', lang === 'en');
  $('lang-ml').classList.toggle('active', lang === 'ml');
  applyTranslations();
  renderAll();
  if (roomState) {
    scene3d.updateState(roomState, lang);
  }
}

function applyTranslations() {
  $('home-title').textContent = t(lang, 'appTitle');
  $('home-subtitle').textContent = t(lang, 'appSubtitle');
  $('home-tagline').textContent = lang === 'ml'
    ? '15 പേർക്ക് വരെ · കള്ളനെ പിടിക്കൂ · വിജയിയാകൂ'
    : 'Up to 15 players · Find the thief · Rule the table';
  $('lbl-create-room').textContent = t(lang, 'createRoom');
  $('lbl-join-room').textContent = t(lang, 'joinRoom');
  $('lbl-lan-note').textContent = t(lang, 'lanNote');
  $('lbl-offline-ready').textContent = t(lang, 'offlineReady');
  $('lbl-your-name').textContent = t(lang, 'yourName');
  $('input-name').placeholder = t(lang, 'namePlaceholder');
  $('lbl-room-code').textContent = t(lang, 'roomCode');
  $('input-code').placeholder = t(lang, 'codePlaceholder');
  $('lbl-choose-avatar').textContent = t(lang, 'chooseAvatar');
  $('lbl-back').textContent = t(lang, 'back');
  $('lbl-form-submit').textContent = formMode === 'create' ? t(lang, 'startRoom') : t(lang, 'enterGame');
  $('home-form-heading').textContent = formMode === 'create' ? t(lang, 'createRoom') : t(lang, 'joinRoom');

  $('lbl-tab-players').textContent = t(lang, 'players');
  $('lbl-tab-settings').textContent = t(lang, 'settings');
  $('lbl-lobby-title').textContent = t(lang, 'lobby');
  $('lbl-share-hint').textContent = t(lang, 'shareCodeHint');
  $('lbl-copy-link').textContent = t(lang, 'copyLink');
  $('lbl-open-qr').textContent = t(lang, 'openQr');
  $('lbl-players').textContent = t(lang, 'players');
  $('lbl-add-bot').textContent = t(lang, 'addBot');
  $('lbl-remove-bots').textContent = t(lang, 'removeBots');
  $('lbl-settings').textContent = t(lang, 'settings');
  $('lbl-rounds').textContent = t(lang, 'roundsLabel');
  $('lbl-pick-mode').textContent = t(lang, 'pickModeLabel');
  $('btn-mode-manual').textContent = t(lang, 'pickManual');
  $('btn-mode-auto').textContent = t(lang, 'pickAuto');
  $('lbl-police-pts').textContent = t(lang, 'policePtsLabel');
  $('btn-police-fixed').textContent = t(lang, 'policeFixed');
  $('btn-police-random').textContent = t(lang, 'policeRandom');
  $('lbl-auto-timer').textContent = t(lang, 'autoTimerLabel');
  $('opt-timer-off').textContent = t(lang, 'timerOff');
  $('lbl-accusation-timer').textContent = t(lang, 'accusationTimerLabel');
  $('opt-accuse-timer-off').textContent = t(lang, 'timerOff');
  $('lbl-audio-mode').textContent = t(lang, 'audioModeLabel');
  $('btn-audio-mp3').textContent = t(lang, 'audioModeMp3');
  $('btn-audio-sfx').textContent = t(lang, 'audioModeSfx');
  $('btn-audio-off').textContent = t(lang, 'audioModeOff');
  $('lbl-roles-in-play').textContent = t(lang, 'rolesInPlay');
  $('lbl-start-game').textContent = t(lang, 'startGame');
  $('lbl-start-game-mobile').textContent = t(lang, 'startGame');

  $('lbl-mm-players').textContent = t(lang, 'players');
  $('lbl-mm-scoreboard').textContent = t(lang, 'scoreboard');
  $('lbl-mm-roles').textContent = t(lang, 'roleHierarchy');
  $('lbl-mm-sound').textContent = sfx.muted ? t(lang, 'soundOff') : t(lang, 'soundOn');
  $('lbl-mm-leave').textContent = t(lang, 'leaveRoom');

  $('lbl-players-modal-title').textContent = lang === 'ml' ? 'കളിക്കാരുടെ നില' : 'Players Status';
  $('lbl-your-secret').textContent = t(lang, 'yourSecretRole');
  $('lbl-police-title').textContent = t(lang, 'policeActionTitle');
  $('lbl-police-hint').textContent = t(lang, 'policeActionHint');
  $('lbl-quick-suspect').textContent = t(lang, 'quickPickSuspect');
  $('lbl-crowd-title').textContent = t(lang, 'crowdVoteTitle');
  $('lbl-crowd-pick-prompt').textContent = t(lang, 'crowdVotePickLabel');
  $('lbl-skip-crowd-vote').textContent = t(lang, 'crowdVoteRevealNow');
  $('lbl-auto-pick-remaining').textContent = t(lang, 'autoPickRemaining');
  $('lbl-redeal').textContent = t(lang, 'redealRound');

  $('lbl-reveal-scoreboard').textContent = t(lang, 'scoreboard');
  $('th-rev-player').textContent = t(lang, 'player');
  $('th-rev-role').textContent = lang === 'ml' ? 'കഥാപാത്രം' : 'Role';
  $('th-rev-round').textContent = t(lang, 'thisRound');
  $('th-rev-total').textContent = t(lang, 'total');

  $('lbl-accuse-title').textContent = t(lang, 'accuseConfirmTitle');
  $('btn-accuse-cancel').textContent = t(lang, 'cancel');
  $('btn-accuse-confirm').textContent = t(lang, 'confirmArrest');

  $('lbl-sb-title').textContent = t(lang, 'scoreboard');
  $('lbl-roles-modal-title').textContent = t(lang, 'roleHierarchy');
  $('lbl-rules-title').textContent = t(lang, 'rulesTitle');
  $('lbl-awards-title').textContent = t(lang, 'awardsTitle');
  $('lbl-play-again').textContent = t(lang, 'playAgain');
  $('lbl-finished-leave').textContent = t(lang, 'leaveRoom');
  $('btn-close-qr').textContent = t(lang, 'close');
  $('lbl-qr-title').textContent = lang === 'ml' ? 'ചേരാൻ സ്കാൻ ചെയ്യുക' : 'Scan to Join';
}

// Mobile overflow menu helper
function closeMobileMenu() {
  $('mobile-menu').hidden = true;
}

function toggleMobileMenu(e) {
  e.stopPropagation();
  sfx.playClick();
  $('mobile-menu').hidden = !$('mobile-menu').hidden;
}

// Lobby tabs helper (for small phones)
function setLobbyTab(tab) {
  lobbyTab = tab === 'settings' ? 'settings' : 'players';
  $('tab-lobby-players').classList.toggle('active', lobbyTab === 'players');
  $('tab-lobby-settings').classList.toggle('active', lobbyTab === 'settings');
  $('tab-lobby-players').setAttribute('aria-selected', String(lobbyTab === 'players'));
  $('tab-lobby-settings').setAttribute('aria-selected', String(lobbyTab === 'settings'));
  $('lobby-panel-players').classList.toggle('active-tab', lobbyTab === 'players');
  $('lobby-panel-settings').classList.toggle('active-tab', lobbyTab === 'settings');
}

// Reveal drawer collapse/expand toggle (for small phones!)
function setRevealCollapsed(next) {
  revealCollapsed = Boolean(next);
  $('view-reveal').classList.toggle('collapsed', revealCollapsed);
  $('btn-reveal-collapse').setAttribute('aria-expanded', String(!revealCollapsed));
  $('reveal-collapse-icon').innerHTML = `<use href="#i-${revealCollapsed ? 'chevron-up' : 'chevron-down'}"/>`;
}

// Avatar picker grid on Home form
function renderAvatarPicker() {
  const container = $('avatar-picker');
  container.innerHTML = '';
  AVATARS.forEach((av) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `avatar-choice ${av.id === selectedAvatarId ? 'selected' : ''}`;
    btn.innerHTML = `
      <span class="avatar-swatch"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="${escapeHtml(av.name)}" /></span>
      <span class="avatar-label">${av.name}</span>
    `;
    btn.addEventListener('click', () => {
      sfx.playClick();
      selectedAvatarId = av.id;
      renderAvatarPicker();
    });
    container.appendChild(btn);
  });
}

function openHomeForm(mode, prefillCode = '') {
  formMode = mode;
  $('home-form-backdrop').hidden = false;
  $('row-room-code').hidden = mode !== 'join';
  $('input-code').required = mode === 'join';
  if (prefillCode) $('input-code').value = prefillCode;
  $('lbl-form-submit').textContent = mode === 'create' ? t(lang, 'startRoom') : t(lang, 'enterGame');
  $('home-form-heading').textContent = mode === 'create' ? t(lang, 'createRoom') : t(lang, 'joinRoom');
  $('home-form-band').className = `dialog-band ${mode === 'create' ? 'band-green' : 'band-yellow'}`;
  $('btn-form-submit').className = `btn btn-lg ${mode === 'create' ? 'btn-green' : 'btn-yellow'}`;
  $('home-error').hidden = true;
  renderAvatarPicker();
  setTimeout(() => $('input-name').focus(), 40);
}

function closeHomeForm() {
  $('home-form-backdrop').hidden = true;
  $('home-error').hidden = true;
}

// Session save/restore for mobile refreshes
function saveSession(roomCode, playerId, token) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ roomCode, playerId, token }));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

// Render functions
function renderAll() {
  const hasRoom = Boolean(roomState);
  const inGame = hasRoom && roomState.phase !== 'LOBBY';

  $('view-home').hidden = hasRoom;
  $('topbar-meta').hidden = !hasRoom;
  $('btn-players').hidden = !inGame;
  $('btn-scoreboard').hidden = !inGame;
  $('btn-leave').hidden = !hasRoom;
  $('btn-reset-cam').hidden = !(hasRoom && (roomState.phase === 'PICKING' || roomState.phase === 'DISCUSSION' || roomState.phase === 'CROWD_VOTE' || roomState.phase === 'REVEAL'));

  // Mobile overflow menu mirrors
  $('mobile-menu-meta').hidden = !hasRoom;
  $('mm-players').hidden = !inGame;
  $('mm-scoreboard').hidden = !inGame;
  $('mm-leave').hidden = !hasRoom;

  if (!hasRoom) {
    $('view-lobby').hidden = true;
    $('view-game').hidden = true;
    $('spotlight-overlay').hidden = true;
    $('view-reveal').hidden = true;
    $('view-finished').hidden = true;
    return;
  }

  $('hud-room-code').textContent = roomState.roomCode;
  $('mobile-menu-code').textContent = roomState.roomCode;

  const hasRound = roomState.phase !== 'LOBBY' && roomState.round;
  $('hud-round-chip').hidden = !hasRound;
  if (hasRound) {
    const roundStr = `${t(lang, 'round')} ${roomState.round.roundNumber} ${t(lang, 'of')} ${roomState.settings.totalRounds}`;
    $('hud-round-text').textContent = roundStr;
    $('mobile-menu-round').textContent = roundStr;
  } else {
    $('mobile-menu-round').textContent = `${roomState.players.length}/15`;
  }

  const isGameHudPhase =
    roomState.phase === 'PICKING' ||
    roomState.phase === 'DISCUSSION' ||
    roomState.phase === 'CROWD_VOTE';

  $('view-lobby').hidden = roomState.phase !== 'LOBBY';
  $('view-game').hidden = !isGameHudPhase;
  $('spotlight-overlay').hidden = roomState.phase !== 'SPOTLIGHT';
  $('view-reveal').hidden = roomState.phase !== 'REVEAL';
  $('view-finished').hidden = roomState.phase !== 'FINISHED';

  if (roomState.phase === 'LOBBY') renderLobby();
  if (isGameHudPhase) renderGameHud();
  if (roomState.phase === 'REVEAL') renderReveal();
  if (roomState.phase === 'FINISHED') renderFinished();
  if (!$('modal-players').hidden) renderPlayersStatusModal();
}

function renderLobby() {
  if (!roomState || roomState.phase !== 'LOBBY') return;
  const isHost = roomState.hostId === roomState.youId;
  const count = roomState.players.length;

  $('lobby-code').textContent = roomState.roomCode;
  $('lobby-count').textContent = `${count} / 15`;
  $('tab-players-count').textContent = String(count);
  $('lobby-lan-url').textContent = getShareJoinUrl(roomState.roomCode);

  // Bot controls for host
  $('lobby-bot-controls').hidden = !isHost;
  const hasBots = roomState.players.some((p) => p.isBot);
  $('btn-remove-bots').hidden = !hasBots;
  $('btn-add-bot').disabled = count >= 15;

  // Players list
  const list = $('lobby-players');
  list.innerHTML = '';
  roomState.players.forEach((p) => {
    const av = AVATAR_MAP[p.avatarId] || AVATARS[0];
    const row = document.createElement('div');
    row.className = `player-row ${p.connected ? '' : 'offline'}`;
    row.innerHTML = `
      <div class="player-row-left">
        <span class="player-avatar-dot"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="" /></span>
        <span class="player-row-name">${escapeHtml(p.name)}</span>
        ${p.isHost ? `<span class="mini-badge badge-host">${t(lang, 'hostBadge')}</span>` : ''}
        ${p.id === roomState.youId ? `<span class="mini-badge badge-you">${t(lang, 'youBadge')}</span>` : ''}
        ${p.isBot ? `<span class="mini-badge badge-bot">${t(lang, 'botBadge')}</span>` : ''}
      </div>
      ${isHost && !p.isHost ? `<button type="button" class="kick-btn" data-kick="${p.id}" title="${t(lang, 'kick')}" aria-label="${t(lang, 'kick')}">${svgIcon('close', 'icon-sm')}</button>` : ''}
    `;
    const kickBtn = row.querySelector('[data-kick]');
    if (kickBtn) {
      kickBtn.addEventListener('click', () => {
        socket.emit('room:kickPlayer', { targetId: p.id });
      });
    }
    list.appendChild(row);
  });

  // Settings sync
  const s = roomState.settings;
  $('sel-rounds').value = String(s.totalRounds);
  $('sel-rounds').disabled = !isHost;

  $('btn-mode-manual').classList.toggle('active', s.pickMode === 'manual');
  $('btn-mode-auto').classList.toggle('active', s.pickMode === 'auto');
  $('btn-mode-manual').disabled = !isHost;
  $('btn-mode-auto').disabled = !isHost;

  $('btn-police-fixed').classList.toggle('active', s.policePointsMode !== 'random');
  $('btn-police-random').classList.toggle('active', s.policePointsMode === 'random');
  $('btn-police-fixed').disabled = !isHost;
  $('btn-police-random').disabled = !isHost;

  $('row-police-value').hidden = s.policePointsMode === 'random';
  $('range-police-value').value = String(s.policePointsValue);
  $('range-police-value').disabled = !isHost;
  $('val-police-points').textContent = String(s.policePointsValue);

  $('row-auto-timer').hidden = s.pickMode === 'auto';
  $('sel-timer').value = String(s.autoPickSeconds);
  $('sel-timer').disabled = !isHost;

  $('sel-accusation-timer').value = String(s.accusationSeconds || 0);
  $('sel-accusation-timer').disabled = !isHost;

  const audioMode = ['mp3', 'sfx', 'off'].includes(s.audioMode) ? s.audioMode : 'mp3';
  $('btn-audio-mp3').classList.toggle('active', audioMode === 'mp3');
  $('btn-audio-sfx').classList.toggle('active', audioMode === 'sfx');
  $('btn-audio-off').classList.toggle('active', audioMode === 'off');
  $('btn-audio-mp3').disabled = !isHost;
  $('btn-audio-sfx').disabled = !isHost;
  $('btn-audio-off').disabled = !isHost;
  $('audio-mode-hint').textContent = t(
    lang,
    audioMode === 'off' ? 'audioHintOff' : audioMode === 'sfx' ? 'audioHintSfx' : 'audioHintMp3'
  );

  // Roles preview matching current player count
  const previewCount = Math.max(3, Math.min(15, count));
  const activeRoles = [
    ...HIERARCHY_ROLES.slice(0, previewCount - 2),
    SPECIAL_ROLES.police,
    SPECIAL_ROLES.thief
  ];
  const chips = $('lobby-roles-chips');
  chips.innerHTML = '';
  activeRoles.forEach((r) => {
    const ptsLabel = r.id === 'police'
      ? (s.policePointsMode === 'random' ? '100–200' : s.policePointsValue)
      : r.defaultPoints;
    const chip = document.createElement('span');
    chip.className = 'role-chip';
    chip.innerHTML = `${r.emoji} ${escapeHtml(lang === 'ml' ? r.nameMl : r.nameEn)} <strong class="tabular">${ptsLabel}</strong>`;
    chips.appendChild(chip);
  });

  // Start buttons & hints (both desktop and mobile Players tab!)
  $('btn-start-game').hidden = !isHost;
  $('btn-start-game').disabled = count < 3;
  $('btn-start-game-mobile').hidden = !isHost;
  $('btn-start-game-mobile').disabled = count < 3;
  const hintMsg = isHost ? (count < 3 ? t(lang, 'needMorePlayers') : '') : t(lang, 'waitingForHost');
  $('lobby-status-hint').textContent = hintMsg;
  $('lobby-status-hint-mobile').textContent = hintMsg;
}

function renderPlayersStatusModal() {
  if (!roomState) return;
  const round = roomState.round;
  const total = roomState.players.length;
  const picked = round ? round.pickedCount : 0;

  if (roomState.phase === 'PICKING') {
    $('players-status-summary').textContent = `${picked} / ${total} ${t(lang, 'pickedCount')}`;
  } else if (roomState.phase === 'DISCUSSION') {
    const ann = roomState.players.find((p) => p.id === round?.announcedPoliceId);
    $('players-status-summary').textContent = ann
      ? `${ann.name} ${t(lang, 'policeAnnouncedToast')}`
      : t(lang, 'discussionHint');
  } else {
    $('players-status-summary').textContent = `${total} ${t(lang, 'players')}`;
  }

  const list = $('modal-players-list');
  list.innerHTML = '';
  const sorted = [...roomState.players].sort((a, b) => b.score - a.score);
  sorted.forEach((p) => {
    const av = AVATAR_MAP[p.avatarId] || AVATARS[0];
    let statusBadge = '';
    if (roomState.phase === 'PICKING') {
      statusBadge = p.hasPicked
        ? `<span class="mini-badge badge-picked">${lang === 'ml' ? 'എടുത്തു' : 'Picked'}</span>`
        : `<span class="mini-badge badge-waiting">${lang === 'ml' ? 'ചിന്തിക്കുന്നു…' : 'Picking…'}</span>`;
    } else if (p.policeAnnounced) {
      statusBadge = `<span class="mini-badge badge-host">${lang === 'ml' ? 'പോലീസ്' : 'Police'}</span>`;
    }

    const row = document.createElement('div');
    row.className = `player-row ${p.connected ? '' : 'offline'}`;
    row.innerHTML = `
      <div class="player-row-left">
        <span class="player-avatar-dot"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="" /></span>
        <div>
          <div class="player-row-name">${escapeHtml(p.name)} ${p.id === roomState.youId ? `<span class="mini-badge badge-you">${t(lang, 'youBadge')}</span>` : ''}</div>
          <small class="tabular" style="color:var(--ink-muted);font-weight:700">${p.score} ${t(lang, 'pointsUnit')}</small>
        </div>
      </div>
      <div>${statusBadge}</div>
    `;
    list.appendChild(row);
  });
}

function renderGameHud() {
  if (!roomState || !roomState.round) return;
  const round = roomState.round;
  const isHost = roomState.hostId === roomState.youId;
  const myAssign = roomState.myAssignment;
  const isPolice = myAssign?.roleId === 'police';
  const banner = $('status-banner');
  const statusExtra = $('status-extra');
  banner.classList.remove('police-alert', 'crowd-alert');
  statusExtra.classList.remove('urgent');

  clearInterval(countdownTimer);
  countdownTimer = null;
  statusExtra.textContent = '';

  if (roomState.phase === 'PICKING') {
    lastTickSec = null;
    const picked = round.pickedCount;
    const total = round.totalCount;

    if (round.pickMode === 'auto') {
      $('status-title').textContent = t(lang, 'pickingAutoHint');
      $('status-hint').textContent = `${t(lang, 'round')} ${round.roundNumber} / ${roomState.settings.totalRounds}`;
    } else if (!myAssign) {
      $('status-title').textContent = t(lang, 'pickingTitle');
      $('status-hint').textContent = t(lang, 'pickingHint');
    } else {
      $('status-title').textContent = t(lang, 'alreadyPicked');
      $('status-hint').textContent = `${picked} / ${total} ${t(lang, 'pickedCount')}`;
    }

    const updateTimer = () => {
      if (round.autoPickDeadline) {
        const secs = Math.max(0, Math.ceil((round.autoPickDeadline - Date.now()) / 1000));
        statusExtra.textContent = `${picked}/${total} · ${secs}s`;
        statusExtra.classList.toggle('urgent', secs <= 10 && secs > 0);
      } else {
        statusExtra.textContent = `${picked}/${total}`;
      }
    };
    updateTimer();
    if (round.autoPickDeadline) {
      countdownTimer = setInterval(updateTimer, 500);
    }
  } else if (roomState.phase === 'DISCUSSION') {
    if (isPolice) {
      banner.classList.add('police-alert');
      $('status-title').textContent = t(lang, 'policeActionTitle');
      $('status-hint').textContent = t(lang, 'pickAFace');
    } else {
      const announced = roomState.players.find((p) => p.id === round.announcedPoliceId);
      $('status-title').textContent = t(lang, 'discussionTitle');
      $('status-hint').textContent = announced
        ? `${announced.name} ${t(lang, 'policeAnnouncedToast')}`
        : t(lang, 'discussionHint');
    }

    const updateAccuseTimer = () => {
      if (round.accusationDeadline) {
        const secs = Math.max(0, Math.ceil((round.accusationDeadline - Date.now()) / 1000));
        statusExtra.textContent = `⏱ ${secs}s`;
        statusExtra.classList.toggle('urgent', secs <= 10);
        if (secs <= 10 && secs > 0 && secs !== lastTickSec) {
          lastTickSec = secs;
          sfx.playTick(secs <= 5);
        }
      } else {
        lastTickSec = null;
        statusExtra.textContent = isPolice
          ? `${round.policePoints} ${t(lang, 'pointsUnit')}`
          : `${t(lang, 'round')} ${round.roundNumber}`;
      }
    };
    updateAccuseTimer();
    if (round.accusationDeadline) {
      countdownTimer = setInterval(updateAccuseTimer, 300);
    }
  } else if (roomState.phase === 'CROWD_VOTE') {
    banner.classList.add('crowd-alert');
    const accused = roomState.players.find((p) => p.id === round.crowdAccusedId);
    const accusedName = accused?.name || '?';
    $('status-title').textContent = t(lang, 'crowdVoteTitle');
    $('status-hint').textContent = t(lang, 'crowdVoteHint').replace('{name}', accusedName);

    const updateVoteTimer = () => {
      if (round.crowdVoteDeadline) {
        const secs = Math.max(0, Math.ceil((round.crowdVoteDeadline - Date.now()) / 1000));
        statusExtra.textContent = `⏱ ${secs}s`;
        statusExtra.classList.toggle('urgent', secs <= 5);
        if (secs <= 5 && secs > 0 && secs !== lastTickSec) {
          lastTickSec = secs;
          sfx.playTick(true);
        }
      } else {
        statusExtra.textContent = `${round.crowdVoteCount}/${round.crowdVoteTotal}`;
      }
    };
    updateVoteTimer();
    if (round.crowdVoteDeadline) {
      countdownTimer = setInterval(updateVoteTimer, 300);
    }
  }

  // Quick-Pick Folded Paper Slip Tray (shown ONLY when manual picking and player hasn't picked yet!)
  const showSlipTray = roomState.phase === 'PICKING' && round.pickMode === 'manual' && !myAssign;
  $('slip-tray').hidden = !showSlipTray;
  if (showSlipTray) {
    $('lbl-slip-tray-title').textContent = lang === 'ml'
      ? 'മേശയിലോ താഴെയോ ഒരു ചീട്ട് തിരഞ്ഞെടുക്കുക:'
      : 'Tap a slip on the table or pick below:';
    const grid = $('slip-tray-grid');
    grid.innerHTML = '';
    round.slips.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const taken = Boolean(s.pickedBy);
      btn.className = `slip-btn ${taken ? 'taken' : ''}`;
      btn.disabled = taken;
      btn.innerHTML = `
        <span class="slip-wax" aria-hidden="true"></span>
        <span class="slip-num tabular">#${s.index + 1}</span>
      `;
      if (!taken) {
        btn.addEventListener('click', () => {
          sfx.playPick();
          socket.emit('round:pickSlip', { slipIndex: s.index }, (res) => {
            if (res?.ok) secretVisible = true;
          });
        });
      }
      grid.appendChild(btn);
    });
  }

  // Secret role peek card
  $('my-role-dock').hidden = !myAssign;
  if (myAssign) {
    const role = ROLE_MAP[myAssign.roleId];
    if (secretVisible) {
      $('secret-emoji').textContent = role.emoji;
      $('secret-role-name').textContent = getRoleName(myAssign.roleId, lang);
      $('secret-role-pts').textContent = `${myAssign.basePoints} ${t(lang, 'pointsUnit')}`;
      $('lbl-peek-toggle').textContent = t(lang, 'hideRole');
      $('secret-tip').hidden = false;
      $('secret-tip').textContent = `${getRoleDesc(myAssign.roleId, lang)} — ${t(lang, 'keepItSecret')}`;
    } else {
      $('secret-emoji').innerHTML = svgIcon('lock');
      $('secret-role-name').textContent = '••••••';
      $('secret-role-pts').textContent = '?';
      $('lbl-peek-toggle').textContent = t(lang, 'peekRole');
      $('secret-tip').hidden = true;
    }
  }

  // Police bar (strictly only for actual Police in DISCUSSION)
  const showPoliceBar = roomState.phase === 'DISCUSSION' && isPolice;
  $('police-bar').hidden = !showPoliceBar;
  if (showPoliceBar) {
    const alreadyAnnounced = round.announcedPoliceId === roomState.youId;
    $('btn-announce-police').disabled = alreadyAnnounced;
    $('lbl-announce-police').textContent = alreadyAnnounced
      ? t(lang, 'policeAnnouncedDone')
      : t(lang, 'announcePolice');

    const strip = $('suspect-strip');
    strip.innerHTML = '';
    roomState.players
      .filter((p) => p.id !== roomState.youId)
      .forEach((p) => {
        const av = AVATAR_MAP[p.avatarId] || AVATARS[0];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'suspect-chip';
        btn.innerHTML = `<span class="dot-face"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="" /></span>${escapeHtml(p.name)}`;
        btn.addEventListener('click', () => openAccuseModal(p.id));
        strip.appendChild(btn);
      });
  }

  // Crowd Secret Vote Bar (shown to everyone in CROWD_VOTE; Police waits, Thief gets identical decoy UI!)
  const showCrowdBar = roomState.phase === 'CROWD_VOTE';
  $('crowd-vote-bar').hidden = !showCrowdBar;
  if (showCrowdBar) {
    const accused = roomState.players.find((p) => p.id === round.crowdAccusedId);
    const policeId = round.announcedPoliceId;
    const amPolice = roomState.youId === policeId;
    const myVote = round.myCrowdVote;

    $('lbl-crowd-hint').textContent = t(lang, 'crowdVoteHint').replace('{name}', accused?.name || '?');
    $('crowd-vote-progress').textContent = `${round.crowdVoteCount} / ${round.crowdVoteTotal}`;
    $('btn-skip-crowd-vote').hidden = !isHost;

    const strip = $('crowd-suspect-strip');
    const prompt = $('lbl-crowd-pick-prompt');
    const note = $('crowd-status-note');

    if (amPolice) {
      strip.hidden = true;
      prompt.hidden = true;
      note.hidden = false;
      note.textContent = t(lang, 'crowdVotePoliceWait');
    } else if (myVote) {
      const pickedTarget = roomState.players.find((p) => p.id === myVote);
      strip.hidden = true;
      prompt.hidden = true;
      note.hidden = false;
      note.textContent = `${t(lang, 'crowdVoteSubmitted')} (${pickedTarget?.name || ''})`;
    } else {
      strip.hidden = false;
      prompt.hidden = false;
      note.hidden = true;
      strip.innerHTML = '';
      roomState.players
        .filter((p) => p.id !== policeId)
        .forEach((p) => {
          const av = AVATAR_MAP[p.avatarId] || AVATARS[0];
          const isPolicePick = p.id === round.crowdAccusedId;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `suspect-chip crowd-chip ${isPolicePick ? 'police-pick' : ''}`;
          btn.innerHTML = `<span class="dot-face"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="" /></span>${escapeHtml(p.name)}${isPolicePick ? '<span class="mini-flag">★</span>' : ''}`;
          btn.addEventListener('click', () => {
            sfx.playCrowdVote();
            socket.emit('round:crowdVote', { targetId: p.id });
          });
          strip.appendChild(btn);
        });
    }
  }

  // Host mini controls
  const showAutoPick = isHost && roomState.phase === 'PICKING' && round.pickMode === 'manual';
  const showRedeal = isHost && (roomState.phase === 'PICKING' || roomState.phase === 'DISCUSSION' || roomState.phase === 'CROWD_VOTE');
  $('host-mini-bar').hidden = !(showAutoPick || showRedeal);
  $('btn-auto-pick-remaining').hidden = !showAutoPick;
  $('btn-redeal').hidden = !showRedeal;
}

function openAccuseModal(targetId) {
  const target = roomState?.players.find((p) => p.id === targetId);
  if (!target) return;
  pendingAccuseId = targetId;
  const av = AVATAR_MAP[target.avatarId] || AVATARS[0];
  $('accuse-avatar').innerHTML = `<img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="${escapeHtml(target.name)}" />`;
  $('accuse-message').textContent = `${t(lang, 'accuseConfirmText')} ${target.name} ${t(lang, 'accuseAsThief')}`;
  $('modal-accuse').hidden = false;
  sfx.playClick();
}

function renderReveal() {
  if (!roomState || !roomState.round?.result) return;
  const res = roomState.round.result;
  const byId = Object.fromEntries(roomState.players.map((p) => [p.id, p]));
  const police = byId[res.policeId];
  const accused = byId[res.accusedId];

  const icon = $('reveal-icon');
  icon.className = `reveal-badge-icon ${res.caught ? 'caught' : 'escaped'}`;
  icon.innerHTML = svgIcon(res.caught ? 'shield' : 'bolt');

  $('reveal-title').textContent = res.caught ? t(lang, 'caughtTitle') : t(lang, 'escapedTitle');
  $('reveal-subtitle').textContent = res.caught
    ? `${police?.name || 'Police'} ${t(lang, 'caughtSummary')} (+${res.policePoints})`
    : `${police?.name || 'Police'} ${t(lang, 'escapedSummary')} ${accused?.name || ''}. ${t(lang, 'escapedSwap')}`;

  // Ranked mini table
  const sorted = [...roomState.players].sort((a, b) => b.score - a.score);
  const tbody = $('reveal-tbody');
  tbody.innerHTML = '';
  sorted.forEach((p, idx) => {
    const roleId = res.rolesByPlayer[p.id];
    const role = ROLE_MAP[roleId];
    const pts = res.pointsByPlayer[p.id] ?? 0;
    const bonusPts = res.crowdBonusByPlayer?.[p.id] || 0;
    const voteCount = res.crowdVoteCounts?.[p.id] || 0;
    const swapped = !res.caught && (roleId === 'police' || roleId === 'thief');
    const tr = document.createElement('tr');
    if (p.id === roomState.youId) tr.className = 'row-you';
    tr.innerHTML = `
      <td><strong>${idx + 1}</strong></td>
      <td>${escapeHtml(p.name)}${voteCount > 0 ? `<span class="vote-count-pill" title="${voteCount} ${t(lang, 'votesLabel')}">👉 ${voteCount}</span>` : ''}</td>
      <td>${role?.emoji || ''} ${escapeHtml(getRoleName(roleId, lang))}${swapped ? `<span class="swap-tag">${t(lang, 'swapped')}</span>` : ''}${bonusPts > 0 ? `<span class="bonus-tag">${t(lang, 'crowdBonusBadge')}</span>` : ''}</td>
      <td class="${pts > 0 ? 'pts-pos' : 'pts-zero'}">${pts > 0 ? '+' : ''}${pts}</td>
      <td><strong>${p.score}</strong></td>
    `;
    tbody.appendChild(tr);
  });

  const isHost = roomState.hostId === roomState.youId;
  const isFinal = res.roundNumber >= roomState.settings.totalRounds;
  $('btn-next-round').hidden = !isHost;
  $('lbl-next-round').textContent = isFinal ? t(lang, 'viewFinalWinner') : t(lang, 'nextRound');
  $('reveal-wait-text').hidden = isHost;
  $('reveal-wait-text').textContent = t(lang, 'waitingHostNext');
}

function renderScoreTable(theadEl, tbodyEl) {
  if (!roomState) return;
  const history = roomState.roundHistory || [];
  const sorted = [...roomState.players].sort((a, b) => b.score - a.score);

  const headCols = [
    `<th>${t(lang, 'rank')}</th>`,
    `<th>${t(lang, 'player')}</th>`,
    ...history.map((h) => `<th>R${h.roundNumber}</th>`),
    `<th>${t(lang, 'total')}</th>`
  ];
  theadEl.innerHTML = `<tr>${headCols.join('')}</tr>`;

  tbodyEl.innerHTML = '';
  sorted.forEach((p, idx) => {
    const roundCells = history.map((h) => {
      const pts = h.pointsByPlayer[p.id] ?? 0;
      const rId = h.rolesByPlayer[p.id];
      const r = ROLE_MAP[rId];
      const bonus = h.crowdBonusByPlayer?.[p.id] || 0;
      return `<td title="${escapeHtml(getRoleName(rId, lang))}${bonus ? ` (+${bonus})` : ''}">${r?.emoji || ''} ${pts}</td>`;
    });
    const tr = document.createElement('tr');
    if (p.id === roomState.youId) tr.className = 'row-you';
    tr.innerHTML = `
      <td><strong>${idx + 1}</strong></td>
      <td>${escapeHtml(p.name)}</td>
      ${roundCells.join('')}
      <td class="pts-pos"><strong>${p.score}</strong></td>
    `;
    tbodyEl.appendChild(tr);
  });
}

const AWARD_META = {
  sherlock: { emoji: '🕵️', titleKey: 'awardSherlock', subKey: 'awardSherlockSub', cls: 'award-blue' },
  phantom: { emoji: '🦊', titleKey: 'awardPhantom', subKey: 'awardPhantomSub', cls: 'award-red' },
  innocent: { emoji: '😇', titleKey: 'awardInnocent', subKey: 'awardInnocentSub', cls: 'award-yellow' },
  royal: { emoji: '👑', titleKey: 'awardRoyal', subKey: 'awardRoyalSub', cls: 'award-purple' },
  mindReader: { emoji: '🧠', titleKey: 'awardMindReader', subKey: 'awardMindReaderSub', cls: 'award-green' },
  comeback: { emoji: '🚀', titleKey: 'awardComeback', subKey: 'awardComebackSub', cls: 'award-orange' }
};

function renderFinished() {
  if (!roomState) return;
  const sorted = [...roomState.players].sort((a, b) => b.score - a.score);
  const topScore = sorted[0]?.score ?? 0;
  const winners = sorted.filter((p) => p.score === topScore);

  $('lbl-final-winner').textContent = winners.length > 1 ? t(lang, 'winnerTie') : t(lang, 'finalWinner');
  $('winner-name').textContent = winners.map((w) => w.name).join(' & ');
  $('winner-score').textContent = `${topScore} ${t(lang, 'pointsUnit')}`;

  const podium = $('podium-top3');
  podium.innerHTML = '';
  sorted.slice(0, 3).forEach((p, i) => {
    const div = document.createElement('div');
    div.className = `podium-spot rank-${i + 1}`;
    div.innerHTML = `
      <div class="rank-num tabular">${i + 1}</div>
      <div class="p-name">${escapeHtml(p.name)}</div>
      <div class="p-pts tabular">${p.score} ${t(lang, 'pointsUnit')}</div>
    `;
    podium.appendChild(div);
  });

  // Fun End-of-Game Awards
  const awards = roomState.awards || [];
  const awardsSection = $('awards-section');
  const awardsGrid = $('podium-awards');
  awardsSection.hidden = awards.length === 0;
  awardsGrid.innerHTML = '';
  awards.forEach((a) => {
    const meta = AWARD_META[a.awardId] || { emoji: '🏅', titleKey: a.awardId, subKey: '', cls: 'award-blue' };
    const av = AVATAR_MAP[a.avatarId] || AVATARS[0];
    const statText = a.awardId === 'phantom' && a.extra
      ? `${a.value}× · +${a.extra}`
      : `${a.value}×`;
    const card = document.createElement('div');
    card.className = `award-card ${meta.cls}`;
    card.innerHTML = `
      <span class="award-icon" aria-hidden="true">${meta.emoji}</span>
      <div class="award-body">
        <strong>${escapeHtml(t(lang, meta.titleKey))}</strong>
        <div class="award-winner-row">
          <span class="award-avatar"><img class="avatar-img" src="${getAvatarPortraitUrl(av)}" alt="" /></span>
          <span class="award-winner-name">${escapeHtml(a.name)}</span>
          <span class="award-stat tabular">${statText}</span>
        </div>
        <small>${escapeHtml(t(lang, meta.subKey))}</small>
      </div>
    `;
    awardsGrid.appendChild(card);
  });

  renderScoreTable($('final-thead'), $('final-tbody'));

  const isHost = roomState.hostId === roomState.youId;
  $('btn-play-again').hidden = !isHost;
}

function renderRolesModal() {
  const grid = $('modal-roles-grid');
  grid.innerHTML = '';
  ALL_ROLES.forEach((r) => {
    const ptsLabel = r.id === 'police' ? '100–200' : String(r.defaultPoints);
    const el = document.createElement('div');
    el.className = 'role-card-item';
    el.innerHTML = `
      <span class="r-emoji">${r.emoji}</span>
      <div class="r-meta">
        <strong>${escapeHtml(lang === 'ml' ? r.nameMl : r.nameEn)}</strong>
        <span>${escapeHtml(lang === 'ml' ? r.nameEn : r.nameMl)}</span>
      </div>
      <span class="r-pts">${ptsLabel}</span>
    `;
    grid.appendChild(el);
  });

  const rules = $('rules-list');
  rules.innerHTML = '';
  (I18N[lang].rules || []).forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    rules.appendChild(li);
  });
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

// Socket listeners
socket.on('connect', () => {
  const saved = getSession();
  if (saved?.roomCode && saved?.playerId && saved?.token) {
    socket.emit('room:rejoin', saved, (res) => {
      if (!res?.ok) {
        clearSession();
      }
    });
  }
});

socket.on('room:state', (state) => {
  const prevPhase = roomState?.phase;
  const dealChanged = state.round?.dealId && state.round.dealId !== lastDealId;
  if (dealChanged) {
    lastDealId = state.round.dealId;
    secretVisible = true;
    clearTimeout(spotlightVerdictTimer);
    sfx.stopActive();
    sfx.playPaperToss();
  }
  if (state.phase === 'LOBBY') {
    lastDealId = null;
    clearTimeout(spotlightVerdictTimer);
    if (prevPhase && prevPhase !== 'LOBBY') sfx.stopActive();
  }
  if (prevPhase !== state.phase && state.phase === 'REVEAL') {
    setRevealCollapsed(false);
  }
  if (prevPhase !== state.phase && state.phase !== 'SPOTLIGHT') {
    clearTimeout(spotlightVerdictTimer);
  }

  roomState = state;
  sfx.setRoomAudioMode(state.settings?.audioMode || 'mp3');
  renderAll();
  scene3d.updateState(roomState, lang);

  if (prevPhase !== state.phase && state.phase === 'DISCUSSION') {
    sfx.playClick();
  }
});

socket.on('round:slipPicked', ({ playerId }) => {
  if (playerId !== roomState?.youId) sfx.playPick();
});

socket.on('round:policeAnnounced', ({ name }) => {
  sfx.playPoliceAnnounce();
  showToast(`${name} ${t(lang, 'policeAnnouncedToast')}`, 'police', 4500);
});

socket.on('round:crowdVoteStarted', () => {
  sfx.playCrowdVote();
});

socket.on('round:spotlight', ({ accusedId, accusedName, caught, durationMs }) => {
  clearTimeout(spotlightVerdictTimer);
  const overlay = $('spotlight-overlay');
  const pill = $('spotlight-pill');
  const verdict = $('spotlight-verdict');
  pill.classList.remove('verdict-caught', 'verdict-innocent');
  verdict.hidden = true;
  $('spotlight-label').textContent = t(lang, 'spotlightDrumroll');
  $('spotlight-name').textContent = accusedName || '?';
  overlay.hidden = false;

  scene3d.setSpotlight(accusedId);
  const rollSec = Math.max(1.4, Math.min(2.4, ((durationMs || 2850) - 900) / 1000));
  sfx.playDrumroll(rollSec);

  spotlightVerdictTimer = setTimeout(() => {
    verdict.textContent = caught ? t(lang, 'spotlightCaught') : t(lang, 'spotlightInnocent');
    verdict.hidden = false;
    pill.classList.add(caught ? 'verdict-caught' : 'verdict-innocent');
    scene3d.triggerSpotlightVerdict(caught);
  }, Math.max(1200, (durationMs || 2850) - 1050));
});

socket.on('round:revealed', (result) => {
  clearTimeout(spotlightVerdictTimer);
  $('spotlight-overlay').hidden = true;
  if (result.caught) sfx.playCaught();
  else sfx.playEscaped();
});

socket.on('room:kicked', () => {
  clearTimeout(spotlightVerdictTimer);
  sfx.setRoomAudioMode('mp3');
  sfx.stopActive();
  clearSession();
  roomState = null;
  scene3d.showPreviewTable();
  renderAll();
  showToast(lang === 'ml' ? 'അഡ്മിൻ നിങ്ങളെ നീക്കം ചെയ്തു' : 'You were removed from the room.', 'danger');
});

socket.on('disconnect', () => {
  if (roomState) {
    showToast(t(lang, 'disconnected'), 'danger');
  }
});

// Sound toggle helper (syncs both desktop icon & mobile menu!)
function toggleSound() {
  const muted = sfx.toggleMute();
  const iconName = muted ? 'sound-off' : 'sound-on';
  $('sound-icon-svg').innerHTML = `<use href="#i-${iconName}"/>`;
  $('mm-sound-svg').innerHTML = `<use href="#i-${iconName}"/>`;
  $('lbl-mm-sound').textContent = muted ? t(lang, 'soundOff') : t(lang, 'soundOn');
}

// Event listeners
$('lang-en').addEventListener('click', () => setLanguage('en'));
$('lang-ml').addEventListener('click', () => setLanguage('ml'));

$('btn-mobile-menu').addEventListener('click', toggleMobileMenu);
document.addEventListener('click', (e) => {
  if (!$('mobile-menu').hidden && !e.target.closest('#mobile-menu') && !e.target.closest('#btn-mobile-menu')) {
    closeMobileMenu();
  }
});

$('tab-lobby-players').addEventListener('click', () => { sfx.playClick(); setLobbyTab('players'); });
$('tab-lobby-settings').addEventListener('click', () => { sfx.playClick(); setLobbyTab('settings'); });

$('btn-reveal-collapse').addEventListener('click', () => {
  sfx.playClick();
  setRevealCollapsed(!revealCollapsed);
});

$('btn-open-create').addEventListener('click', () => { sfx.playClick(); openHomeForm('create'); });
$('btn-open-join').addEventListener('click', () => { sfx.playClick(); openHomeForm('join'); });
$('btn-form-back').addEventListener('click', () => { sfx.playClick(); closeHomeForm(); });

$('home-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('input-name').value.trim();
  if (!name) return;

  const btn = $('btn-form-submit');
  btn.disabled = true;
  $('home-error').hidden = true;

  if (formMode === 'create') {
    socket.emit('room:create', { name, avatarId: selectedAvatarId }, (res) => {
      btn.disabled = false;
      if (res?.ok) {
        saveSession(res.roomCode, res.playerId, res.token);
        sfx.playClick();
      } else {
        $('home-error').textContent = t(lang, res?.error || 'roomNotFound');
        $('home-error').hidden = false;
      }
    });
  } else {
    const code = $('input-code').value.trim();
    socket.emit('room:join', { name, code, avatarId: selectedAvatarId }, (res) => {
      btn.disabled = false;
      if (res?.ok) {
        saveSession(res.roomCode, res.playerId, res.token);
        sfx.playClick();
      } else {
        $('home-error').textContent = t(lang, res?.error || 'roomNotFound');
        $('home-error').hidden = false;
      }
    });
  }
});

// Lobby controls
$('btn-copy-link').addEventListener('click', async () => {
  if (!roomState) return;
  const url = getShareJoinUrl(roomState.roomCode);
  try {
    await navigator.clipboard.writeText(url);
    showToast(`${t(lang, 'copied')} ${roomState.roomCode}`);
  } catch {
    prompt(t(lang, 'copyLink'), url);
  }
});

$('btn-show-qr').addEventListener('click', async () => {
  if (!roomState) return;
  const url = getShareJoinUrl(roomState.roomCode);
  $('qr-room-code').textContent = roomState.roomCode;
  $('qr-url-text').textContent = url;
  $('qr-frame').innerHTML = '...';
  $('modal-qr').hidden = false;

  socket.emit('room:getQr', { url }, async (res) => {
    if (res?.ok && res.svg) {
      $('qr-frame').innerHTML = res.svg;
      return;
    }
    try {
      const httpRes = await fetch(`/api/qr?text=${encodeURIComponent(url)}`);
      if (httpRes.ok) {
        $('qr-frame').innerHTML = await httpRes.text();
      } else {
        $('qr-frame').textContent = url;
      }
    } catch {
      $('qr-frame').textContent = url;
    }
  });
});
$('btn-close-qr').addEventListener('click', () => { $('modal-qr').hidden = true; });

$('btn-add-bot').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('room:addBot', {}, (res) => {
    if (res?.error) showToast(t(lang, res.error), 'danger');
  });
});

$('btn-remove-bots').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('room:removeBots');
});

function emitSettings(patch) {
  socket.emit('room:updateSettings', patch);
}

$('sel-rounds').addEventListener('change', (e) => emitSettings({ totalRounds: Number(e.target.value) }));
$('btn-mode-manual').addEventListener('click', () => emitSettings({ pickMode: 'manual' }));
$('btn-mode-auto').addEventListener('click', () => emitSettings({ pickMode: 'auto' }));
$('btn-police-fixed').addEventListener('click', () => emitSettings({ policePointsMode: 'fixed' }));
$('btn-police-random').addEventListener('click', () => emitSettings({ policePointsMode: 'random' }));
$('range-police-value').addEventListener('input', (e) => {
  $('val-police-points').textContent = e.target.value;
});
$('range-police-value').addEventListener('change', (e) => {
  emitSettings({ policePointsValue: Number(e.target.value) });
});
$('sel-timer').addEventListener('change', (e) => emitSettings({ autoPickSeconds: Number(e.target.value) }));
$('sel-accusation-timer').addEventListener('change', (e) => emitSettings({ accusationSeconds: Number(e.target.value) }));
$('btn-audio-mp3').addEventListener('click', () => { sfx.playClick(); emitSettings({ audioMode: 'mp3' }); });
$('btn-audio-sfx').addEventListener('click', () => { sfx.playClick(); emitSettings({ audioMode: 'sfx' }); });
$('btn-audio-off').addEventListener('click', () => { sfx.playClick(); emitSettings({ audioMode: 'off' }); });

function startGame() {
  sfx.playClick();
  socket.emit('game:start', {}, (res) => {
    if (res?.error) showToast(t(lang, res.error), 'danger');
  });
}
$('btn-start-game').addEventListener('click', startGame);
$('btn-start-game-mobile').addEventListener('click', startGame);

// In-game controls
$('btn-toggle-secret').addEventListener('click', () => {
  sfx.playClick();
  secretVisible = !secretVisible;
  renderGameHud();
});

$('btn-announce-police').addEventListener('click', () => {
  socket.emit('round:announcePolice');
});

$('btn-skip-crowd-vote').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('round:skipCrowdVote');
});

$('btn-auto-pick-remaining').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('round:autoPickRemaining');
});

$('btn-redeal').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('round:redeal');
});

// Accuse confirmation
$('btn-accuse-cancel').addEventListener('click', () => {
  pendingAccuseId = null;
  $('modal-accuse').hidden = true;
});

$('btn-accuse-confirm').addEventListener('click', () => {
  if (!pendingAccuseId) return;
  const targetId = pendingAccuseId;
  pendingAccuseId = null;
  $('modal-accuse').hidden = true;
  socket.emit('round:accuse', { targetId });
});

// Modals (wired to both desktop icon bar and mobile overflow menu)
function openPlayersModal() {
  closeMobileMenu();
  renderPlayersStatusModal();
  $('modal-players').hidden = false;
}

function openScoreboardModal() {
  closeMobileMenu();
  renderScoreTable($('sb-thead'), $('sb-tbody'));
  $('modal-scoreboard').hidden = false;
}

function openRolesModal() {
  closeMobileMenu();
  renderRolesModal();
  $('modal-roles').hidden = false;
}

$('btn-next-round').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('round:next');
});

$('btn-players').addEventListener('click', openPlayersModal);
$('mm-players').addEventListener('click', openPlayersModal);
$('btn-close-players').addEventListener('click', () => { $('modal-players').hidden = true; });

$('btn-reveal-scoreboard').addEventListener('click', openScoreboardModal);
$('btn-scoreboard').addEventListener('click', openScoreboardModal);
$('mm-scoreboard').addEventListener('click', openScoreboardModal);
$('btn-close-scoreboard').addEventListener('click', () => { $('modal-scoreboard').hidden = true; });

$('btn-roles').addEventListener('click', openRolesModal);
$('mm-roles').addEventListener('click', openRolesModal);
$('btn-close-roles').addEventListener('click', () => { $('modal-roles').hidden = true; });

$('btn-sound').addEventListener('click', toggleSound);
$('mm-sound').addEventListener('click', () => { toggleSound(); closeMobileMenu(); });

function leaveRoom() {
  sfx.setRoomAudioMode('mp3');
  sfx.stopActive();
  closeMobileMenu();
  socket.emit('room:leave');
  clearSession();
  roomState = null;
  lastDealId = null;
  closeHomeForm();
  scene3d.showPreviewTable();
  renderAll();
}

$('btn-leave').addEventListener('click', leaveRoom);
$('mm-leave').addEventListener('click', leaveRoom);
$('btn-finished-leave').addEventListener('click', leaveRoom);
$('btn-play-again').addEventListener('click', () => {
  sfx.playClick();
  socket.emit('game:playAgain');
});

// Close modals on backdrop click
['modal-scoreboard', 'modal-roles', 'modal-qr', 'modal-accuse', 'modal-players'].forEach((id) => {
  $(id).addEventListener('click', (e) => {
    if (e.target.id === id) $(id).hidden = true;
  });
});

$('home-form-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'home-form-backdrop') closeHomeForm();
});

$('btn-reset-cam').addEventListener('click', () => {
  sfx.playClick();
  scene3d.resetCamera();
});

$('hud-room-code-chip').addEventListener('click', async () => {
  if (!roomState) return;
  const url = getShareJoinUrl(roomState.roomCode);
  try {
    await navigator.clipboard.writeText(url);
    showToast(`${t(lang, 'copied')} ${roomState.roomCode}`);
  } catch {
    prompt(t(lang, 'copyLink'), url);
  }
});

// Apply initial language & check ?code= query parameter from QR / shared link
setLanguage(lang);
const urlParams = new URLSearchParams(window.location.search);
const codeFromUrl = urlParams.get('code');
if (codeFromUrl && /^\d{4,5}$/.test(codeFromUrl)) {
  openHomeForm('join', codeFromUrl);
}
