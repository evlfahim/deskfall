# DeskFall

A falling-block game played on your real desktop: your actual app windows are the
platforms you slide and resize to catch blocks, and DeskFall puts every window
back exactly where it was when you finish.

The desktop is the board. Blocks fall in desktop-pixel space and land on the top
edge of whatever window you have positioned there. Catch, absorb and score —
then restore your layout.

## Quick start

```bash
npm install
npm test          # vitest suite
npx tsc --noEmit  # strict typecheck
npm run play      # headless ANSI demo (see below)
```

## Headless mode (CLI)

```bash
npm run play -- --seed 7 --ticks 600
npm run play -- --seed 7 --ticks 600 --script replay.txt
```

Flags:

| Flag | Default | Meaning |
| --- | --- | --- |
| `--seed` | `1` | Deterministic RNG seed (7-bag randomizer) |
| `--ticks` | `600` | Number of ticks to simulate |
| `--script` | — | Path to a scripted-replay file |
| `--width` / `--height` | `80` / `28` | ANSI canvas size |

Script format (one command per line, `#` comments allowed):

```
<tick> <cmd> windowId=<id> key=value ...
```

Example:

```
10 move windowId=w1 dx=40
20 resize windowId=w2 width=260
30 slam windowId=w1
40 pause
50 resume
```

Commands: `move` (`dx`,`dy`), `resize` (`width`,`height`), `rotate` (`angle`),
`pause`, `resume`, `slam`, `spawn`.

The same seed + script always produces byte-identical output, so replays are
reproducible and diffable in CI.

## Electron adapter

```bash
npm run smoke:electron   # headless smoke test (xvfb + electron)
```

The overlay is a transparent, click-through, always-on-top `BrowserWindow` that
renders the falling blocks and syncs geometry from real `BrowserWindow`s.
`src/adapters/electron/hotkeys.ts` wires global hotkeys to the engine's command
queue (see the Electron control map below). It
never calls `focus()` and uses `setIgnoreMouseEvents(true)`, so it never steals
focus or blocks a click. When the desktop layout changes underneath it, the game
auto-pauses (see `reconcileLayout` in `src/core/layout.ts`).

## Electron control map

The Electron overlay is a transparent, click-through, always-on-top `BrowserWindow`
(`setIgnoreMouseEvents(true, { forward: true })`, `showInactive()`, never calls
`focus()`), so it never steals focus and never blocks a click. Because the overlay
cannot receive keyboard focus, input arrives via Electron's `globalShortcut`
(`src/adapters/electron/hotkeys.ts`), which fires regardless of which window is
focused. Each accelerator pushes a `WindowCommand` onto the engine's command queue
via `applyCommand`; the engine drains the queue once per tick in `step()`.

| Hotkey (Ctrl/Cmd+Alt+…) | Command | Effect |
| --- | --- | --- |
| `←` `→` `↑` `↓` | `move` | Slide the selected window (20 px per press) |
| `[` `]` | `resize` | Shrink / grow the selected window's width (20 px per press) |
| `R` | `rotate` | Rotate the active block 90° |
| `Space` (hold) | `slam` | Hold-to-slam: requires `SLAM_HOLD_TICKS` (20) consecutive slam commands; key repeat emits them. A single tap never slams |
| `P` | `pause` / `resume` | Toggle pause |
| `Tab` | — | Cycle the selected window (move/resize/slam act on it) |

The selected window is tracked by the hotkey module (`selectedId()`); it defaults
to the first window and is cycled with `Tab`. The engine never calls `focus()`;
the overlay is click-through; the game auto-pauses when the desktop layout changes
underneath it (`reconcileLayout`).

## Controls (headless / scripted)

| Input | Effect |
| --- | --- |
| `move` | Slide a window (`dx`,`dy`) — changes where blocks land |
| `resize` | Change a window's catch width/height — widening is a tactical choice |
| `rotate` | Rotate the active block |
| `pause` / `resume` | Freeze / unfreeze the game |
| `slam` | Hold-to-slam: requires `SLAM_HOLD_TICKS` (20) consecutive slam commands; a single tap never triggers it |
| `spawn` | (Reserved; spawning is driven by the tick clock) |

## Scoring table

| Event | Points |
| --- | --- |
| Catch a block in a window | `10 × combo` (combo grows per consecutive catch, resets on a miss) |
| Row clear in a window (blocks span the window's full width) | `50 × blocks cleared` |
| Window overflow (blocks ≥ `maxCapacity`) | Window bursts; blocks scatter to the floor; combo resets |
| Miss (block lands on the desktop floor) | All combos reset; game over |

Difficulty curve: every 300 ticks the level rises — gravity × `1 + 0.15·level`,
spawn interval × `0.9^level` (floored at 8 ms).

## Layout snapshot / restore

`snapshotLayout(windows)` captures geometry; `restoreLayout(windows, snapshot)`
returns interpolation targets; `interpolateLayout(targets, windows, t)` eases
them back (smoothstep). `reconcileLayout(state, realWindows)` detects added /
removed / moved / resized windows, preserves per-window score/combo/blocks, and
auto-pauses the game when the layout changes underneath it.

## Persistence

`src/core/persistence.ts` provides:

- `recordReplay(state, commands)` / `saveReplay` / `loadReplay` — versioned JSON
  replays (seed, config, commands, ticks, score). Re-running a replay reproduces
  the original score.
- `loadHighScores` / `saveHighScores` / `addHighScore` — sorted top-N JSON
  high-score file.

No services, no accounts.

## Turn it into a plugin

The core is a standalone package (`deskfall-core`) with zero DOM/Electron imports.
It exports `createGame(config)`, `step(state, dt)`, `applyCommand(state, cmd)`,
`snapshotLayout`, `restoreLayout`, `interpolateLayout`, `reconcileLayout`,
`recordReplay`/`saveReplay`/`loadReplay`, `addHighScore`, and the renderer-agnostic
types. A plugin wrapper supplies three things:

1. **A `WindowHost` implementation** — the playfield abstraction:

```ts
export interface WindowHost {
  getWindows(): Rect[];
  setBounds(id: string, rect: Rect): void;
  getDesktopSize(): { width: number; height: number };
}
```

   Reference implementations: `ElectronWindowHost` (real BrowserWindows),
   `FakeWindowHost` (in-memory, for tests), and the headless CLI.

2. **An input source** that emits `WindowCommand`s (`move`, `resize`, `rotate`,
   `pause`, `resume`, `slam`, `spawn`) into the command queue via `applyCommand`.

3. **A renderer** subscribing to engine state (ANSI terminal, Electron canvas,
   browser DOM, …).

Manifest wiring (suggested):

- Commands: `deskfall.start`, `deskfall.pause`, `deskfall.stop`, `deskfall.restoreLayout`
- Config keys: grid scale (`blockSize`), gravity curve (`gravity`), spawn rate
  (`spawnIntervalMs`), capacity limits (`maxCapacity`), seed
- Events: `block.caught`, `row.cleared`, `game.over`

The engine never calls `focus()`; the overlay is click-through; the game
auto-pauses when the layout changes underneath it.

## Project layout

```
src/core/        engine (types, physics, scoring, lineclear, layout, input, difficulty, persistence, randomizer)
src/adapters/    headless (ANSI renderer), fake (test host), electron (overlay + host + hotkeys + smoke)
src/cli/         play.ts — headless CLI
test/            vitest suite
```

## License

ISC
