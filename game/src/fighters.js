// GRAND BAZAAR BRAWL — fighters.js
// Definisi kedua fighter + semua move bernama mereka.
// Reach dalam piksel di arena; startup/recovery dalam frame (60 fps).
// BAZ berat & lambat, LUMA lincah & jangkauan pita panjang — match-up
// yang bisa dipelajari: BAZ menang di damage per pukulan, LUMA menang
// di kecepatan & jangkauan.

export const FIGHTERS = {
  baz: {
    id: 'baz',
    name: 'BAZ',
    epithet: 'The Spice Merchant',
    style: 'Heavy brawler · giant scale & spice sacks',
    height: 168,        // tinggi sprite (px) — BAZ paling besar & lebar
    width: 64,
    walkSpeed: 2.9,
    jumpVelocity: -14.5,
    color: 'baz',
    bio: 'Sells saffron by day, settles debts with a brass scale by night.',
    moves: [
      {
        id: 'spice-jab', name: 'SPICE JAB', input: 'F',
        kind: 'strike', reach: 78, height: 110, startup: 6, active: 3, recovery: 10,
        damage: 4, knockback: 3, meterGain: 6, note: 'fast · safe on block',
      },
      {
        id: 'scale-swing', name: 'SCALE SWING', input: 'G',
        kind: 'strike', reach: 128, height: 120, startup: 12, active: 4, recovery: 18,
        damage: 9, knockback: 7, meterGain: 10, note: 'reach 1.9m · punishable',
      },
      {
        id: 'pepper-bomb', name: 'PEPPER BOMB', input: 'H',
        kind: 'projectile', reach: 560, height: 60, startup: 16, active: 2, recovery: 24,
        damage: 7, knockback: 5, meterGain: 8, note: 'spice pouch · full screen',
      },
      {
        id: 'spice-stomp', name: 'SPICE STOMP', input: 'W + F (air)',
        kind: 'air', reach: 84, height: 130, startup: 8, active: 5, recovery: 14,
        damage: 8, knockback: 6, meterGain: 9, note: 'overhead · beats block low',
      },
      {
        id: 'caravan-charge', name: 'CARAVAN CHARGE', input: '→ + G',
        kind: 'dash', reach: 150, height: 120, startup: 18, active: 6, recovery: 26,
        damage: 12, knockback: 11, meterGain: 12, note: 'reach 2.6m · very punishable',
      },
      {
        id: 'golden-monsoon', name: 'GOLDEN MONSOON', input: 'H (SUPER READY)',
        kind: 'super', reach: 210, height: 150, startup: 10, active: 10, recovery: 30,
        damage: 25, knockback: 16, meterGain: 0, note: 'SUPER · saffron storm · 25 dmg',
      },
    ],
  },
  luma: {
    id: 'luma',
    name: 'LUMA',
    epithet: 'The Lantern Acrobat',
    style: 'Fast aerial · lantern flame & ribbon',
    height: 148,        // lebih langsing & sedikit lebih pendek dari BAZ
    width: 46,
    walkSpeed: 4.1,
    jumpVelocity: -17,
    color: 'luma',
    bio: 'Dances between lanterns; her ribbon has ended more arguments than any sword.',
    moves: [
      {
        id: 'lantern-flick', name: 'LANTERN FLICK', input: ',',
        kind: 'strike', reach: 82, height: 100, startup: 5, active: 3, recovery: 8,
        damage: 3, knockback: 2, meterGain: 5, note: 'fastest move · 5f startup',
      },
      {
        id: 'ribbon-whip', name: 'RIBBON WHIP', input: '.',
        kind: 'strike', reach: 158, height: 90, startup: 10, active: 4, recovery: 14,
        damage: 7, knockback: 5, meterGain: 9, note: 'reach 2.4m · longest normal',
      },
      {
        id: 'ember-toss', name: 'EMBER TOSS', input: '/',
        kind: 'projectile', reach: 560, height: 60, startup: 14, active: 2, recovery: 20,
        damage: 6, knockback: 4, meterGain: 8, note: 'lantern flame · full screen',
      },
      {
        id: 'acrobat-kick', name: 'ACROBAT KICK', input: '↑ + , (air)',
        kind: 'air', reach: 90, height: 140, startup: 7, active: 5, recovery: 12,
        damage: 7, knockback: 6, meterGain: 8, note: 'dive kick · cross-up',
      },
      {
        id: 'lantern-spin', name: 'LANTERN SPIN', input: '→ + .',
        kind: 'spin', reach: 132, height: 130, startup: 14, active: 8, recovery: 20,
        damage: 10, knockback: 8, meterGain: 11, note: 'multi-hit spin · 10 dmg',
      },
      {
        id: 'festival-of-lights', name: 'FESTIVAL OF LIGHTS', input: '/ (SUPER READY)',
        kind: 'super', reach: 220, height: 160, startup: 12, active: 10, recovery: 28,
        damage: 22, knockback: 15, meterGain: 0, note: 'SUPER · lantern storm · 22 dmg',
      },
    ],
  },
};

export const MOVE_LIST = {
  baz: FIGHTERS.baz.moves,
  luma: FIGHTERS.luma.moves,
};

// Cari move berdasarkan tombol yang ditekan (dengan konteks udara / dash).
export function findMove(fighterDef, key, airborne, movingForward) {
  const moves = fighterDef.moves;
  if (fighterDef.id === 'baz') {
    if (airborne && key === 'F') return moves[3]; // SPICE STOMP
    if (movingForward && key === 'G') return moves[4]; // CARAVAN CHARGE
    if (key === 'F') return moves[0];
    if (key === 'G') return moves[1];
    if (key === 'H') return moves[2];
    return null;
  }
  if (airborne && key === ',') return moves[3]; // ACROBAT KICK
  if (movingForward && key === '.') return moves[4]; // LANTERN SPIN
  if (key === ',') return moves[0];
  if (key === '.') return moves[1];
  if (key === '/') return moves[2];
  return null;
}

// Super move tiap fighter (dipakai saat meter penuh).
export function superMove(fighterDef) {
  return fighterDef.moves.find((m) => m.kind === 'super');
}
