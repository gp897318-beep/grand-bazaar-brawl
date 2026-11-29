// GRAND BAZAAR BRAWL — ai.js
// Autopilot: AI yang memainkan satu fighter (mode ARCADE, demo title,
// dan staging screenshot). AI-nya bisa "dibaca" — ia punya state niat
// yang terlihat di panel READ: mendekat, winding up, mundur, block.
// Deterministik per seed (mulberry32) supaya staging screenshot stabil.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAi(seed, aggression) {
  return {
    rng: mulberry32(seed),
    aggression: aggression ?? 0.6, // 0 = pasif, 1 = agresif
    intent: 'approach',            // approach|attack|retreat|block|jump|wait
    intentFrame: 0,
    thinkEvery: 24,                // ganti niat tiap ~0.4 detik
    lastAttackAt: -999,
    attackCooldown: 45,
  };
}

// Niat AI dalam bahasa biasa — dipakai panel READ di render.js.
export function aiReadText(ai, me, other) {
  const dist = Math.abs(me.x - other.x);
  if (me.state === 'attack' && me.attack) {
    const move = me.attack.move;
    const left = Math.max(0, move.startup - me.attack.frame);
    return {
      label: 'WINDING UP',
      detail: `${move.name} in ${(left / 60).toFixed(1)}s — BLOCK!`,
      danger: true,
    };
  }
  if (me.state === 'block' || me.blocking) {
    return { label: 'HOLDING BLOCK', detail: 'throw a projectile or wait it out', danger: false };
  }
  if (!me.onGround) {
    return { label: 'AIRBORNE', detail: 'air attack coming — anti-air now', danger: true };
  }
  if (ai.intent === 'retreat' || dist > 320) {
    return { label: 'SPACING OUT', detail: 'keeping range — walk in slowly', danger: false };
  }
  if (ai.intent === 'block') {
    return { label: 'WAITING TO PUNISH', detail: 'baiting a whiff — don\'t throw slow', danger: true };
  }
  if (dist < 130) {
    return { label: 'IN YOUR FACE', detail: 'close range — jab beats slow moves', danger: true };
  }
  return { label: 'FEELING YOU OUT', detail: 'watching range — test with a jab', danger: false };
}

// Hasilkan intent (format sama dengan readPlayerIntent) untuk frame ini.
export function aiIntent(ai, me, other, frame) {
  const dist = Math.abs(me.x - other.x);
  const dirToOther = other.x >= me.x ? 1 : -1;
  ai.intentFrame += 1;

  // Pilih niat baru tiap thinkEvery frame, atau saat niat lama kadaluarsa.
  if (ai.intentFrame >= ai.thinkEvery || me.state === 'hitstun') {
    ai.intentFrame = 0;
    const r = ai.rng();
    const close = dist < 140;
    const mid = dist < 300;
    if (me.hp < 25 && r < 0.3) ai.intent = 'retreat';
    else if (other.state === 'attack' && other.attack && other.attack.frame < other.attack.move.startup && r < 0.45) ai.intent = 'block';
    else if (close && r < 0.55 + ai.aggression * 0.3) ai.intent = 'attack';
    else if (mid && r < 0.4) ai.intent = 'attack';
    else if (dist > 340 && r < 0.35) ai.intent = 'attack'; // lempar proyektil
    else if (r < 0.12) ai.intent = 'jump';
    else if (r < 0.22) ai.intent = 'retreat';
    else ai.intent = 'approach';
    if (ai.intent === 'attack') ai.thinkEvery = 18 + Math.floor(ai.rng() * 20);
    else ai.thinkEvery = 24 + Math.floor(ai.rng() * 30);
  }

  const intent = { move: 0, forward: 0, jump: false, block: false, attackKey: null, jumpPressed: false };

  // Saat diserang / hitstun: jangan bergerak.
  if (me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'attack' || me.state === 'ko') {
    return intent;
  }

  switch (ai.intent) {
    case 'approach':
      intent.move = dirToOther;
      intent.forward = 1;
      break;
    case 'retreat':
      intent.move = -dirToOther;
      intent.forward = -1;
      break;
    case 'block':
      intent.block = true;
      break;
    case 'jump':
      intent.move = dirToOther;
      intent.forward = 1;
      intent.jump = true;
      intent.jumpPressed = me.onGround;
      break;
    case 'attack': {
      const canAttack = frame - ai.lastAttackAt > ai.attackCooldown;
      if (!canAttack) { intent.move = dirToOther; intent.forward = 1; break; }
      // Super kalau meter penuh & jarak dekat.
      if (me.meter >= 100 && dist < 230) {
        intent.attackKey = me.def.id === 'baz' ? 'H' : '/';
        ai.lastAttackAt = frame;
        break;
      }
      if (dist > 340) {
        intent.attackKey = me.def.id === 'baz' ? 'H' : '/'; // proyektil jarak jauh
      } else if (dist > 170) {
        intent.attackKey = me.def.id === 'baz' ? 'G' : '.'; // jangkauan menengah
      } else {
        intent.attackKey = me.def.id === 'baz' ? (ai.rng() < 0.5 ? 'F' : 'G') : (ai.rng() < 0.5 ? ',' : '.');
      }
      ai.lastAttackAt = frame;
      break;
    }
    default:
      break;
  }
  return intent;
}
