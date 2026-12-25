# DeskFall

> A falling-block game played on your real desktop: your actual app windows are the platforms you slide and resize to catch blocks, and DeskFall puts every window back exactly where it was when you finish.

Task: DeskFall: desktop game where your real open windows are the playfield — blocks fall and you catch them by resizing and moving actual app windows, then it restores your layout afterwards; better than tray toys by using the real desktop as the board and never stealing focus #game #desktop _(idea from Jarvis)_

## Why it is better than what exists
- aayushmohan2099/Tetris-Game — a polished Electron Tetris, but it lives in its own portrait window, steals focus, and knows nothing about the windows around it; DeskFall keeps the same modern mechanics (7-bag, ghost preview, combo scoring, leaderboards) and makes the whole desktop the board
- tray toys and desktop pets — a single small always-on-top widget that competes with your work; DeskFall is a transparent click-through overlay that never takes focus and never blocks a click
- classic falling-block clones — fixed 10x20 grid; here the grid is mapped to real pixel geometry, so resizing a window literally changes your catch area and your strategy
- window-manager demos that only move windows — DeskFall adds a real game loop, scoring, difficulty curve, layout snapshot/restore and replay recording on top

## Features
- Pure TypeScript engine with zero DOM/Electron imports — the desktop is an abstract `WindowHost` interface, so the same engine runs headless, in a browser, or in Electron
- Real windows as platforms: blocks fall in desktop-pixel space and land on the top edge of whatever window you have positioned there
- Catch, absorb and score: a block caught by a window is banked into that window's own score with a combo multiplier that grows on consecutive catches and resets on a miss
- Per-window line clears: blocks that rest inside a window stack up and clear a row when they span that window's width — so widening a window is a real tactical choice
- Window capacity and overflow: overstuff a window and it bursts, scattering blocks onto the desktop floor — sustained careful play beats one giant catch-all window
- Layout snapshot and restore: geometry of every window is captured at start and animated back at game over, so your desk looks untouched
- Never steals focus: input arrives as a command queue (hotkeys, optional mouse), the engine never calls focus(), and the Electron overlay is click-through
- Deterministic seeded RNG with a 7-bag randomizer, so every run is replayable and every bug is reproducible
- Headless ANSI renderer plus a scripted-replay mode for CI and for tuning the difficulty curve without opening a window
- Difficulty curve with a sustained-input mechanic (hold to slam a column) that cannot be triggered by a single tap
- Local persistence: high scores and recorded replays in a JSON file, no services, no accounts
- Packaged as `deskfall-core` (engine) plus adapters (headless CLI, browser, Electron) so it drops into the workshop as a plugin

## Stack
TypeScript + Node 20, vitest for tests, no runtime deps; optional Electron 3x adapter and a plain-web adapter; ANSI terminal renderer for headless play; JSON files for scores and replays

## Becoming a plugin
The core is a standalone package `deskfall-core` exporting `createGame(config)`, `step(state, dt)`, `applyCommand(state, cmd)`, `snapshotLayout(windows)` and `restoreLayout(windows)` — no DOM, no Electron, no timers. A plugin wrapper only supplies three things: a `WindowHost` implementation (Electron BrowserWindow bounds, browser divs, or a fake for tests), an input source that emits `WindowCommand`s, and a renderer subscribing to engine state. The manifest exposes commands (`deskfall.start`, `.pause`, `.stop`, `.restoreLayout`), config keys (grid scale, gravity curve, spawn rate, capacity limits) and events (`block.caught`, `row.cleared`, `game.over`) so any host can drive it; `adapters/electron` is the reference plugin and `adapters/headless` proves the core is host-agnostic.

## Steps
- [x] 1. Scaffold the repo: `npm init -y`, tsconfig with strict mode, vitest, `src/core` + `src/adapters` + `src/cli` folders, and a trivial passing test — verify with `npm test`.
- [x] 2. Define core types (`WindowModel`, `Block`, `GameState`, `GameConfig`, `WindowCommand`, `WindowHost`) and an empty `createGame`/`step` pair — verify with `npx tsc --noEmit && npm test`.
- [x] 3. Implement the seeded RNG and 7-bag piece randomizer — verify with a test asserting all 7 pieces appear in every 7-draw window across 20 seeds (`npm test -- randomizer`).
- [x] 4. Implement gravity and collision in pixel space: blocks fall, stop on window top edges and on the desktop floor — verify with a test that a dropped block rests exactly on a window's top edge (`npm test -- physics`).
- [x] 5. Implement catch, absorb and combo scoring with per-window capacity — verify with a test asserting the combo multiplier magnitude grows across 5 consecutive catches and resets to 1 after a miss (`npm test -- scoring`).
- [x] 6. Implement per-window row clears and overflow scatter, plus game-over rules — verify with a test that a full-width stack clears and awards points (`npm test -- lineclear`).
- [x] 7. Implement layout snapshot and restore with interpolation targets — verify with a round-trip test that snapshot then restore returns identical geometry for 8 windows (`npm test -- layout`).
- [x] 8. Implement the decoupled input layer: `applyCommand` for move/resize/rotate/pause/slam on a command queue — verify with a test that a resize command changes catch width and changes the score outcome (`npm test -- commands`).
- [x] 9. Implement the difficulty curve and the hold-to-slam sustained-input mechanic — verify with a multi-seed test that a single tap never triggers a slam (`npm test -- difficulty`).
- [x] 10. Build the headless ANSI renderer and `npm run play` with `--seed`, `--ticks` and `--script` flags — verify with a scripted replay producing byte-identical output twice (`npm run play -- --seed 7 --ticks 600`).
- [x] 11. Add the fake `WindowHost` test adapter and wire engine + renderer + host together in a full 5-minute simulated run — verify with an integration test asserting no exceptions and a non-zero score (`npm test -- integration`).
- [x] 12. Build the Electron adapter: transparent click-through overlay for falling blocks plus geometry sync from real BrowserWindows — verify with a headless Electron smoke script (`npm run smoke:electron`).
- [x] 13. Add the no-focus invariant: engine never requests focus, overlay uses ignore-mouse-events, and the game auto-pauses when the desktop layout changes underneath it — verify with an invariant test (`npm test -- focus`).
- [x] 14. Add local persistence: JSON high scores and recorded replays with save/load round-trip — verify with a test that a recorded replay reproduces the original score (`npm test -- persistence`).
- [x] 15. Write the README: how to run headless and Electron, the control map, the scoring table, and a 'turn it into a plugin' section showing the `WindowHost` interface and manifest wiring — verify with `npm test && npx tsc --noEmit` and a check that no scratch files remain.
- [x] 16. Validate numeric CLI flags and script commands: reject non-numeric seed/ticks/dx/dy/width/height with a clean message and non-zero exit instead of NaN propagation and raw stack traces
- [x] 17. Validate numeric CLI flags (--seed, --ticks, --width, --height) and reject non-numeric values with a clean error and non-zero exit
- [x] 18. Document the Electron control map (global hotkeys, how move/resize/slam reach the engine through a click-through overlay that never takes focus) — the README currently only covers headless/scripted input
- [ ] 19. Wrap script parsing/loading in try/catch and report unknown commands, missing files, and invalid numeric args with friendly messages instead of stack traces
