// Audio engine for Kallanum Polisum (കള്ളനും പോലീസും)
// Supports:
//   1. Live host-uploaded per-room custom audio clips (shared with everyone in the room)
//   2. Permanent drop-in files in public/audio/ (police-announce, thief-caught, thief-escaped)
//   3. Crisp distinct built-in Web Audio SFX fallbacks (100% offline)

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.staticUrls = {};   // slot -> '/audio/thief-caught.mp3'
    this.roomUrls = {};     // slot -> blob/data URL uploaded by room host
    this.activeAudio = null;
    this.unlocked = false;
    this.roomAudioMode = 'mp3'; // 'mp3' | 'sfx' | 'off'
  }

  setRoomAudioMode(mode) {
    this.roomAudioMode = ['mp3', 'sfx', 'off'].includes(mode) ? mode : 'mp3';
    if (this.roomAudioMode === 'off') {
      this.stopActive();
    }
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Call once on first user tap so iOS/Android allow server-triggered sounds for everyone!
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopActive();
    return this.muted;
  }

  stopActive() {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    if (this.activeTimers && this.activeTimers.length) {
      this.activeTimers.forEach((id) => clearTimeout(id));
      this.activeTimers = [];
    }
    if (this.activeNodes && this.activeNodes.length) {
      this.activeNodes.forEach((node) => {
        try { node.stop(); } catch { /* already stopped */ }
        try { node.disconnect(); } catch { /* ignore */ }
      });
      this.activeNodes = [];
    }
  }

  setStaticAudioMap(map = {}) {
    this.staticUrls = map || {};
  }

  setRoomCustomAudio(slot, url) {
    if (url) {
      this.roomUrls[slot] = url;
    } else {
      delete this.roomUrls[slot];
    }
  }

  clearAllRoomAudio() {
    this.roomUrls = {};
    this.stopActive();
  }

  getCustomSource(slot) {
    return this.roomUrls[slot] || this.staticUrls[slot] || null;
  }

  hasCustom(slot) {
    return Boolean(this.getCustomSource(slot));
  }

  playCustomSlot(slot, fallbackFn) {
    if (this.muted || this.roomAudioMode === 'off') return;
    if (this.roomAudioMode === 'sfx') {
      fallbackFn();
      return;
    }
    const src = this.getCustomSource(slot);
    if (!src) {
      fallbackFn();
      return;
    }
    this.stopActive();
    try {
      const audio = new Audio(src);
      audio.volume = 0.95;
      this.activeAudio = audio;
      audio.addEventListener('ended', () => {
        if (this.activeAudio === audio) this.activeAudio = null;
      });
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // If blocked or corrupt, fall back cleanly to built-in synth
          if (this.activeAudio === audio) this.activeAudio = null;
          fallbackFn();
        });
      }
    } catch {
      fallbackFn();
    }
  }

  haptic(pattern) {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch {
      // ignore
    }
  }

  // Crisp paper rustle when chits are shuffled & tossed onto table
  playPaperToss() {
    this.stopActive();
    this.haptic([18, 25, 18]);
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  // Tactile snap when picking a paper slip
  playPick() {
    this.haptic(16);
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Playful Police siren chirp + whistle trill (audible to everyone!)
  playPoliceAnnounce() {
    this.haptic([28, 40, 28]);
    this.playCustomSlot('policeAnnounce', () => this._synthPoliceAnnounce());
  }

  _synthPoliceAnnounce() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two quick rising-falling siren chirps
    [0, 0.28].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(720, t + 0.24);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  // Police catches the Thief — crisp alert + bright victory fanfare!
  playCaught() {
    this.haptic([35, 30, 60]);
    this.playCustomSlot('thiefCaught', () => this._synthCaught());
  }

  _synthCaught() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Short dramatic catch blip
    const blip = ctx.createOscillator();
    const bg = ctx.createGain();
    blip.type = 'square';
    blip.frequency.setValueAtTime(880, now);
    blip.frequency.exponentialRampToValueAtTime(1320, now + 0.07);
    bg.gain.setValueAtTime(0.08, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    blip.connect(bg).connect(ctx.destination);
    blip.start(now);
    blip.stop(now + 0.11);

    // Bright celebratory fanfare chord arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.1 + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  // Thief escaped! — sneaky cartoon getaway slide + playful wah-wah fail
  playEscaped() {
    this.haptic([60, 40, 35]);
    this.playCustomSlot('thiefEscaped', () => this._synthEscaped());
  }

  _synthEscaped() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sneaky descending "wah-wah-wah-waaaah"
    const notes = [
      { f: 415.3, start: 0,    dur: 0.18, slide: 392.0 },
      { f: 392.0, start: 0.21, dur: 0.18, slide: 369.99 },
      { f: 369.99, start: 0.42, dur: 0.18, slide: 349.23 },
      { f: 349.23, start: 0.63, dur: 0.52, slide: 261.63 }
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1050, now + n.start);
      osc.frequency.setValueAtTime(n.f, now + n.start);
      osc.frequency.exponentialRampToValueAtTime(n.slide, now + n.start + n.dur);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.linearRampToValueAtTime(0.11, now + n.start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    });

    // Cheeky fast upward "zoop!" escape whistle at the end
    const zoop = ctx.createOscillator();
    const zg = ctx.createGain();
    zoop.type = 'sine';
    zoop.frequency.setValueAtTime(520, now + 0.92);
    zoop.frequency.exponentialRampToValueAtTime(1650, now + 1.12);
    zg.gain.setValueAtTime(0.09, now + 0.92);
    zg.gain.exponentialRampToValueAtTime(0.001, now + 1.14);
    zoop.connect(zg).connect(ctx.destination);
    zoop.start(now + 0.92);
    zoop.stop(now + 1.15);
  }

  // Subtle clock tick for the final 10s of accusation / crowd-vote timers
  playTick(urgent = false) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(urgent ? 980 : 720, now);
    gain.gain.setValueAtTime(urgent ? 0.085 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // Crisp chime confirming player's secret crowd vote
  playCrowdVote() {
    this.haptic(14);
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // Dramatic snare drumroll + heartbeat thump crescendo for Spotlight Arrest Reveal!
  playDrumroll(durationSec = 2.6) {
    this.stopActive();
    this.haptic([20, 60, 20, 50, 25, 40, 35]);
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.activeNodes) this.activeNodes = [];
    if (!this.activeTimers) this.activeTimers = [];

    const now = ctx.currentTime;

    // Continuous rising filtered noise snare roll
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      // Tremolo flutter simulating fast drumsticks
      const flutter = 0.55 + 0.45 * Math.sin(progress * Math.PI * (26 + progress * 24));
      data[i] = (Math.random() * 2 - 1) * flutter;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + durationSec);
    filter.Q.value = 0.9;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.03, now);
    nGain.gain.linearRampToValueAtTime(0.22, now + durationSec * 0.88);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + durationSec + 0.05);
    this.activeNodes.push(noise);

    // Low heartbeat thumps accelerating slightly
    const beats = [0.0, 0.55, 1.02, 1.44, 1.80, 2.10, 2.34];
    beats.forEach((offset, idx) => {
      if (offset >= durationSec) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(105 + idx * 8, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      gain.gain.setValueAtTime(0.14 + idx * 0.015, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
      this.activeNodes.push(osc);
    });
  }

  playClick() {
    this.haptic(8);
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export const sfx = new SoundFX();
