import * as THREE from 'three';

function makeCanvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

export function createWoodTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Rich Kerala teak base
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#5a321a');
  grad.addColorStop(0.5, '#6e3f22');
  grad.addColorStop(1, '#4b2814');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wood grain waves
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(34, 15, 6, 0.22)' : 'rgba(166, 108, 60, 0.14)';
    ctx.lineWidth = 1 + (i % 4) * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.015 + i * 0.4) * 4 + Math.cos(x * 0.03 + i) * 1.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFeltTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  const cx = 512;
  const cy = 512;

  // Bright sunlit Ludo emerald felt center
  const rad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 440);
  rad.addColorStop(0, '#44c25e');
  rad.addColorStop(0.62, '#2ca045');
  rad.addColorStop(1, '#1d7530');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle felt grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  for (let i = 0; i < 3800; i++) {
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 1);
  }

  // Iconic 4-quadrant Ludo color ring (Red, Yellow, Blue, Green)
  const quadColors = ['#e53935', '#ffc414', '#1976d2', '#2ca045'];
  for (let i = 0; i < 4; i++) {
    const start = i * (Math.PI / 2) - Math.PI / 4;
    const end = start + Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 476, start, end);
    ctx.arc(cx, cy, 412, end, start, true);
    ctx.closePath();
    ctx.fillStyle = quadColors[i];
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#12263f';
    ctx.stroke();
  }

  // Crisp white inner rim separating ring from center
  ctx.strokeStyle = '#fffdf8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 410, 0, Math.PI * 2);
  ctx.stroke();

  // Cheerful Ludo golden 4-point center medallion
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(i * (Math.PI / 2));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-92, -92);
    ctx.lineTo(92, -92);
    ctx.closePath();
    ctx.fillStyle = quadColors[i];
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#ffc414';
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Bright cheerful azure-blue & soft sky checkered floor
  ctx.fillStyle = '#3897e6';
  ctx.fillRect(0, 0, 512, 512);

  const size = 256;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * size;
      const y = row * size;
      const alt = (row + col) % 2 === 0;
      ctx.fillStyle = alt ? '#48a4ee' : '#2d8ae0';
      ctx.fillRect(x, y, size, size);

      // Subtle playful corner dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, size, size);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  return tex;
}

export function createPaperSlipTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  // Handmade cream cotton paper
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(0.5, '#f6e8cb');
  grad.addColorStop(1, '#ecd6ad');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle paper fibers
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 95, 50, 0.06)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 1);
  }

  // Fold crease lines
  ctx.strokeStyle = 'rgba(138, 98, 48, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();

  // Kasavu gold border inside
  ctx.strokeStyle = 'rgba(201, 148, 52, 0.65)';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 224, 224);

  // Mystery emblem (tiny brass question stamp in center)
  ctx.fillStyle = '#a36b13';
  ctx.beginPath();
  ctx.arc(128, 128, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 128, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRevealedCardTexture({ role, points, lang, badge }) {
  const c = makeCanvas(320, 400);
  const ctx = c.getContext('2d');

  // Crisp pure white Ludo card base
  ctx.fillStyle = '#fffdf8';
  roundRect(ctx, 10, 10, 300, 380, 26);
  ctx.fill();

  // Bold dark navy game border
  ctx.strokeStyle = '#12263f';
  ctx.lineWidth = 10;
  roundRect(ctx, 14, 14, 292, 372, 22);
  ctx.stroke();

  // Vibrant top color band
  ctx.fillStyle = role.color || '#1976d2';
  roundRect(ctx, 26, 26, 268, 72, 16);
  ctx.fill();

  const label = lang === 'ml' ? role.nameMl : role.nameEn;
  const subLabel = lang === 'ml' ? role.nameEn : role.nameMl;

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${lang === 'ml' ? 28 : 32}px "Noto Sans Malayalam", "Fredoka", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 160, 62, 248);

  // Emoji medallion with crisp vibrant ring
  ctx.fillStyle = role.accent ? `${role.accent}2b` : 'rgba(255, 196, 20, 0.25)';
  ctx.beginPath();
  ctx.arc(160, 182, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = role.color || '#12263f';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#12263f';
  ctx.font = '76px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(role.emoji || '?', 160, 188);

  // Secondary language subtitle
  ctx.fillStyle = '#435c7a';
  ctx.font = '800 22px "Noto Sans Malayalam", "Nunito", sans-serif';
  ctx.fillText(subLabel, 160, 268, 250);

  // Points pill (vibrant Ludo emerald green / cherry red)
  ctx.fillStyle = points > 0 ? '#2ca045' : '#e53935';
  roundRect(ctx, 64, 298, 192, 58, 29);
  ctx.fill();
  ctx.strokeStyle = '#12263f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Fredoka", "Nunito", sans-serif';
  ctx.fillText(`${points >= 0 ? '+' : ''}${points}`, 160, 329);

  // Optional badge (SWAPPED / CAUGHT / ESCAPED)
  if (badge) {
    ctx.save();
    ctx.translate(160, 118);
    ctx.rotate(-0.12);
    ctx.fillStyle = badge.bg;
    roundRect(ctx, -96, -20, 192, 40, 10);
    ctx.fill();
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(badge.text, 0, 2, 176);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintFaceFeatures(ctx, avatar, cx = 128, cy = 128) {
  // Subtle forehead hair fringe (real 3D hair sits above/behind!)
  if (!avatar.hat || avatar.hat === 'mullapoo') {
    ctx.fillStyle = avatar.hair;
    ctx.beginPath();
    if (avatar.hairStyle === 'bob' || avatar.hairStyle === 'long') {
      ctx.arc(cx, cy - 30, 118, Math.PI, Math.PI * 2);
      ctx.lineTo(cx + 118, cy - 10);
      ctx.quadraticCurveTo(cx + 42, cy - 58, cx, cy - 42);
      ctx.quadraticCurveTo(cx - 42, cy - 58, cx - 118, cy - 10);
    } else if (avatar.hairStyle === 'swoop' || avatar.hairStyle === 'wavy') {
      ctx.arc(cx, cy - 34, 116, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(cx + 35, cy - 42, cx - 22, cy - 64);
      ctx.quadraticCurveTo(cx - 75, cy - 46, cx - 116, cy - 18);
    } else {
      ctx.arc(cx, cy - 38, 114, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(cx + 30, cy - 52, cx, cy - 66);
      ctx.quadraticCurveTo(cx - 35, cy - 52, cx - 114, cy - 28);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Warm rosy blush cheeks
  ctx.fillStyle = 'rgba(235, 92, 92, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - 52, cy + 20, 20, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 52, cy + 20, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows (expressive arch!)
  ctx.strokeStyle = avatar.hair;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 54, cy - 26);
  ctx.quadraticCurveTo(cx - 34, cy - (avatar.expression === 'smirk' ? 38 : 34), cx - 16, cy - 26);
  ctx.moveTo(cx + 16, cy - 26);
  ctx.quadraticCurveTo(cx + 34, cy - (avatar.expression === 'wink' ? 30 : 35), cx + 54, cy - 26);
  ctx.stroke();

  // Eyes (glossy cartoon sclera + dark pupil + double sparkle, or wink!)
  const drawEye = (ex, ey, isWink) => {
    if (isWink) {
      ctx.strokeStyle = '#1d1410';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 15, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      return;
    }
    // Crisp white sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d1c12';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Dark expressive pupil
    ctx.fillStyle = '#1b130e';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 9.5, 0, Math.PI * 2);
    ctx.fill();
    // Double glossy highlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 3.5, ey - 3.5, 4, 0, Math.PI * 2);
    ctx.arc(ex - 3.5, ey + 4, 2, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(cx - 34, cy - 2, false);
  drawEye(cx + 34, cy - 2, avatar.expression === 'wink');

  // Cute button nose
  ctx.fillStyle = 'rgba(130, 62, 32, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beard (full neat beard drawn behind mouth)
  if (avatar.accessory === 'beard') {
    ctx.fillStyle = avatar.hair;
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy + 12);
    ctx.quadraticCurveTo(cx - 68, cy + 92, cx, cy + 98);
    ctx.quadraticCurveTo(cx + 68, cy + 92, cx + 64, cy + 12);
    ctx.quadraticCurveTo(cx + 46, cy + 44, cx, cy + 36);
    ctx.quadraticCurveTo(cx - 46, cy + 44, cx - 64, cy + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Mouth expressions
  if (avatar.expression === 'laugh') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy + 34, 28, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 22, cy + 36, 44, 9);
    ctx.fillStyle = '#ef6f6c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 54, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatar.expression === 'grin') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#5c2618';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy + 34, 25, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (avatar.expression === 'smirk') {
    ctx.strokeStyle = '#5c2618';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 40);
    ctx.quadraticCurveTo(cx + 6, cy + 48, cx + 26, cy + 30);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#682d20';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy + 30, 24, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }

  // Kerala mustache!
  if (avatar.accessory === 'mustache' || avatar.accessory === 'beard') {
    ctx.fillStyle = avatar.hair;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 28);
    ctx.quadraticCurveTo(cx - 24, cy + 16, cx - 44, cy + 36);
    ctx.quadraticCurveTo(cx - 18, cy + 42, cx, cy + 35);
    ctx.quadraticCurveTo(cx + 18, cy + 42, cx + 44, cy + 36);
    ctx.quadraticCurveTo(cx + 24, cy + 16, cx, cy + 28);
    ctx.fill();
  }

  // Bindi
  if (avatar.accessory === 'bindi') {
    ctx.fillStyle = '#d32f2f';
    ctx.beginPath();
    ctx.arc(cx, cy - 30, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffebee';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 32, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Round glasses or stylish aviator shades
  if (avatar.accessory === 'glasses') {
    ctx.strokeStyle = '#12263f';
    ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(200, 232, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(cx - 34, cy - 2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 34, cy - 2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 2);
    ctx.lineTo(cx + 12, cy - 2);
    ctx.stroke();
  } else if (avatar.accessory === 'shades') {
    ctx.fillStyle = '#12263f';
    ctx.strokeStyle = '#ffc414';
    ctx.lineWidth = 4;
    roundRect(ctx, cx - 58, cy - 18, 48, 32, 10);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 10, cy - 18, 48, 32, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 4);
    ctx.lineTo(cx + 10, cy - 4);
    ctx.stroke();
    // Glossy white streak
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy - 10);
    ctx.lineTo(cx - 36, cy + 4);
    ctx.moveTo(cx + 20, cy - 10);
    ctx.lineTo(cx + 32, cy + 4);
    ctx.stroke();
  }

  // Cute jasmine flower clip
  if (avatar.accessory === 'flower') {
    ctx.fillStyle = '#fffde7';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + 58 + Math.cos(a) * 11, cy - 42 + Math.sin(a) * 11, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(cx + 58, cy - 42, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createAvatarFaceTexture(avatar) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  // Warm smooth skin fill so the face disc merges seamlessly into the 3D head
  ctx.fillStyle = avatar.skin;
  ctx.fillRect(0, 0, 256, 256);
  paintFaceFeatures(ctx, avatar, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const portraitCache = new Map();

/**
 * Generates a crisp circular 2D portrait dataURL matching the exact 3D character!
 */
export function getAvatarPortraitUrl(avatar) {
  if (!avatar) return '';
  if (portraitCache.has(avatar.id)) return portraitCache.get(avatar.id);

  const c = makeCanvas(160, 160);
  const ctx = c.getContext('2d');

  // Vibrant background circle
  ctx.fillStyle = avatar.bg || '#e6f2fe';
  ctx.fillRect(0, 0, 160, 160);

  // Shoulders wearing outfit
  ctx.fillStyle = avatar.shirt;
  ctx.beginPath();
  ctx.ellipse(80, 154, 58, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#12263f';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Back hair silhouette for long/bob/bun/twintails
  ctx.fillStyle = avatar.hair;
  if (avatar.hairStyle === 'long' || avatar.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.roundRect(28, 34, 104, 86, 40);
    ctx.fill();
  } else if (avatar.hairStyle === 'twintails') {
    ctx.beginPath();
    ctx.arc(26, 76, 20, 0, Math.PI * 2);
    ctx.arc(134, 76, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = avatar.accent || '#ffca28';
    ctx.fillRect(28, 56, 12, 8);
    ctx.fillRect(120, 56, 12, 8);
  } else if (avatar.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(80, 26, 22, 0, Math.PI * 2);
    ctx.fill();
    if (avatar.hat === 'mullapoo') {
      ctx.fillStyle = '#fffde7';
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.arc(80 + Math.cos(a) * 20, 32 + Math.sin(a) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Head circle with cute ears
  ctx.fillStyle = avatar.skin;
  ctx.beginPath();
  ctx.arc(32, 82, 11, 0, Math.PI * 2);
  ctx.arc(128, 82, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, 78, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#12263f';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Gold earrings for Anjali
  if (avatar.accessory === 'earrings') {
    ctx.fillStyle = '#ffc414';
    ctx.beginPath();
    ctx.arc(30, 96, 6, 0, Math.PI * 2);
    ctx.arc(130, 96, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scale and reuse exact face painting routine!
  ctx.save();
  ctx.beginPath();
  ctx.arc(80, 78, 46, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(80, 78);
  ctx.scale(0.38, 0.38);
  paintFaceFeatures(ctx, avatar, 0, 0);
  ctx.restore();

  // Hats drawn on top
  if (avatar.hat === 'turban') {
    ctx.fillStyle = avatar.accent || '#ffd54f';
    ctx.strokeStyle = '#12263f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(80, 42, 50, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2ca045';
    ctx.beginPath();
    ctx.arc(80, 42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (avatar.hat === 'cap') {
    ctx.fillStyle = avatar.shirt;
    ctx.strokeStyle = '#12263f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(80, 50, 47, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(80, 50, 54, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const url = c.toDataURL('image/png');
  portraitCache.set(avatar.id, url);
  return url;
}

export function createNameplateTexture({ name, score, isYou, isHost, hasPicked, showPickedDot, policeAnnounced, isBot }) {
  const c = makeCanvas(384, 118);
  const ctx = c.getContext('2d');

  // Drop shadow
  ctx.fillStyle = 'rgba(30, 16, 8, 0.24)';
  roundRect(ctx, 18, 22, 348, 86, 22);
  ctx.fill();

  // Crisp white card, royal blue for YOU, cherry red for announced Police
  ctx.fillStyle = isYou ? '#1976d2' : policeAnnounced ? '#e53935' : '#fffdf8';
  roundRect(ctx, 14, 14, 356, 86, 22);
  ctx.fill();

  ctx.strokeStyle = isYou ? '#ffc414' : policeAnnounced ? '#fff' : '#12263f';
  ctx.lineWidth = 6;
  roundRect(ctx, 16, 16, 352, 82, 20);
  ctx.stroke();

  // Name
  const prefix = isHost ? '★ ' : policeAnnounced ? '◆ ' : isBot ? '· ' : '';
  ctx.fillStyle = isYou || policeAnnounced ? '#ffffff' : '#12263f';
  ctx.font = '800 31px "Nunito", "Noto Sans Malayalam", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${prefix}${name}`, 192, 44, 320);

  // Score + pick dot
  const scoreText = `${score} pts`;
  ctx.font = '800 23px "Nunito", sans-serif';
  ctx.fillStyle = isYou ? '#ffd64f' : policeAnnounced ? '#fff7d6' : '#2ca045';
  ctx.fillText(scoreText, showPickedDot ? 174 : 192, 76);

  if (showPickedDot) {
    ctx.beginPath();
    ctx.arc(248, 76, 10, 0, Math.PI * 2);
    ctx.fillStyle = hasPicked ? '#2ca045' : '#ffc414';
    ctx.fill();
    ctx.strokeStyle = '#12263f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
