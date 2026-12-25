# DeskFall

A falling-block game played on your real desktop — your actual app windows are the platforms you slide and resize to catch blocks, and DeskFall puts every window back exactly where it was when you finish.

## Why DeskFall?

| | DeskFall | Tetris-style Electron apps | Tray toys / desktop pets | Classic falling-block clones |
| --- | --- | --- | --- | --- |
| Playfield | Your real desktop | One portrait window | A single small widget | Fixed 10×20 grid |
| Focus | Never steals focus (click-through overlay) | Steals focus | Competes with your work | Owns the screen |
| Strategy | Resize/move real windows | Fixed board | None | Fixed board |
| Restores layout | Yes, animated | N/A | N/A | N/A |

## Features

- Real windows as platforms — blocks fall in desktop-pixel space and land on window top edges
- Catch, absorb and score — per-window combo multiplier that resets on a miss
- Per-window line clears — stacks clear when they span a window's full width
- Window capacity and overflow — overstuff a window and it bursts
- Layout snapshot & animated restore — your desk looks untouched afterwards
- Never steals focus — click-through overlay, command-queue input, no `focus()` calls
- Deterministic seeded RNG with a 7-bag randomizer — every run is replayable
- Headless ANSI renderer + scripted replay mode for CI and tuning
- Difficulty curve with a hold-to-slam sustained-input mechanic
- Local persistence — JSON high scores and recorded replays, no services

## Install and run

```bash
npm install
npm test          # vitest suite
npx tsc --noEmit  # strict typecheck
npm run play      # headless ANSI demo
```

Headless CLI:

```bash
npm run play -- --seed 7 --ticks 600
npm run play -- --seed 7 --ticks 600 --script replay.txt
```

Flags: `--seed` (default 1), `--ticks` (default 600), `--script` (path), `--width`/`--height` (ANSI canvas, default 80×28). Script format: `<tick> <cmd> windowId=<id> key=value ...` with commands `move`, `resize`, `rotate`, `pause`, `resume`, `slam`, `spawn`.

Electron adapter:

```bash
npm run smoke:electron   # headless smoke test (xvfb + electron)
```

The overlay is a transparent, click-through, always-on-top `BrowserWindow` that renders falling blocks and syncs geometry from real `BrowserWindow`s. Global hotkeys (`src/adapters/electron/hotkeys.ts`) push commands onto the engine queue — see the control map below.

## Electron control map

| Hotkey (Ctrl/Cmd+Alt+…) | Command | Effect |
| --- | --- | --- |
| `←` `→` `↑` `↓` | `move` | Slide the selected window (20 px per press) |
| `[` `]` | `resize` | Shrink / grow the selected window's width |
| `R` | `rotate` | Rotate the active block 90° |
| `Space` (hold) | `slam` | Hold-to-slam: requires 20 consecutive slam commands |
| `P` | `pause` / `resume` | Toggle pause |
| `Tab` | — | Cycle the selected window |

## Scoring

| Event | Points |
| --- | --- |
| Catch a block in a window | `10 × combo` (combo grows per consecutive catch, resets on a miss) |
| Row clear in a window | `50 × blocks cleared` |
| Window overflow | Window bursts; blocks scatter to the floor; combo resets |
| Miss (block lands on the floor) | All combos reset; game over |

Difficulty: every 300 ticks the level rises — gravity × `1 + 0.15·level`, spawn interval × `0.9^level` (floored at 8 ms).

## Tests

```bash
npm test          # full vitest suite
npm run typecheck # strict tsc
```

## Turn it into a plugin

The core is a standalone package (`deskfall-core`) with zero DOM/Electron imports. It exports `createGame(config)`, `step(state, dt)`, `applyCommand(state, cmd)`, `snapshotLayout`, `restoreLayout`, `interpolateLayout`, `reconcileLayout`, `recordReplay`/`saveReplay`/`loadReplay`, `addHighScore`, and the renderer-agnostic types. A plugin wrapper supplies three things:

1. **A `WindowHost` implementation** — the playfield abstraction:

```ts
export interface WindowHost {
  getWindows(): Rect[];
  setBounds(id: string, rect: Rect): void;
  getDesktopSize(): { width: number; height: number };
}
```

   Reference implementations: `ElectronWindowHost` (real BrowserWindows), `FakeWindowHost` (in-memory, for tests), and the headless CLI.

2. **An input source** that emits `WindowCommand`s into the command queue via `applyCommand`.

3. **A renderer** subscribing to engine state (ANSI terminal, Electron canvas, browser DOM, …).

Manifest wiring (suggested): commands `deskfall.start`, `deskfall.pause`, `deskfall.stop`, `deskfall.restoreLayout`; config keys `blockSize`, `gravity`, `spawnIntervalMs`, `maxCapacity`, `seed`; events `block.caught`, `row.cleared`, `game.over`.

## Project layout

```
src/core/        engine (types, physics, scoring, lineclear, layout, input, difficulty, persistence, randomizer)
src/adapters/    headless (ANSI renderer), fake (test host), electron (overlay + host + hotkeys + smoke)
src/cli/         play.ts — headless CLI
test/            vitest suite
```

## License

ISC
