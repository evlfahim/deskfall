# Changelog

## 0.1.0

Initial release.

- Pure TypeScript engine (`deskfall-core`) with zero DOM/Electron imports
- Real windows as platforms: blocks fall in desktop-pixel space and land on window top edges
- Catch/absorb scoring with per-window combo multiplier
- Per-window row clears and overflow scatter
- Layout snapshot and animated restore
- Never-steals-focus design: click-through overlay, command-queue input, no `focus()` calls
- Deterministic seeded RNG with 7-bag randomizer
- Headless ANSI renderer and scripted replay mode (`npm run play`)
- Difficulty curve with hold-to-slam sustained-input mechanic
- Local JSON persistence for high scores and recorded replays
- Electron adapter (transparent click-through overlay, geometry sync, global hotkeys)
- Fake `WindowHost` test adapter and full integration test
