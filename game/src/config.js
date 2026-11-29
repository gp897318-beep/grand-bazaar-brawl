// GRAND BAZAAR BRAWL — config.js
// Satu-satunya tempat angka tuning global tinggal: ukuran arena, timer,
// meter, dan identitas turnamen. Semua modul lain mengimpor dari sini.

export const GAME = {
  title: 'GRAND BAZAAR BRAWL',
  subtitle: '2 fighters · 12 named moves · 3 rounds · 60-second timer · VS + ARCADE + TRAINING',
  tournament: 'NIGHT BAZAAR CUP',
  stageName: 'THE NIGHT BAZAAR',
  stageCity: 'Port Zafira',
  announcer: 'ZAHRA THE TOWN CRIER',
  version: 'v1.0 — variant D',
};

export const ARENA = {
  width: 1280,
  height: 800,
  floorY: 622,          // garis lantai tempat kaki fighter berdiri
  leftWall: 96,         // batas gerak kiri (tepi karpet)
  rightWall: 1184,      // batas gerak kanan
  gravity: 0.85,
  jumpVelocity: -15.5,
  walkSpeed: 3.4,
  dashSpeed: 7.2,
};

export const MATCH = {
  roundsToWin: 2,       // best of 3
  roundSeconds: 60,
  maxHp: 100,
  superMax: 100,
  superCost: 100,
  hitstopLight: 4,      // frame beku saat pukulan ringan kena
  hitstopHeavy: 8,      // frame beku saat pukulan berat kena
  hitstopSuper: 14,
  comboWindowFrames: 90, // combo lanjut kalau pukulan berikutnya < 1.5 detik
  chipDamage: 1,        // damage saat block (per pukulan)
  counterBonus: 1.5,    // pengali damage counter hit
  roundEndPauseFrames: 100, // jeda setelah K.O. sebelum ronde berikut
  frameRate: 60,
};

// Warna identitas tiap fighter — siluet & palet harus beda sekilas.
export const PALETTE = {
  baz: {
    primary: '#c0392b',  // merah rempah
    secondary: '#f1c40f', // emas kunyit
    trim: '#7b2d1e',
    skin: '#e8b98a',
    cloth: '#8e2f23',
  },
  luma: {
    primary: '#1abc9c',  // teal lampion
    secondary: '#f39c12', // oranye api
    trim: '#6c3483',     // ungu malam
    skin: '#f2d0a4',
    cloth: '#117864',
  },
  ui: {
    gold: '#ffd34d',
    cream: '#fff3d6',
    ink: '#1a1025',
    panel: 'rgba(20, 12, 34, 0.82)',
    panelBorder: '#ffd34d',
    danger: '#ff4d4d',
    good: '#7dff8a',
  },
};

// Garis jangkauan serangan yang digambar di lantai (label bahaya di scene).
export const RANGE_GUIDE = {
  show: true,
  color: 'rgba(255, 211, 77, 0.35)',
  dangerColor: 'rgba(255, 77, 77, 0.5)',
};
