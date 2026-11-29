// GRAND BAZAAR BRAWL — combat.js
// Mesin pertarungan murni (tanpa DOM/canvas): state fighter, serangan,
// block, hitstop, combo, super meter, proyektil, ronde & timer.
// Bisa diimpor di Node untuk playtest headless — render.js hanya membaca
// state yang dihasilkan di sini.

import { ARENA, MATCH } from './config.js';
import { findMove, superMove } from './fighters.js';

let sparkId = 0;

export function createFighter(def, side, x) {
  return {
    def,
    side,                    // 1 = kiri (P1), 2 = kanan (P2)
    x,
    y: ARENA.floorY,         // posisi kaki
    vx: 0,
    vy: 0,
    facing: side === 1 ? 1 : -1,
    hp: MATCH.maxHp,
    meter: 0,
    state: 'idle',           // idle|walk|jump|attack|block|hitstun|blockstun|ko|win
    stateFrame: 0,
    attack: null,            // { move, frame, hitApplied }
    onGround: true,
    blocking: false,
    combo: 0,
    comboTimer: 0,
    roundsWon: 0,
    stats: { damageDealt: 0, counters: 0, maxCombo: 0, blocks: 0, supers: 0, hitsLanded: 0 },
  };
}

export function createMatch() {
  return {
    phase: 'intro',          // intro|fight|roundEnd|matchEnd
    phaseFrame: 0,
    round: 1,
    timerFrames: MATCH.roundSeconds * MATCH.frameRate,
    hitstop: 0,
    winner: null,            // fighter yang menang match
    roundWinner: null,
    ko: false,
    timeUp: false,
    sparks: [],              // { id, x, y, vx, vy, life, maxLife, color, size }
    damageNumbers: [],       // { x, y, text, life, color }
    projectiles: [],         // { x, y, vx, owner, damage, knockback, kind, life }
    banner: null,            // { text, sub, untilFrame, color }
    frame: 0,
  };
}

export function startRound(match, f1, f2) {
  f1.x = 430; f2.x = 850;
  f1.y = f2.y = ARENA.floorY;
  f1.vx = f2.vx = 0; f1.vy = f2.vy = 0;
  f1.hp = f2.hp = MATCH.maxHp;
  f1.facing = 1; f2.facing = -1;
  for (const f of [f1, f2]) {
    f.state = 'idle'; f.stateFrame = 0; f.attack = null;
    f.onGround = true; f.blocking = false; f.combo = 0; f.comboTimer = 0;
  }
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.timerFrames = MATCH.roundSeconds * MATCH.frameRate;
  match.hitstop = 0;
  match.ko = false;
  match.timeUp = false;
  match.roundWinner = null;
  match.projectiles.length = 0;
  match.sparks.length = 0;
  match.damageNumbers.length = 0;
  setBanner(match, `ROUND ${match.round}`, 'FIGHT!', 90, '#ffd34d');
}

export function setBanner(match, text, sub, frames, color) {
  match.banner = { text, sub: sub || '', untilFrame: match.frame + frames, color: color || '#ffd34d' };
}

function addSparks(match, x, y, color, count, big) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const speed = (big ? 7 : 4.5) * (0.5 + Math.random() * 0.8);
    match.sparks.push({
      id: sparkId++, x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 1,
      life: big ? 22 : 14, maxLife: big ? 22 : 14,
      color, size: big ? 7 : 4,
    });
  }
}

function addDamageNumber(match, x, y, text, color) {
  match.damageNumbers.push({ x, y, text, color, life: 45 });
}

function beginAttack(fighter, move, match) {
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.attack = { move, frame: 0, hitApplied: false };
  fighter.vx = 0;
}

function trySuper(fighter, match) {
  if (fighter.meter < MATCH.superMax) return false;
  const move = superMove(fighter.def);
  fighter.meter = 0;
  fighter.stats.supers += 1;
  beginAttack(fighter, move, match);
  setBanner(match, `${fighter.def.name} UNLEASHES ${move.name}!`, 'SUPER ART — full meter spent', 70, '#ff9d00');
  addSparks(match, fighter.x + fighter.facing * 60, fighter.y - 90, '#ff9d00', 16, true);
  return true;
}

// Satu pukulan mendarat: block / counter / damage / meter / combo / hitstop.
function applyHit(match, attacker, defender, move, isProjectile) {
  const blocked = defender.blocking && defender.onGround
    && defender.state !== 'attack' && defender.state !== 'hitstun'
    && defender.facing === -attacker.facing;
  const counter = defender.state === 'attack'
    && defender.attack && defender.attack.frame < defender.attack.move.startup;
  let damage = move.damage;
  if (counter) damage = Math.round(damage * MATCH.counterBonus);
  const hitX = defender.x - defender.facing * 20;
  const hitY = defender.y - defender.def.height * 0.62;

  if (blocked) {
    defender.hp = Math.max(1, defender.hp - MATCH.chipDamage);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.stats.blocks += 1;
    defender.vx = defender.facing * -2.5;
    addSparks(match, hitX, hitY, '#7db8ff', 8, false);
    addDamageNumber(match, hitX, hitY - 30, 'BLOCK', '#7db8ff');
    match.hitstop = Math.max(match.hitstop, 3);
    attacker.meter = Math.min(MATCH.superMax, attacker.meter + 2);
    return 'blocked';
  }

  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hitstun';
  defender.stateFrame = 0;
  defender.attack = null;
  defender.vx = defender.facing * -move.knockback * 0.9;
  if (!defender.onGround) defender.vy = Math.min(defender.vy, -3);
  attacker.stats.damageDealt += damage;
  attacker.stats.hitsLanded += 1;
  attacker.meter = Math.min(MATCH.superMax, attacker.meter + move.meterGain);
  defender.meter = Math.min(MATCH.superMax, defender.meter + Math.round(move.meterGain / 2));

  // Combo: lanjut kalau pukulan sebelumnya masih dalam jendela.
  attacker.combo = attacker.comboTimer > 0 ? attacker.combo + 1 : 1;
  attacker.comboTimer = MATCH.comboWindowFrames;
  if (attacker.combo > attacker.stats.maxCombo) attacker.stats.maxCombo = attacker.combo;

  const big = move.damage >= 9 || move.kind === 'super';
  addSparks(match, hitX, hitY, counter ? '#ff5d5d' : '#ffd34d', big ? 18 : 10, big);
  addDamageNumber(match, hitX, hitY - 34, `-${damage}`, counter ? '#ff5d5d' : '#ffffff');
  if (counter) {
    attacker.stats.counters += 1;
    setBanner(match, 'COUNTER HIT!', `${attacker.def.name} caught ${defender.def.name} mid-move — +${damage} dmg`, 55, '#ff5d5d');
  } else if (attacker.combo >= 3) {
    setBanner(match, `COMBO x${attacker.combo}!`, `${attacker.def.name} is cooking — +${damage} dmg`, 45, '#ffd34d');
  }
  match.hitstop = Math.max(match.hitstop, big ? MATCH.hitstopHeavy : MATCH.hitstopLight);
  if (move.kind === 'super') match.hitstop = Math.max(match.hitstop, MATCH.hitstopSuper);
  return counter ? 'counter' : 'hit';
}

// Kotak serangan aktif di depan penyerang (px, relatif arena).
function attackHitbox(attacker, move) {
  const front = attacker.facing === 1
    ? attacker.x + attacker.def.width / 2
    : attacker.x - attacker.def.width / 2 - move.reach;
  const top = attacker.y - move.height;
  return { x: front, y: top, w: move.reach, h: move.height };
}

function bodiesOverlap(a, b) {
  return Math.abs(a.x - b.x) < (a.def.width + b.def.width) / 2 + 6;
}

function hitboxHitsTarget(box, target) {
  const tx0 = target.x - target.def.width / 2;
  const tx1 = target.x + target.def.width / 2;
  const ty0 = target.y - target.def.height;
  const ty1 = target.y;
  return box.x < tx1 && box.x + box.w > tx0 && box.y < ty1 && box.y + box.h > ty0;
}

function updateFighter(match, me, other, intent) {
  me.stateFrame += 1;
  if (me.comboTimer > 0) me.comboTimer -= 1;
  if (me.comboTimer === 0) me.combo = 0;

  // Arah hadap selalu ke lawan saat di tanah & tidak menyerang.
  if (me.onGround && me.state !== 'attack' && me.state !== 'hitstun' && me.state !== 'ko') {
    me.facing = other.x >= me.x ? 1 : -1;
  }

  switch (me.state) {
    case 'ko':
    case 'win':
      me.vx *= 0.85;
      break;
    case 'hitstun': {
      const stunFrames = 16;
      if (me.stateFrame >= stunFrames) { me.state = 'idle'; me.stateFrame = 0; }
      break;
    }
    case 'blockstun': {
      if (me.stateFrame >= 12) { me.state = 'idle'; me.stateFrame = 0; }
      break;
    }
    case 'attack': {
      const atk = me.attack;
      atk.frame += 1;
      const { move } = atk;
      const total = move.startup + move.active + move.recovery;
      if (move.kind === 'dash' && atk.frame <= move.startup + move.active) {
        me.vx = me.facing * ARENA.dashSpeed;
      }
      if (move.kind === 'projectile' && atk.frame === move.startup && !atk.hitApplied) {
        atk.hitApplied = true;
        match.projectiles.push({
          x: me.x + me.facing * (me.def.width / 2 + 14),
          y: me.y - me.def.height * 0.55,
          vx: me.facing * 9, owner: me, damage: move.damage,
          knockback: move.knockback, kind: me.def.id, life: 90,
        });
      } else if (move.kind !== 'projectile'
        && atk.frame >= move.startup && atk.frame < move.startup + move.active
        && !atk.hitApplied) {
        const box = attackHitbox(me, move);
        if (hitboxHitsTarget(box, other) && other.state !== 'ko') {
          atk.hitApplied = true;
          applyHit(match, me, other, move, false);
        }
      }
      if (atk.frame >= total) {
        me.state = 'idle'; me.stateFrame = 0; me.attack = null; me.vx = 0;
      }
      break;
    }
    default: { // idle / walk / jump / block
      me.blocking = !!intent.block && me.onGround;
      if (me.blocking) {
        me.state = 'block';
        me.vx = 0;
      } else if (!me.onGround) {
        me.state = 'jump';
      } else if (intent.move !== 0) {
        me.state = 'walk';
        me.vx = intent.move * me.def.walkSpeed;
      } else {
        me.state = 'idle';
        me.vx = 0;
      }
      if (intent.jumpPressed && me.onGround) {
        me.vy = me.def.jumpVelocity;
        me.onGround = false;
        me.state = 'jump';
      }
      if (intent.attackKey) {
        const airborne = !me.onGround;
        const movingForward = intent.forward > 0;
        let move = findMove(me.def, intent.attackKey, airborne, movingForward);
        // Tombol berat (H / '/') dengan meter penuh = SUPER, bukan proyektil.
        const heavyKey = me.def.id === 'baz' ? 'H' : '/';
        if (intent.attackKey === heavyKey && me.meter >= MATCH.superMax && !airborne) {
          move = superMove(me.def);
        }
        if (move) {
          if (move.kind === 'super') {
            if (!trySuper(me, match)) {
              // Meter belum penuh: super gagal, jatuhkan ke pukulan berat biasa.
              const fallback = me.def.moves[1];
              beginAttack(me, fallback, match);
            }
          } else {
            beginAttack(me, move, match);
          }
        }
      }
      break;
    }
  }

  // Fisika: gravitasi, lantai, dinding, dorong badan.
  me.vy += ARENA.gravity;
  me.x += me.vx;
  me.y += me.vy;
  if (me.y >= ARENA.floorY) {
    me.y = ARENA.floorY; me.vy = 0; me.onGround = true;
    if (me.state === 'jump') { me.state = 'idle'; me.stateFrame = 0; }
  } else if (me.y < ARENA.floorY - 4) {
    me.onGround = false;
  }
  if (me.x < ARENA.leftWall) me.x = ARENA.leftWall;
  if (me.x > ARENA.rightWall) me.x = ARENA.rightWall;
  if (bodiesOverlap(me, other) && other.state !== 'ko') {
    const push = ((me.def.width + other.def.width) / 2 + 6 - Math.abs(me.x - other.x)) / 2;
    const dir = me.x < other.x ? -1 : 1;
    me.x += dir * push;
    other.x -= dir * push;
    if (me.x < ARENA.leftWall) me.x = ARENA.leftWall;
    if (me.x > ARENA.rightWall) me.x = ARENA.rightWall;
    if (other.x < ARENA.leftWall) other.x = ARENA.leftWall;
    if (other.x > ARENA.rightWall) other.x = ARENA.rightWall;
  }
}

function updateProjectiles(match, f1, f2) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    const target = p.owner === f1 ? f2 : f1;
    if (target.state !== 'ko'
      && Math.abs(p.x - target.x) < target.def.width / 2 + 10
      && p.y > target.y - target.def.height && p.y < target.y) {
      p.life = 0;
      const move = { damage: p.damage, knockback: p.knockback, meterGain: 6, kind: 'projectile' };
      applyHit(match, p.owner, target, move, true);
    }
    if (p.x < 40 || p.x > 1240) p.life = 0;
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0);
}

function updateParticles(match) {
  for (const s of match.sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life -= 1;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
  for (const d of match.damageNumbers) {
    d.y -= 1.2; d.life -= 1;
  }
  match.damageNumbers = match.damageNumbers.filter((d) => d.life > 0);
}

function checkRoundEnd(match, f1, f2) {
  if (match.phase !== 'fight') return;
  let roundWinner = null;
  if (f1.hp <= 0 && f2.hp <= 0) {
    roundWinner = f1.hp === f2.hp ? null : (f1.hp > f2.hp ? f1 : f2);
    if (!roundWinner) roundWinner = f1; // seri mutlak: P1 menang tipis (draw jarang)
  } else if (f1.hp <= 0) roundWinner = f2;
  else if (f2.hp <= 0) roundWinner = f1;
  else if (match.timerFrames <= 0) {
    match.timeUp = true;
    roundWinner = f1.hp === f2.hp ? f1 : (f1.hp > f2.hp ? f1 : f2);
  }
  if (!roundWinner) return;

  match.ko = !match.timeUp;
  match.roundWinner = roundWinner;
  roundWinner.roundsWon += 1;
  const loser = roundWinner === f1 ? f2 : f1;
  loser.state = 'ko'; loser.stateFrame = 0; loser.attack = null;
  roundWinner.state = 'win'; roundWinner.stateFrame = 0; roundWinner.attack = null;
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  setBanner(match, match.timeUp ? 'TIME UP!' : 'K.O.!',
    `${roundWinner.def.name} takes Round ${match.round}`, 110, '#ff4d4d');
  addSparks(match, loser.x, loser.y - 90, '#ffd34d', 26, true);
}

// Satu langkah logika (60 fps). intent1/intent2 = hasil readPlayerIntent / AI.
export function stepMatch(match, f1, f2, intent1, intent2) {
  match.frame += 1;
  if (match.banner && match.frame > match.banner.untilFrame) match.banner = null;

  if (match.phase === 'intro') {
    match.phaseFrame += 1;
    if (match.phaseFrame >= 100) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      setBanner(match, 'FIGHT!', '', 40, '#ffd34d');
    }
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseFrame += 1;
    updateParticles(match);
    if (match.phaseFrame >= MATCH.roundEndPauseFrames) {
      if (f1.roundsWon >= MATCH.roundsToWin || f2.roundsWon >= MATCH.roundsToWin) {
        match.phase = 'matchEnd';
        match.winner = f1.roundsWon >= MATCH.roundsToWin ? f1 : f2;
      } else {
        match.round += 1;
        startRound(match, f1, f2);
      }
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    updateParticles(match);
    return;
  }

  // phase === 'fight'
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    updateParticles(match);
    return; // hitstop membekukan kedua fighter — feel & polish
  }
  match.timerFrames -= 1;
  updateFighter(match, f1, f2, intent1);
  updateFighter(match, f2, f1, intent2);
  updateProjectiles(match, f1, f2);
  updateParticles(match);
  checkRoundEnd(match, f1, f2);
}

export function timerSeconds(match) {
  return Math.max(0, Math.ceil(match.timerFrames / MATCH.frameRate));
}

// Skor akhir pemenang untuk layar kemenangan.
export function matchScore(winner, loser, match) {
  const s = winner.stats;
  const grade = s.maxCombo >= 8 && s.counters >= 3 ? 'S'
    : s.maxCombo >= 5 ? 'A'
    : s.maxCombo >= 3 ? 'B' : 'C';
  return {
    damageDealt: s.damageDealt,
    counters: s.counters,
    maxCombo: s.maxCombo,
    blocks: s.blocks,
    supers: s.supers,
    hitsLanded: s.hitsLanded,
    rounds: `${winner.roundsWon} – ${loser.roundsWon}`,
    timeLeft: timerSeconds(match),
    grade,
  };
}
