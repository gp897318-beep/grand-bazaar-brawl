// GRAND BAZAAR BRAWL — shots.js
// Staging deterministik untuk screenshot (?shot=title|fight|ko|win).
// Setiap shot membangun SATU frame yang sama persis setiap kali dijalankan:
// posisi, HP, meter, combo, spark & teks momen disetel eksplisit —
// bukan hasil permainan acak. Dipakai juga oleh autopilot demo.

import { MATCH } from './config.js';
import { startRound, setBanner } from './combat.js';

// Pasang spark buatan di titik kontak (x, y) — meniru hit yang baru mendarat.
function stageSparks(match, x, y, color, count, size) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3;
    match.sparks.push({
      id: 1000 + i, x, y,
      vx: Math.cos(a) * 5, vy: Math.sin(a) * 5 - 1,
      life: 14, maxLife: 14, color, size: size || 9,
    });
  }
  // Kilatan benturan putih di tengah.
  match.sparks.push({
    id: 1999, x, y, vx: 0, vy: 0, life: 14, maxLife: 14, color: '#ffffff', size: 16,
  });
}

function stageDamage(match, x, y, text, color) {
  match.damageNumbers.push({ x, y, text, color, life: 40 });
}

export function applyShot(state, shot) {
  const { match, f1, f2 } = state;
  state.shot = shot;
  state.frozen = true; // frame beku: tidak ada update logika setelah staging

  if (shot === 'title') {
    state.mode = 'title';
    state.menuIndex = 0;
    state.records = {
      wins: 14, losses: 6, kos: 23, bestStreak: 5, streak: 3,
      matches: 20, bestCombo: 9, bestDamage: 87,
    };
    return;
  }

  if (shot === 'fight') {
    // Mid-combo ronde 2: BAZ baru mendaratkan SCALE SWING sebagai COUNTER,
    // LUMA dalam blockstun, combo x7, meter nyaris penuh.
    state.mode = 'fight';
    match.round = 2;
    match.phase = 'fight';
    match.phaseFrame = 0;
    match.timerFrames = 43 * 60;
    match.hitstop = 0;
    f1.x = 520; f2.x = 720;
    f1.y = f2.y = 622;
    f1.facing = 1; f2.facing = -1;
    f1.hp = 82; f2.hp = 61;
    f1.meter = 78; f2.meter = 64;
    f1.roundsWon = 1; f2.roundsWon = 0;
    f1.combo = 7; f1.comboTimer = 80;
    f1.stats.maxCombo = 7; f1.stats.counters = 2; f1.stats.damageDealt = 39;
    f1.stats.hitsLanded = 9; f1.stats.blocks = 1;
    f2.stats.blocks = 4; f2.stats.maxCombo = 3;
    // BAZ di tengah SCALE SWING (frame aktif), LUMA blockstun.
    const swing = f1.def.moves[1];
    f1.state = 'attack';
    f1.stateFrame = 12;
    f1.attack = { move: swing, frame: 13, hitApplied: true };
    f2.state = 'blockstun';
    f2.stateFrame = 4;
    f2.blocking = false;
    const hitX = 640; const hitY = 622 - 100;
    stageSparks(match, hitX, hitY, '#ffd34d', 16);
    stageSparks(match, hitX, hitY, '#ff5d5d', 8);
    stageDamage(match, hitX, hitY - 40, '-9', '#ffffff');
    stageDamage(match, hitX + 64, hitY - 74, '+350', '#ffd34d');
    setBanner(match, 'COUNTER HIT!', 'BAZ caught LUMA mid-spin — COMBO x7', 99999, '#ff5d5d');
    state.announcer = {
      text: '“BAZ caught LUMA mid-spin — a PUNISH, and the bazaar ROARS!”',
      sub: 'ZAHRA: LUMA is in blockstun for 0.3s — BAZ, press the advantage NOW.',
    };
    return;
  }

  if (shot === 'ko') {
    // Momen K.O. ronde 3: LUMA HP 0 terbaring, BAZ pose menang, meter penuh.
    state.mode = 'fight';
    match.round = 3;
    match.phase = 'roundEnd';
    match.phaseFrame = 40;
    match.timerFrames = 12 * 60;
    match.hitstop = 0;
    f1.x = 600; f2.x = 780;
    f1.y = f2.y = 622;
    f1.facing = 1; f2.facing = -1;
    f1.hp = 47; f2.hp = 0;
    f1.meter = 100; f2.meter = 88;
    f1.roundsWon = 1; f2.roundsWon = 1;
    f1.combo = 9; f1.comboTimer = 60;
    f1.stats.maxCombo = 9; f1.stats.counters = 3; f1.stats.damageDealt = 71;
    f1.stats.hitsLanded = 14; f1.stats.supers = 1;
    f2.stats.blocks = 6; f2.stats.maxCombo = 4;
    f1.state = 'win';
    f1.stateFrame = 40;
    f2.state = 'ko';
    f2.stateFrame = 40;
    stageSparks(match, 780, 622 - 90, '#ffd34d', 22);
    stageSparks(match, 780, 622 - 90, '#ff9d00', 10);
    stageDamage(match, 780, 622 - 160, '-25', '#ff5d5d');
    setBanner(match, 'K.O.!', 'GOLDEN MONSOON ends it — BAZ takes Round 3', 99999, '#ff4d4d');
    state.announcer = {
      text: '“GOLDEN MONSOON! The saffron storm swallows LUMA — THAT IS A KNOCKOUT!”',
      sub: 'ZAHRA: BAZ wins the bout 2–1. The spice merchant keeps his stall tonight.',
    };
    return;
  }

  if (shot === 'win') {
    // Layar kemenangan lengkap dengan rincian skor & grade.
    state.mode = 'win';
    match.round = 3;
    match.phase = 'matchEnd';
    match.timerFrames = 12 * 60;
    f1.x = 300; f2.x = 1010;
    f1.hp = 47; f2.hp = 0;
    f1.meter = 34; f2.meter = 88;
    f1.roundsWon = 2; f2.roundsWon = 1;
    match.winner = f1;
    state.winScore = {
      damageDealt: 71, counters: 3, maxCombo: 9, blocks: 1,
      supers: 1, hitsLanded: 14, rounds: '2 – 1', timeLeft: 12, grade: 'S',
    };
    state.records = {
      wins: 15, losses: 6, kos: 24, bestStreak: 5, streak: 4,
      matches: 21, bestCombo: 9, bestDamage: 87,
    };
    state.announcer = {
      text: '“And the Night Bazaar has its champion — BAZ, the Spice Merchant!”',
      sub: 'ZAHRA: Grade S — nine-hit max combo, three counters, one super. A masterclass.',
    };
    return;
  }

  // Shot tidak dikenal: kembali ke title.
  state.mode = 'title';
}

// Daftar shot yang dikenali (dipakai index.html ?shot=...).
export const SHOT_NAMES = ['title', 'fight', 'ko', 'win'];
export const SHOT_FILES = {
  title: '1-title.jpg',
  fight: '2-fight.jpg',
  ko: '3-ko.jpg',
  win: '4-win.jpg',
};
