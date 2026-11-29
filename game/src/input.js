// GRAND BAZAAR BRAWL — input.js
// Keyboard untuk dua pemain di satu keyboard + antrian intent per frame.
// P1: A/D gerak, W lompat, S block (tahan), F/G/H serangan.
// P2: ←/→ gerak, ↑ lompat, ↓ block (tahan), , . / serangan.
// Intent dikonsumsi sekali per frame oleh combat.js — tidak ada input
// yang tertelan saat hitstop karena intent disimpan sampai frame aktif.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', medium: 'KeyG', heavy: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', medium: 'Period', heavy: 'Slash',
};

// Tombol yang tidak boleh menggulir halaman.
const SWALLOW = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
  'Comma', 'Period', 'Slash', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
]);

export function createInput() {
  return {
    held: new Set(),       // tombol yang sedang ditahan (by e.code)
    pressed: [],           // tombol yang baru ditekan sejak frame lalu (edge)
    anyKeyAt: 0,           // frame terakhir ada tombol ditekan
  };
}

export function attachKeyboard(input, onMenuKey) {
  window.addEventListener('keydown', (e) => {
    if (SWALLOW.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.held.add(e.code);
    input.pressed.push(e.code);
    input.anyKeyAt = performance.now();
    if (onMenuKey) onMenuKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    input.held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
}

// Baca intent gerak + serangan untuk satu pemain dari tombol yang ditahan.
// Mengembalikan { move: -1|0|1, jump, block, attackKey } — attackKey
// adalah 'F'/'G'/'H' (P1) atau ','/'.'/'/' (P2), atau null.
export function readPlayerIntent(input, keys, facing) {
  const held = input.held;
  let move = 0;
  if (held.has(keys.left)) move -= 1;
  if (held.has(keys.right)) move += 1;
  // Gerak relatif terhadap arah hadap: "maju" selalu menuju lawan.
  const forward = move * facing;
  let attackKey = null;
  for (const code of input.pressed) {
    if (code === keys.light) attackKey = keys.light === 'KeyF' ? 'F' : ',';
    else if (code === keys.medium) attackKey = keys.medium === 'KeyG' ? 'G' : '.';
    else if (code === keys.heavy) attackKey = keys.heavy === 'KeyH' ? 'H' : '/';
  }
  return {
    move,
    forward,
    jump: held.has(keys.jump),
    block: held.has(keys.block),
    attackKey,
    jumpPressed: input.pressed.includes(keys.jump),
  };
}

// Hapus edge-trigger setelah satu frame dikonsumsi.
export function clearPressed(input) {
  input.pressed.length = 0;
}

// Apakah ada tombol menu yang ditekan (Enter / angka / R / M / Escape).
export function menuKeyPressed(input, code) {
  return input.pressed.includes(code);
}
