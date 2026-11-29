// GRAND BAZAAR BRAWL — render.js
// Semua gambar di canvas 1280x800: stage pasar malam, dua fighter
// vektor, HUD padat di semua sisi, panel move list, panel READ,
// dialogue announcer, control bar, title screen & win screen.
// Tidak ada aset eksternal — semua digambar dari kode.

import { ARENA, GAME, PALETTE } from './config.js';
import { aiReadText } from './ai.js';

const W = ARENA.width;
const H = ARENA.height;
const UI = PALETTE.ui;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px ${font || 'Arial, sans-serif'}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || '900'} ${size}px Arial, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(10, 5, 20, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = UI.panel;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = UI.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = UI.gold;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 18);
    ctx.fillStyle = UI.gold;
    ctx.fillRect(x + 10, y + 24, w - 20, 1);
  }
}

// ---------------------------------------------------------------- stage
function drawStage(ctx, state) {
  const t = state.time;
  // Langit malam Port Zafira.
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#1c1030');
  sky.addColorStop(0.55, '#3b1f4d');
  sky.addColorStop(1, '#5c2a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 470);
  // Bintang + bulan.
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % 1280;
    const sy = (i * 97) % 180;
    ctx.globalAlpha = 0.4 + ((i * 7) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(340, 150, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.arc(331, 142, 22, 0, Math.PI * 2); ctx.fill();
  // Siluet kubah & menara kota.
  ctx.fillStyle = '#241534';
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.lineTo(0, 340); ctx.lineTo(60, 340);
  ctx.arc(110, 340, 50, Math.PI, 0); ctx.lineTo(210, 470);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(880, 300, 60, 170);
  ctx.beginPath(); ctx.arc(910, 300, 34, Math.PI, 0); ctx.fill();
  ctx.fillRect(1000, 340, 46, 130);
  ctx.beginPath(); ctx.arc(1023, 340, 26, Math.PI, 0); ctx.fill();
  // Lampu jendela kota.
  ctx.fillStyle = 'rgba(255, 200, 90, 0.75)';
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(240 + i * 52, 400 + ((i * 37) % 40), 8, 12);
  }
  // Kios pasar dengan awning garis-garis.
  drawStall(ctx, 30, 400, 210, '#c0392b', '#fff3d6', 'SPICES · SAFRAN');
  drawStall(ctx, 1040, 400, 210, '#117864', '#ffd34d', 'LANTERNS · SILK');
  // Tali lampu gantung melengkung.
  drawStringLights(ctx, 240, 130, 1040, 150, t);
  drawStringLights(ctx, 180, 210, 1100, 230, t + 400);
  // Kerumunan penonton (siluet, tidak mengganggu sprite).
  ctx.fillStyle = '#160d24';
  for (let i = 0; i < 26; i++) {
    const cx = 60 + i * 48 + ((i % 3) * 8);
    const bob = Math.sin(t / 500 + i) * 2;
    ctx.beginPath(); ctx.arc(cx, 452 + bob, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 12, 460 + bob, 24, 26);
  }
  // Lantai karpet pasar.
  const floor = ctx.createLinearGradient(0, 470, 0, H);
  floor.addColorStop(0, '#7a2e35');
  floor.addColorStop(0.5, '#5c2229');
  floor.addColorStop(1, '#3a151d');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 470, W, H - 470);
  // Pola karpet.
  ctx.strokeStyle = 'rgba(255, 211, 77, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 500 + i * 34);
    ctx.lineTo(W, 500 + i * 34);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 211, 77, 0.16)';
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(60 + i * 120, 640);
    ctx.lineTo(90 + i * 120, 622);
    ctx.lineTo(120 + i * 120, 640);
    ctx.lineTo(90 + i * 120, 658);
    ctx.closePath(); ctx.fill();
  }
  // Garis tepi arena (karpet duel).
  ctx.strokeStyle = UI.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.leftWall - 14, ARENA.floorY + 6, ARENA.rightWall - ARENA.leftWall + 28, 26);
  if (state.mode === 'fight') {
    text(ctx, 'DUEL CARPET — GRAND BAZAAR', 1190, ARENA.floorY + 24, 11, UI.gold, 'right', 'bold');
  }
}

function drawStall(ctx, x, y, w, c1, c2, label) {
  ctx.fillStyle = '#2c1a12';
  ctx.fillRect(x + 8, y + 60, w - 16, 90);
  // Awning garis-garis.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.beginPath();
    ctx.moveTo(x + (i * w) / 7, y);
    ctx.lineTo(x + ((i + 1) * w) / 7, y);
    ctx.lineTo(x + ((i + 1) * w) / 7 - 8, y + 52);
    ctx.lineTo(x + (i * w) / 7 - 8, y + 52);
    ctx.closePath(); ctx.fill();
  }
  // Barang dagangan: kantong rempah / lampion kecil.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#f1c40f', '#c0392b', '#e67e22', '#1abc9c', '#f39c12'][i];
    ctx.beginPath();
    ctx.arc(x + 26 + i * 38, y + 84, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, label, x + w / 2, y + 132, 11, '#fff3d6', 'center', 'bold');
}

function drawStringLights(ctx, x0, y0, x1, y1, t) {
  ctx.strokeStyle = 'rgba(40, 20, 50, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 70, x1, y1);
  ctx.stroke();
  const colors = ['#ffd34d', '#ff7b54', '#7dff8a', '#7db8ff', '#ff8fd1'];
  for (let i = 1; i < 12; i++) {
    const s = i / 12;
    const bx = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * ((x0 + x1) / 2) + s * s * x1;
    const by = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * (Math.max(y0, y1) + 70) + s * s * y1;
    const glow = 0.65 + 0.35 * Math.sin(t / 300 + i * 1.3);
    ctx.globalAlpha = glow;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.arc(bx, by + 8, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------- fighters
function drawFighter(ctx, f, state) {
  const t = state.time;
  const p = PALETTE[f.def.color];
  const bob = f.state === 'idle' ? Math.sin(t / 280 + (f.side === 1 ? 0 : 2)) * 2 : 0;
  const lean = f.state === 'hitstun' ? -0.22 * f.facing
    : f.state === 'attack' ? 0.1 * f.facing
    : f.state === 'block' ? -0.06 * f.facing : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.rotate(lean);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    drawKoBody(ctx, f, p);
    ctx.restore();
    return;
  }
  if (f.def.id === 'baz') drawBaz(ctx, f, p, t);
  else drawLuma(ctx, f, p, t);
  // Bintang pusing saat hitstun.
  if (f.state === 'hitstun') {
    ctx.fillStyle = '#ffd34d';
    for (let i = 0; i < 3; i++) {
      const a = t / 150 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, -f.def.height - 12 + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Bayangan kaki.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, ARENA.floorY + 4, 42, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBaz(ctx, f, p, t) {
  const h = f.def.height;
  const attacking = f.state === 'attack' && f.attack;
  const move = attacking ? f.attack.move : null;
  const armOut = attacking && f.attack.frame >= move.startup * 0.6 ? 1 : 0;
  const blocking = f.state === 'block' || f.state === 'blockstun';
  // Kaki.
  ctx.fillStyle = '#4a2c14';
  const step = f.state === 'walk' ? Math.sin(t / 90) * 8 : 0;
  ctx.fillRect(-26 + step, -34, 18, 34);
  ctx.fillRect(10 - step, -34, 18, 34);
  // Jubah pedagang lebar (siluet besar).
  ctx.fillStyle = p.primary;
  ctx.beginPath();
  ctx.moveTo(-34, -30);
  ctx.quadraticCurveTo(-40, -110, -24, -128);
  ctx.lineTo(24, -128);
  ctx.quadraticCurveTo(40, -110, 34, -30);
  ctx.closePath(); ctx.fill();
  // Sabuk emas + kantong rempah.
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-34, -62, 68, 10);
  ctx.fillStyle = '#e67e22';
  ctx.beginPath(); ctx.arc(-40, -52, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(40, -50, 9, 0, Math.PI * 2); ctx.fill();
  // Kepala + turban.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(4, -146, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.secondary;
  ctx.beginPath(); ctx.arc(4, -152, 18, Math.PI, 0); ctx.fill();
  ctx.fillRect(-14, -156, 36, 8);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(22, -158, 6, 0, Math.PI * 2); ctx.fill();
  // Janggut.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.moveTo(-8, -134); ctx.lineTo(16, -134); ctx.lineTo(4, -118); ctx.closePath(); ctx.fill();
  // Mata.
  ctx.fillStyle = '#1a1025';
  ctx.fillRect(8, -150, 4, 4);
  // Tangan + TIMBANGAN RAKSASA (senjata khas BAZ).
  const armY = -104;
  const reach = armOut ? 46 : 12;
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(18, armY); ctx.lineTo(30 + reach, armY + 4); ctx.stroke();
  drawScale(ctx, 34 + reach, armY + 6, move && move.kind === 'super' ? 1.25 : 1, blocking);
  // Tangan kiri memegang kantong rempah.
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-20, armY + 6); ctx.lineTo(-30, armY + 26); ctx.stroke();
  ctx.fillStyle = '#8e6b2f';
  ctx.beginPath(); ctx.arc(-32, armY + 36, 11, 0, Math.PI * 2); ctx.fill();
  // Pose menang: timbangan diangkat tinggi.
  if (f.state === 'win') {
    ctx.fillStyle = 'rgba(255, 211, 77, 0.9)';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('★ THE SCALE NEVER LIES ★', 0, -h - 34);
  }
}

function drawScale(ctx, x, y, scale, vertical) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(vertical ? -Math.PI / 2.4 : -0.12);
  // Balok timbangan.
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.stroke();
  ctx.fillStyle = '#7b2d1e';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  // Dua piringan.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 30, 0); ctx.lineTo(s * 30, 16); ctx.stroke();
    ctx.fillStyle = '#b7950b';
    ctx.beginPath(); ctx.arc(s * 30, 20, 11, 0, Math.PI); ctx.fill();
  }
  ctx.restore();
}

function drawLuma(ctx, f, p, t) {
  const h = f.def.height;
  const attacking = f.state === 'attack' && f.attack;
  const move = attacking ? f.attack.move : null;
  const armOut = attacking && f.attack.frame >= move.startup * 0.6 ? 1 : 0;
  const airborne = !f.onGround;
  // Pita mengalir di belakang (identitas LUMA).
  const wave = Math.sin(t / 180) * 10;
  ctx.strokeStyle = p.secondary;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-14, -118);
  ctx.bezierCurveTo(-60, -120 + wave, -84, -84 - wave, -104, -96 + wave);
  ctx.stroke();
  ctx.strokeStyle = '#ff8fd1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -108);
  ctx.bezierCurveTo(-52, -96 - wave, -70, -64 + wave, -92, -70 - wave);
  ctx.stroke();
  // Kaki ramping.
  ctx.fillStyle = p.skin;
  const kick = attacking && move && move.kind === 'air' ? 26 : 0;
  const step = f.state === 'walk' ? Math.sin(t / 80) * 10 : 0;
  ctx.fillRect(-14 + step, -40, 11, 40 - kick);
  ctx.fillRect(4 - step, -40, 11, 40);
  if (kick) {
    ctx.fillRect(10, -78, 34, 10); // tendangan udara ke depan
  }
  // Gaun akrobat langsing.
  ctx.fillStyle = p.primary;
  ctx.beginPath();
  ctx.moveTo(-16, -36);
  ctx.quadraticCurveTo(-22, -100, -10, -118);
  ctx.lineTo(12, -118);
  ctx.quadraticCurveTo(22, -100, 16, -36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.trim;
  ctx.fillRect(-16, -72, 32, 6);
  // Lengan + LAMPION API (senjata khas LUMA).
  const armY = -104;
  const reach = armOut ? 52 : 10;
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10, armY); ctx.lineTo(22 + reach, armY - 2); ctx.stroke();
  drawLantern(ctx, 28 + reach, armY + 2, t, move && move.kind === 'super');
  // Lengan kiri ke atas (pose akrobat).
  ctx.beginPath(); ctx.moveTo(-8, armY); ctx.lineTo(-24, armY - 26); ctx.stroke();
  // Kepala + sanggul.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(2, -134, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c1a2e';
  ctx.beginPath(); ctx.arc(2, -140, 15, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -154, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-12, -144, 28, 5);
  ctx.fillStyle = '#1a1025';
  ctx.fillRect(8, -138, 4, 4);
  if (airborne) {
    ctx.fillStyle = 'rgba(255, 211, 77, 0.9)';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✦ ACROBAT ✦', 0, -h - 26);
  }
  if (f.state === 'win') {
    ctx.fillStyle = 'rgba(255, 211, 77, 0.95)';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('★ THE LANTERNS DANCE FOR HER ★', 0, -h - 34);
  }
}

function drawLantern(ctx, x, y, t, superGlow) {
  ctx.save();
  ctx.translate(x, y);
  if (superGlow) {
    ctx.fillStyle = 'rgba(255, 157, 0, 0.35)';
    ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(t / 120) * 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 157, 0, 0.25)';
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f39c12';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7b2d1e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -12, 5, Math.PI, 0); ctx.stroke();
  ctx.restore();
}

function drawKoBody(ctx, f, p) {
  // Terbaring di lantai, mata X.
  ctx.fillStyle = p.primary;
  ctx.beginPath();
  ctx.ellipse(0, -16, 62, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(66, -18, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a1025';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, -24); ctx.lineTo(68, -16); ctx.moveTo(68, -24); ctx.lineTo(60, -16);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.fillRect(-62, -22, 30, 10);
  ctx.fillRect(-62, -8, 30, 10);
}

// -------------------------------------------------------------- projectiles & fx
function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    if (p.kind === 'baz') {
      ctx.fillStyle = '#8e6b2f';
      ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e67e22';
      ctx.beginPath(); ctx.arc(p.x - 4, p.y - 3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(p.x + 4, p.y + 2, 3, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'PEPPER!', p.x, p.y - 18, 11, '#ffd34d', 'center', 'bold');
    } else {
      ctx.fillStyle = 'rgba(255, 157, 0, 0.4)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'EMBER!', p.x, p.y - 22, 11, '#ff9d00', 'center', 'bold');
    }
  }
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.life * 0.4);
    ctx.fillRect(-s.size, -2, s.size * 2, 4);
    ctx.fillRect(-2, -s.size, 4, s.size * 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const d of match.damageNumbers) {
    ctx.globalAlpha = Math.min(1, d.life / 20);
    outlineText(ctx, d.text, d.x, d.y, 22, d.color, 'center', '900');
  }
  ctx.globalAlpha = 1;
}

function drawRangeGuides(ctx, f1, f2) {
  // Garis jangkauan di lantai: judge bisa membaca jarak serangan.
  // Label digabung jadi satu pill saat kedua segmen bertumpuk.
  const segs = [f1, f2].map((f) => {
    const longest = Math.max(...f.def.moves.filter((m) => m.kind !== 'projectile' && m.kind !== 'super').map((m) => m.reach));
    const x0 = f.x + f.facing * (f.def.width / 2);
    const x1 = f.x + f.facing * (f.def.width / 2 + longest);
    return { f, longest, lo: Math.min(x0, x1), hi: Math.max(x0, x1) };
  });
  for (const s of segs) {
    ctx.strokeStyle = 'rgba(255, 211, 77, 0.4)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.lo, ARENA.floorY + 2); ctx.lineTo(s.hi, ARENA.floorY + 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  const overlap = segs[0].hi > segs[1].lo && segs[1].hi > segs[0].lo;
  // Saat ada fighter KO, tubuhnya terbaring di lantai tepat di tempat pill
  // biasa (floorY - 30) — naikkan pill ke bawah HUD supaya tidak menutupi
  // fighter yang KO. Tanpa KO, posisi pill tidak berubah.
  const pillY = (f1.state === 'ko' || f2.state === 'ko') ? 100 : ARENA.floorY - 30;
  ctx.font = 'bold 10px Arial';
  if (overlap) {
    const label = `REACH: ${(segs[0].longest / 64).toFixed(1)}m vs ${(segs[1].longest / 64).toFixed(1)}m`;
    const w = ctx.measureText(label).width + 12;
    const cx = (f1.x + f2.x) / 2;
    ctx.fillStyle = 'rgba(10, 5, 20, 0.8)';
    rr(ctx, cx - w / 2, pillY, w, 15, 4);
    ctx.fill();
    text(ctx, label, cx, pillY + 11, 10, '#ffd34d', 'center', 'bold');
  } else {
    for (const s of segs) {
      const label = `REACH ${(s.longest / 64).toFixed(1)}m`;
      const w = ctx.measureText(label).width + 12;
      const cx = (s.lo + s.hi) / 2;
      ctx.fillStyle = 'rgba(10, 5, 20, 0.8)';
      rr(ctx, cx - w / 2, pillY, w, 15, 4);
      ctx.fill();
      text(ctx, label, cx, pillY + 11, 10, '#ffd34d', 'center', 'bold');
    }
  }
  // Label bahaya sudut.
  for (const f of [f1, f2]) {
    const nearWall = f.x < ARENA.leftWall + 60 || f.x > ARENA.rightWall - 60;
    if (nearWall) {
      text(ctx, '⚠ DANGER: CORNER — no escape!', f.x, ARENA.floorY - f.def.height - 44, 13, '#ff4d4d', 'center', 'bold');
    }
  }
}

// ------------------------------------------------------------------ HUD
function drawHealthBar(ctx, f, x, y, w, flip) {
  const pct = Math.max(0, f.hp / 100);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 2, y - 2, w + 4, 26, 6); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#ff4d4d');
  grad.addColorStop(0.55, '#ffb84d');
  grad.addColorStop(1, '#7dff8a');
  ctx.fillStyle = '#3a0d0d';
  rr(ctx, x, y, w, 22, 5); ctx.fill();
  ctx.fillStyle = grad;
  if (pct > 0) {
    if (flip) { rr(ctx, x + w * (1 - pct), y, w * pct, 22, 5); }
    else { rr(ctx, x, y, w * pct, 22, 5); }
    ctx.fill();
  }
  // Tick tiap 25 HP.
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w * i) / 4, y); ctx.lineTo(x + (w * i) / 4, y + 22); ctx.stroke();
  }
  // Nama + round pips.
  const nameX = flip ? x + w : x;
  text(ctx, `${f.def.name} — ${f.def.epithet.toUpperCase()}`, nameX, y - 8, 17, '#fff3d6', flip ? 'right' : 'left', '900');
  for (let i = 0; i < 2; i++) {
    const px = flip ? x + w - 14 - i * 22 : x + 14 + i * 22;
    ctx.fillStyle = i < f.roundsWon ? UI.gold : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(px, y + 36, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = UI.gold; ctx.lineWidth = 1.5; ctx.stroke();
  }
  text(ctx, `${Math.ceil(f.hp)} HP`, flip ? x - 8 : x + w + 8, y + 17, 15, '#fff3d6', flip ? 'right' : 'left', 'bold');
}

function drawSuperMeter(ctx, f, x, y, w, label) {
  text(ctx, label, x, y - 6, 11, UI.gold, 'left', 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, 12, 6); ctx.fill();
  const pct = f.meter / 100;
  if (pct > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ff9d00'); g.addColorStop(1, '#ffd34d');
    ctx.fillStyle = g;
    rr(ctx, x, y, w * pct, 12, 6); ctx.fill();
  }
  if (f.meter >= 100) {
    ctx.fillStyle = '#ff9d00';
    const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 150);
    ctx.globalAlpha = pulse;
    text(ctx, '★ SUPER READY — press ' + (f.side === 1 ? 'H' : '/') + ' ★', x, y + 26, 11, '#ff9d00', 'left', '900');
    ctx.globalAlpha = 1;
  }
}

function drawHUD(ctx, state) {
  const { match, f1, f2 } = state;
  // Top bar.
  ctx.fillStyle = 'rgba(12, 7, 24, 0.72)';
  ctx.fillRect(0, 0, W, 86);
  ctx.fillStyle = UI.gold;
  ctx.fillRect(0, 86, W, 2);
  drawHealthBar(ctx, f1, 24, 34, 500, false);
  drawHealthBar(ctx, f2, 756, 34, 500, true);
  // Timer tengah.
  ctx.fillStyle = '#1a1025';
  ctx.beginPath(); ctx.arc(640, 42, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = UI.gold; ctx.lineWidth = 3; ctx.stroke();
  const secs = Math.max(0, Math.ceil(match.timerFrames / 60));
  text(ctx, String(secs), 640, 54, 30, secs <= 10 ? '#ff4d4d' : '#fff3d6', 'center', '900');
  text(ctx, `ROUND ${match.round}`, 640, 80, 11, UI.gold, 'center', 'bold');
  text(ctx, `${GAME.tournament} · ${GAME.stageName.toUpperCase()}, ${GAME.stageCity.toUpperCase()}`, 640, 14, 11, UI.cream, 'center', 'bold');
}

// ------------------------------------------------------------ side panels
function drawMovePanel(ctx, f, x, y, side) {
  const w = 230;
  const h = 332; // header 34 + 6 move x 48 + padding bawah
  panel(ctx, x, y, w, h, `MOVE LIST — ${f.def.name}`);
  // Tombol ',' '.' '/' P2 nyaris tak terbaca di Arial bold 15px (koma
  // terlihat seperti titik, ketiganya seperti '[.]'); pakai kata supaya
  // ketiganya jelas. Berlaku juga untuk kombo ('↑ + , (air)') & super.
  const keyWord = (s) => s.replace(/,/g, 'COMMA').replace(/\./g, 'PERIOD').replace(/\//g, 'SLASH');
  let yy = y + 40;
  for (const m of f.def.moves) {
    const isSuper = m.kind === 'super';
    const ready = isSuper && f.meter >= 100;
    const keyText = isSuper ? `[${keyWord(m.input.split(' ')[0])} ★]` : `[${keyWord(m.input)}]`;
    ctx.fillStyle = isSuper ? (ready ? '#ff9d00' : '#8a7a5a') : '#fff3d6';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(m.name, x + 10, yy);
    // Kecilkan font tombol bila label kata (mis. '[↑ + COMMA (air)]')
    // akan menabrak nama move — jangan sampai tumpang tindih.
    const nameW = ctx.measureText(m.name).width;
    let keySize = 15;
    ctx.font = `bold ${keySize}px Arial`;
    while (keySize > 10 && ctx.measureText(keyText).width > w - 20 - nameW - 8) {
      keySize -= 1;
      ctx.font = `bold ${keySize}px Arial`;
    }
    ctx.fillStyle = UI.gold;
    ctx.textAlign = 'right';
    ctx.fillText(keyText, x + w - 10, yy);
    yy += 15;
    ctx.fillStyle = '#cdbfe0';
    ctx.font = '11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`${(m.reach / 64).toFixed(1)}m · ${m.startup}f start · ${m.recovery}f rec · ${m.damage} dmg`, x + 10, yy);
    yy += 13;
    ctx.fillStyle = '#9d8fb5';
    ctx.font = 'italic 10px Arial';
    ctx.fillText(m.note, x + 10, yy);
    yy += 20;
  }
  // Super meter di bawah panel.
  drawSuperMeter(ctx, f, x + 10, y + h + 26, w - 20, `SUPER — ${f.def.name}`);
  // Combo counter.
  const cy = y + h + 58;
  ctx.fillStyle = UI.panel;
  rr(ctx, x, cy, w, 32, 8); ctx.fill();
  ctx.strokeStyle = f.combo >= 3 ? '#ff9d00' : UI.panelBorder;
  ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, f.combo >= 2 ? `COMBO x${f.combo}` : 'COMBO —', x + 12, cy + 22, 16, f.combo >= 3 ? '#ff9d00' : '#cdbfe0', 'left', '900');
  text(ctx, `max x${f.stats.maxCombo}`, x + w - 12, cy + 22, 12, '#9d8fb5', 'right', 'bold');
}

function drawReadPanel(ctx, f, other, ai, x, y, w) {
  const r = ai ? aiReadText(ai, f, other) : readFromState(f);
  panel(ctx, x, y, w, 92, `READ — ${f.def.name}`);
  ctx.fillStyle = r.danger ? '#ff4d4d' : UI.good;
  ctx.font = '900 16px Arial';
  ctx.textAlign = 'left';
  ctx.fillText((r.danger ? '⚠ ' : '● ') + r.label, x + 10, y + 46);
  ctx.fillStyle = '#e8dcf5';
  ctx.font = '12px Arial';
  wrapText(ctx, r.detail, x + 10, y + 66, w - 20, 15);
  const punish = r.danger ? 'PUNISH WINDOW: after the move whiffs' : 'Safe to approach — test the range';
  ctx.fillStyle = '#9d8fb5';
  ctx.font = 'italic 11px Arial';
  ctx.fillText(punish, x + 10, y + 84);
}

function readFromState(f) {
  if (f.state === 'attack' && f.attack) {
    const left = Math.max(0, f.attack.move.startup - f.attack.frame);
    return { label: 'WINDING UP', detail: `${f.attack.move.name} in ${(left / 60).toFixed(1)}s — BLOCK!`, danger: true };
  }
  if (f.blocking || f.state === 'block') return { label: 'HOLDING BLOCK', detail: 'throw a projectile or wait it out', danger: false };
  if (!f.onGround) return { label: 'AIRBORNE', detail: 'air attack coming — anti-air now', danger: true };
  return { label: 'FEELING YOU OUT', detail: 'watching range — test with a jab', danger: false };
}

// ------------------------------------------------------------ bottom bars
function drawDialogue(ctx, state) {
  const a = state.announcer;
  panel(ctx, 14, 640, 700, 116, `${GAME.announcer} — LIVE COMMENTARY`);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'left';
  wrapText(ctx, a.text, 28, 686, 672, 20);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '13px Arial';
  wrapText(ctx, a.sub, 28, 726, 672, 18);
}

function wrapText(ctx, str, x, y, maxW, lineH) {
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}

function drawControlBar(ctx, state) {
  ctx.fillStyle = 'rgba(12, 7, 24, 0.85)';
  ctx.fillRect(0, 766, W, 34);
  ctx.fillStyle = UI.gold;
  ctx.fillRect(0, 766, W, 2);
  const left = 'P1 BAZ: A/D move · W jump · S block · F jab · G swing · H bomb / SUPER';
  const right = 'P2 LUMA: ←/→ move · ↑ jump · ↓ block · , flick · . whip · / ember / SUPER';
  text(ctx, left, 16, 789, 13, '#fff3d6', 'left', 'bold');
  text(ctx, right, 1264, 789, 13, '#fff3d6', 'right', 'bold');
  text(ctx, state.muted ? 'M — sound OFF' : 'M — sound ON', 640, 789, 12, '#9d8fb5', 'center', 'bold');
}

// ------------------------------------------------------------------ fight
export function drawFight(ctx, state) {
  const { match, f1, f2 } = state;
  drawStage(ctx, state);
  drawRangeGuides(ctx, f1, f2);
  drawProjectiles(ctx, match);
  drawFighter(ctx, f1, state);
  drawFighter(ctx, f2, state);
  drawSparks(ctx, match);
  drawHUD(ctx, state);
  drawMovePanel(ctx, f1, 14, 96, 1);
  drawMovePanel(ctx, f2, 1036, 96, 2);
  drawReadPanel(ctx, f2, f1, state.ai2, 1036, 526, 230);
  drawReadPanel(ctx, f1, f2, state.ai1, 14, 526, 230);
  drawDialogue(ctx, state);
  // Banner momen besar di tengah.
  if (match.banner) {
    const b = match.banner;
    outlineText(ctx, b.text, 640, 200, 58, b.color, 'center', '900');
    if (b.sub) outlineText(ctx, b.sub, 640, 238, 20, '#fff3d6', 'center', 'bold');
  }
  drawControlBar(ctx, state);
}

// ------------------------------------------------------------------ title
export function drawTitle(ctx, state) {
  drawStage(ctx, state);
  // Gelapkan stage supaya teks terbaca.
  ctx.fillStyle = 'rgba(12, 6, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  // Fighter besar di kanan-kiri sebagai strip karakter.
  const f1 = state.f1; const f2 = state.f2;
  ctx.save();
  ctx.translate(150, 560); ctx.scale(1.9, 1.9);
  drawBazStandalone(ctx, state);
  ctx.restore();
  ctx.save();
  ctx.translate(1130, 560); ctx.scale(-1.9, 1.9);
  drawLumaStandalone(ctx, state);
  ctx.restore();

  outlineText(ctx, GAME.title, 640, 130, 72, UI.gold, 'center', '900');
  text(ctx, GAME.subtitle, 640, 168, 18, '#fff3d6', 'center', 'bold');
  text(ctx, `${GAME.tournament} · ${GAME.stageName.toUpperCase()} · ${GAME.stageCity.toUpperCase()} · Announcer: ${GAME.announcer}`, 640, 196, 14, UI.cream, 'center', 'bold');

  // Menu mode.
  const menu = ['1 — VERSUS (2 players, one keyboard)', '2 — ARCADE (you vs LUMA AI)', '3 — TRAINING (endless timer, dummy AI)'];
  panel(ctx, 400, 230, 480, 150, 'CHOOSE YOUR BOUT');
  menu.forEach((m, i) => {
    const sel = state.menuIndex === i;
    ctx.fillStyle = sel ? UI.gold : '#e8dcf5';
    ctx.font = `${sel ? '900' : 'bold'} 17px Arial`;
    ctx.textAlign = 'left';
    ctx.fillText((sel ? '▶ ' : '   ') + m, 420, 272 + i * 36);
  });

  // Records.
  const r = state.records;
  panel(ctx, 400, 396, 480, 92, 'RECORDS — THE BAZAAR REMEMBERS');
  text(ctx, `WINS ${r.wins}   LOSSES ${r.losses}   TOTAL KOs ${r.kos}`, 420, 432, 15, '#fff3d6', 'left', 'bold');
  text(ctx, `BEST STREAK ${r.bestStreak}   CURRENT STREAK ${r.streak}   MATCHES ${r.matches}`, 420, 458, 15, '#fff3d6', 'left', 'bold');
  text(ctx, 'Best combo ever: x' + r.bestCombo + ' · Most damage in one round: ' + r.bestDamage, 420, 478, 13, '#cdbfe0', 'left', 'bold');

  // Strip pilih karakter.
  panel(ctx, 90, 516, 420, 120, 'P1 — BAZ · THE SPICE MERCHANT');
  text(ctx, 'Heavy brawler · giant brass scale', 110, 556, 14, '#fff3d6', 'left', 'bold');
  text(ctx, '6 moves: jab, swing, pepper bomb,', 110, 580, 13, '#cdbfe0', 'left', 'bold');
  text(ctx, 'stomp, caravan charge, GOLDEN MONSOON', 110, 600, 13, '#cdbfe0', 'left', 'bold');
  text(ctx, 'Slow, but every hit HURTS. 12 dmg charge.', 110, 622, 13, '#ffd34d', 'left', 'bold');
  panel(ctx, 770, 516, 420, 120, 'P2 — LUMA · THE LANTERN ACROBAT');
  text(ctx, 'Fast aerial · lantern flame & ribbon', 790, 556, 14, '#fff3d6', 'left', 'bold');
  text(ctx, '6 moves: flick, ribbon whip, ember toss,', 790, 580, 13, '#cdbfe0', 'left', 'bold');
  text(ctx, 'acrobat kick, lantern spin, FESTIVAL', 790, 600, 13, '#cdbfe0', 'left', 'bold');
  text(ctx, 'Fastest jab in the bazaar: 5 frames.', 790, 622, 13, '#7dff8a', 'left', 'bold');

  text(ctx, 'ENTER / click — start bout · M — sound · HOW TO PLAY: F/G/H vs , . / · block with S / ↓', 640, 668, 13, '#9d8fb5', 'center', 'bold');
  text(ctx, 'A complete 2-player fighting game — 12 named moves with reach, startup & recovery · 3 rounds · 60s timer · super meter · counters', 640, 692, 12, '#9d8fb5', 'center', 'bold');
  drawControlBar(ctx, state);
}

function drawBazStandalone(ctx, state) {
  // Gambar BAZ menghadap kanan di koordinat lokal (kaki di 0,0).
  const fake = { def: state.f1.def, side: 1, state: 'idle', attack: null, onGround: true };
  drawBaz(ctx, fake, PALETTE.baz, state.time);
}

function drawLumaStandalone(ctx, state) {
  const fake = { def: state.f2.def, side: 2, state: 'idle', attack: null, onGround: true };
  drawLuma(ctx, fake, PALETTE.luma, state.time);
}

// -------------------------------------------------------------------- win
export function drawWin(ctx, state) {
  const { match, f1, f2 } = state;
  const winner = match.winner || f1;
  const loser = winner === f1 ? f2 : f1;
  drawStage(ctx, state);
  ctx.fillStyle = 'rgba(12, 6, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  // Pemenang berpose besar.
  ctx.save();
  ctx.translate(300, 600);
  ctx.scale(winner.facing === 1 ? 2.4 : -2.4, 2.4);
  if (winner.def.id === 'baz') drawBazStandalone(ctx, state);
  else drawLumaStandalone(ctx, state);
  ctx.restore();
  // Pecundang terbaring di kanan bawah.
  ctx.save();
  ctx.translate(980, 632);
  ctx.scale(1.1, 1.1);
  ctx.globalAlpha = 0.8;
  drawFighter(ctx, { ...loser, x: 0, y: 0, state: 'ko' }, state);
  ctx.restore();
  ctx.globalAlpha = 1;

  outlineText(ctx, `${winner.def.name} WINS THE BOUT!`, 640, 110, 56, UI.gold, 'center', '900');
  text(ctx, `${winner.def.name} — ${winner.def.epithet} · ${GAME.tournament} · ${GAME.stageName}, ${GAME.stageCity}`, 640, 146, 16, '#fff3d6', 'center', 'bold');
  const score = state.winScore;
  panel(ctx, 560, 180, 560, 300, 'THE TALLY — HOW THE BOUT WAS WON');
  const rows = [
    ['Rounds', score.rounds],
    ['Damage dealt', `${score.damageDealt}`],
    ['Hits landed', `${score.hitsLanded}`],
    ['Counter hits', `${score.counters}`],
    ['Max combo', `x${score.maxCombo}`],
    ['Blocks', `${score.blocks}`],
    ['Supers unleashed', `${score.supers}`],
    ['Time left in final round', `${score.timeLeft}s`],
  ];
  let yy = 224;
  for (const [k, v] of rows) {
    text(ctx, k, 580, yy, 16, '#e8dcf5', 'left', 'bold');
    text(ctx, v, 1100, yy, 16, UI.gold, 'right', '900');
    yy += 32;
  }
  // Grade.
  ctx.fillStyle = '#1a1025';
  ctx.beginPath(); ctx.arc(640, 560, 64, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = UI.gold; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, score.grade, 640, 584, 64, UI.gold, 'center', '900');
  text(ctx, 'GRADE', 640, 648, 13, '#fff3d6', 'center', 'bold');
  text(ctx, 'REMATCH — press R · NEXT FIGHT — press N · TITLE — press ESC', 640, 700, 15, '#fff3d6', 'center', 'bold');
  const r = state.records;
  text(ctx, `Records now: ${r.wins} wins · ${r.kos} total KOs · best streak ${r.bestStreak}`, 640, 728, 13, '#cdbfe0', 'center', 'bold');
  drawControlBar(ctx, state);
}

// -------------------------------------------------------------- dispatcher
export function drawScene(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'win') drawWin(ctx, state);
  else drawFight(ctx, state);
}
