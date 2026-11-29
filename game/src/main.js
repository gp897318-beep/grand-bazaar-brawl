// GRAND BAZAAR BRAWL — main.js
// Orkestrasi game: state machine (title → fight → win), loop 60 fps,
// mode VS / ARCADE / TRAINING, autopilot AI, records (localStorage),
// announcer, dan staging screenshot ?shot=.
// Canvas 1280x800, semua file lokal, tanpa network.

import { ARENA, GAME, MATCH } from './config.js';
import { FIGHTERS } from './fighters.js';
import { createInput, attachKeyboard, readPlayerIntent, clearPressed, P1_KEYS, P2_KEYS } from './input.js';
import { createFighter, createMatch, startRound, stepMatch, matchScore } from './combat.js';
import { createAi, aiIntent } from './ai.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const demoParam = params.get('demo') === '1';

// ---- records (localStorage, aman bila tidak tersedia) ----
const RECORD_KEY = 'grand-bazaar-brawl-records-v1';
function loadRecords() {
  const fallback = { wins: 0, losses: 0, kos: 0, bestStreak: 0, streak: 0, matches: 0, bestCombo: 0, bestDamage: 0 };
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}
function saveRecords(r) {
  try { localStorage.setItem(RECORD_KEY, JSON.stringify(r)); } catch { /* abaikan */ }
}

// ---- state global ----
const state = {
  mode: 'title',           // title | fight | win
  mode2: 'versus',         // versus | arcade | training
  match: createMatch(),
  f1: createFighter(FIGHTERS.baz, 1, 430),
  f2: createFighter(FIGHTERS.luma, 2, 850),
  ai1: null,               // AI P1 (demo title / training dummy)
  ai2: null,               // AI P2 (arcade / demo)
  menuIndex: 0,
  records: loadRecords(),
  announcer: {
    text: '“Welcome to the Night Bazaar! BAZ the Spice Merchant faces LUMA the Lantern Acrobat — pick your bout!”',
    sub: 'ZAHRA: Two fighters, twelve named moves, three rounds. The crowd is already betting saffron.',
  },
  winScore: null,
  time: 0,
  frozen: false,
  shot: null,
  muted: false,
};

// ---- announcer: komentar hidup mengikuti jalannya ronde ----
const COMMENTS = {
  intro: [
    '“The stalls are shut, the lanterns are lit — it is FIGHT NIGHT in Port Zafira!”',
    '“BAZ weighs his scale. LUMA lights her lantern. Somebody is going home with saffron.”',
  ],
  lowHp: [
    '“{name} is hurt — one clean hit ends this round! The crowd holds its breath!”',
    '“{name} is on the ropes! Block, dodge, or go out swinging!”',
  ],
  superReady: [
    '“{name} has a FULL super meter — one button press and the bazaar explodes!”',
    '“SUPER READY for {name}! The other fighter should NOT be standing there!”',
  ],
  combo: [
    '“COMBO x{combo}! {name} is cooking — the merchants are throwing coins!”',
    '“x{combo} and counting! Somebody stop {name} before the whole stall goes up!”',
  ],
};
let lastCommentKey = '';

function setComment(text, sub) {
  state.announcer = { text, sub };
}

function pickComment(kind, vars) {
  const list = COMMENTS[kind];
  const line = list[Math.floor(Math.random() * list.length)];
  return line.replace('{name}', vars.name || '').replace('{combo}', String(vars.combo || ''));
}

function updateAnnouncer() {
  const { match, f1, f2 } = state;
  if (match.phase !== 'fight') return;
  const low = f1.hp <= 20 ? f1 : f2.hp <= 20 ? f2 : null;
  if (low) {
    const key = `low-${low.side}-${Math.floor(state.time / 6000)}`;
    if (key !== lastCommentKey) {
      lastCommentKey = key;
      setComment(pickComment('lowHp', { name: low.def.name }),
        `ZAHRA: ${low.def.name} has ${Math.ceil(low.hp)} HP left — every hit matters now.`);
    }
    return;
  }
  const ready = f1.meter >= 100 ? f1 : f2.meter >= 100 ? f2 : null;
  if (ready) {
    const key = `super-${ready.side}-${Math.floor(state.time / 8000)}`;
    if (key !== lastCommentKey) {
      lastCommentKey = key;
      setComment(pickComment('superReady', { name: ready.def.name }),
        `ZAHRA: Press ${ready.side === 1 ? 'H' : '/'} to unleash ${ready.def.name}'s super art.`);
    }
    return;
  }
  const hot = f1.combo >= 4 ? f1 : f2.combo >= 4 ? f2 : null;
  if (hot) {
    const key = `combo-${hot.side}-${hot.combo}`;
    if (key !== lastCommentKey) {
      lastCommentKey = key;
      setComment(pickComment('combo', { name: hot.def.name, combo: hot.combo }),
        `ZAHRA: Max combo so far this bout: x${Math.max(f1.stats.maxCombo, f2.stats.maxCombo)}.`);
    }
  }
}

// ---- mulai bout ----
function startBout(mode2) {
  state.mode2 = mode2;
  state.mode = 'fight';
  state.f1 = createFighter(FIGHTERS.baz, 1, 430);
  state.f2 = createFighter(FIGHTERS.luma, 2, 850);
  state.match = createMatch();
  state.ai1 = null;
  state.ai2 = null;
  if (mode2 === 'arcade') state.ai2 = createAi(20261129, 0.65);
  if (mode2 === 'training') {
    state.ai2 = createAi(77, 0.25);
    state.match.timerFrames = 999 * 60; // training: timer tak berujung
  }
  if (demoParam) {
    state.ai1 = createAi(1234, 0.6);
    state.ai2 = createAi(9876, 0.6);
  }
  startRound(state.match, state.f1, state.f2);
  setComment(pickComment('intro', {}),
    `ZAHRA: Round 1 — ${GAME.tournament}. First to 2 rounds takes the bout.`);
  sfx.round();
}

function endMatchToTitle() {
  state.mode = 'title';
  state.winScore = null;
  state.f1 = createFighter(FIGHTERS.baz, 1, 430);
  state.f2 = createFighter(FIGHTERS.luma, 2, 850);
  state.match = createMatch();
  setComment('“Welcome to the Night Bazaar! BAZ the Spice Merchant faces LUMA the Lantern Acrobat — pick your bout!”',
    'ZAHRA: Two fighters, twelve named moves, three rounds. The crowd is already betting saffron.');
}

// ---- input ----
const input = createInput();
attachKeyboard(input, (code) => {
  ensureAudio();
  if (code === 'KeyM') {
    state.muted = toggleMute();
    return;
  }
  if (state.mode === 'title') {
    if (code === 'Digit1' || code === 'Numpad1') { startBout('versus'); sfx.select(); }
    else if (code === 'Digit2' || code === 'Numpad2') { startBout('arcade'); sfx.select(); }
    else if (code === 'Digit3' || code === 'Numpad3') { startBout('training'); sfx.select(); }
    else if (code === 'Enter' || code === 'Space') {
      startBout(['versus', 'arcade', 'training'][state.menuIndex]);
      sfx.select();
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      state.menuIndex = (state.menuIndex + 2) % 3;
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      state.menuIndex = (state.menuIndex + 1) % 3;
    }
    return;
  }
  if (state.mode === 'win') {
    if (code === 'KeyR') { startBout(state.mode2); }
    else if (code === 'KeyN') { startBout(state.mode2 === 'versus' ? 'arcade' : 'versus'); }
    else if (code === 'Escape') { endMatchToTitle(); }
    return;
  }
  if (state.mode === 'fight') {
    if (code === 'Escape') { endMatchToTitle(); }
  }
});

// Klik mouse di title: pilih menu berdasarkan posisi klik.
canvas.addEventListener('click', (e) => {
  ensureAudio();
  if (state.mode !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const y = ((e.clientY - rect.top) / rect.height) * ARENA.height;
  if (y >= 230 && y < 380) {
    const idx = Math.min(2, Math.floor((y - 230) / 50));
    state.menuIndex = idx;
    startBout(['versus', 'arcade', 'training'][idx]);
    sfx.select();
  }
});

// ---- loop utama ----
let lastFrame = performance.now();
let acc = 0;
const STEP_MS = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  state.time += dt;
  state.muted = isMuted();

  if (state.frozen) {
    drawScene(ctx, state);
    return;
  }

  acc += dt;
  let guard = 0;
  while (acc >= STEP_MS && guard < 5) {
    acc -= STEP_MS;
    guard += 1;
    stepGame();
  }
  drawScene(ctx, state);
}

function stepGame() {
  if (state.mode !== 'fight') return;
  const { match, f1, f2 } = state;

  // Intent P1: manusia, kecuali demo (AI) atau training dummy.
  let intent1;
  if (state.ai1) intent1 = aiIntent(state.ai1, f1, f2, match.frame);
  else intent1 = readPlayerIntent(input, P1_KEYS, f1.facing);
  let intent2;
  if (state.ai2) intent2 = aiIntent(state.ai2, f2, f1, match.frame);
  else intent2 = readPlayerIntent(input, P2_KEYS, f2.facing);

  const prevPhase = match.phase;
  stepMatch(match, f1, f2, intent1, intent2);
  clearPressed(input);

  // Efek suara dari perubahan state.
  if (match.phase === 'fight' && prevPhase === 'intro') sfx.round();
  if (match.ko && match.phase === 'roundEnd' && prevPhase === 'fight') sfx.ko();

  // Ronde berakhir: catat KO.
  if (match.phase === 'roundEnd' && prevPhase === 'fight' && match.ko) {
    state.records.kos += 1;
    saveRecords(state.records);
  }

  // Match berakhir: hitung skor + update records.
  if (match.phase === 'matchEnd' && prevPhase !== 'matchEnd') {
    const winner = match.winner;
    const loser = winner === f1 ? f2 : f1;
    state.winScore = matchScore(winner, loser, match);
    state.records.matches += 1;
    if (winner === f1) {
      state.records.wins += 1;
      state.records.streak += 1;
      state.records.bestStreak = Math.max(state.records.bestStreak, state.records.streak);
    } else {
      state.records.losses += 1;
      state.records.streak = 0;
    }
    state.records.bestCombo = Math.max(state.records.bestCombo, winner.stats.maxCombo);
    state.records.bestDamage = Math.max(state.records.bestDamage, winner.stats.damageDealt);
    saveRecords(state.records);
    state.mode = 'win';
    setComment(`“And the Night Bazaar has its champion — ${winner.def.name}, ${winner.def.epithet}!”`,
      `ZAHRA: Grade ${state.winScore.grade} — max combo x${state.winScore.maxCombo}, ${state.winScore.counters} counters, ${state.winScore.supers} super.`);
    sfx.ko();
  }

  updateAnnouncer();
}

// ---- boot ----
if (shotParam) {
  // Screenshot: sembunyikan catatan bawah supaya canvas 1280x800 pas
  // di viewport 1280x800 (tanpa geser halaman).
  const note = document.getElementById('note');
  if (note) note.style.display = 'none';
  applyShot(state, shotParam);
  drawScene(ctx, state);
  window.__shotReady = true;
} else {
  // Demo attract di title: AI memainkan kedua fighter di latar (opsional).
  requestAnimationFrame(frame);
}
