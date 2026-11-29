# Grand Bazaar Brawl — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gp897318-beep/grand-bazaar-brawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gp897318-beep/grand-bazaar-brawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) entry: a complete two-player fighting game that runs offline in a desktop browser from static files. BAZ "The Spice Merchant" (heavy brawler, giant brass scale) duels LUMA "The Lantern Acrobat" (fast aerial, lantern flame & ribbon) at the Night Bazaar Cup in Port Zafira, called live by Zahra the Town Crier.

## The game

`game/` is plain static files (no build step): `index.html` plus `src/` split by job — `config.js`, `fighters.js` (fighters + 12 named moves), `input.js`, `combat.js` (hits, blocks, hitstop, combos, supers, rounds, KO), `ai.js` (autopilot + READ panels), `render.js` (stage, fighters, HUD, screens), `shots.js` (deterministic screenshot staging), `audio.js` (synthesised WebAudio SFX, no assets), `main.js`. It works with no network request.

- **Two fighters, one keyboard:** P1 A/D move, W jump, S block, F/G/H attacks; P2 arrows, comma/period/slash attacks. 6 named moves each with distinct reach, startup and recovery, plus a super at full meter (GOLDEN MONSOON / FESTIVAL OF LIGHTS).
- **A real match:** 3 rounds, first to 2, 60-second timer, health bars, round pips, super meters, combo counter, counter hits, hitstop, hit sparks and damage numbers — a round ends with a K.O. and a winner.
- **Modes:** VERSUS (2 players), ARCADE (vs AI), TRAINING (endless timer, dummy AI), with records kept between matches.
- **Readable from the screenshots:** move lists with reach/startup/recovery, READ panels that say what each fighter is doing next and when to punish, a live announcer, and a win screen with a full tally and grade.

## Screenshots

`screenshots/` holds 4 real renders of the game's own code (title, mid-combo fight, K.O., win screen), staged deterministically with `?shot=` and captured in headless Chromium.
