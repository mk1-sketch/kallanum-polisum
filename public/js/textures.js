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

export function createAvatarFaceTexture(avatar) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  // Warm background disc matching shirt complement
  ctx.fillStyle = '#fbf0d9';
  ctx.fillRect(0, 0, 256, 256);

  // Head skin base (front half of sphere maps to center)
  ctx.fillStyle = avatar.skin;
  ctx.fillRect(0, 0, 256, 256);

  // Soft blush cheeks
  ctx.fillStyle = 'rgba(210, 92, 74, 0.22)';
  ctx.beginPath();
  ctx.ellipse(78, 152, 18, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(178, 152, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap
  ctx.fillStyle = avatar.hair;
  ctx.beginPath();
  ctx.arc(128, 92, 132, Math.PI, Math.PI * 2);
  ctx.lineTo(256, 98);
  ctx.quadraticCurveTo(185, 62, 128, 78);
  ctx.quadraticCurveTo(70, 62, 0, 98);
  ctx.closePath();
  ctx.fill();

  // Eyes (bright, expressive)
  ctx.fillStyle = '#1c120d';
  ctx.beginPath();
  ctx.arc(96, 122, 12, 0, Math.PI * 2);
  ctx.arc(160, 122, 12, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(100, 118, 4.5, 0, Math.PI * 2);
  ctx.arc(164, 118, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = avatar.hair;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(80, 100);
  ctx.quadraticCurveTo(96, 92, 112, 100);
  ctx.moveTo(144, 100);
  ctx.quadraticCurveTo(160, 92, 176, 100);
  ctx.stroke();

  // Nose
  ctx.strokeStyle = 'rgba(72, 36, 18, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 124);
  ctx.quadraticCurveTo(136, 146, 124, 150);
  ctx.stroke();

  // Friendly smile
  ctx.strokeStyle = '#682d20';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 156, 26, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  // Accessories
  if (avatar.accessory === 'mustache') {
    ctx.fillStyle = avatar.hair;
    ctx.beginPath();
    ctx.moveTo(128, 158);
    ctx.quadraticCurveTo(100, 148, 86, 168);
    ctx.quadraticCurveTo(108, 170, 128, 164);
    ctx.quadraticCurveTo(148, 170, 170, 168);
    ctx.quadraticCurveTo(156, 148, 128, 158);
    ctx.fill();
  } else if (avatar.accessory === 'bindi') {
    ctx.fillStyle = '#c22929';
    ctx.beginPath();
    ctx.arc(128, 96, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatar.accessory === 'glasses') {
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = 6;
    roundRect(ctx, 74, 104, 44, 34, 9);
    ctx.stroke();
    roundRect(ctx, 138, 104, 44, 34, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(118, 120);
    ctx.lineTo(138, 120);
    ctx.stroke();
  } else if (avatar.accessory === 'flower') {
    ctx.fillStyle = '#fff5d6';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(184 + Math.cos(a) * 10, 82 + Math.sin(a) * 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e3a936';
    ctx.beginPath();
    ctx.arc(184, 82, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatar.accessory === 'turban') {
    ctx.fillStyle = avatar.accent;
    ctx.fillRect(0, 0, 256, 74);
    ctx.strokeStyle = '#8f5b12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.quadraticCurveTo(128, 42, 256, 62);
    ctx.stroke();
  } else if (avatar.accessory === 'cap') {
    ctx.fillStyle = '#1e5078';
    ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = '#143854';
    ctx.beginPath();
    ctx.ellipse(128, 74, 98, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
