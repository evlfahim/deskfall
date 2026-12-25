/**
 * Global hotkey wiring for the Electron adapter.
 *
 * The overlay is click-through and never focused, so keyboard input arrives
 * via Electron's `globalShortcut` (works regardless of which window is
 * focused). Each accelerator pushes a WindowCommand onto the engine's command
 * queue via applyCommand; the engine drains the queue once per tick in step().
 *
 * The engine never calls focus(); this module never calls focus() either.
 */
import { globalShortcut } from 'electron';
import type { GameState, WindowCommand } from '../../core/types';
import { applyCommand } from '../../core';

export interface HotkeyOptions {
  /** Pixels per move keypress. Default 20. */
  moveStep?: number;
  /** Pixels per resize keypress. Default 20. */
  resizeStep?: number;
}

export interface HotkeyHandle {
  /** The currently selected window id (cycled with Tab). */
  selectedId(): string | null;
  /** Unregister all accelerators. */
  dispose(): void;
}

export function registerHotkeys(state: GameState, opts: HotkeyOptions = {}): HotkeyHandle {
  const moveStep = opts.moveStep ?? 20;
  const resizeStep = opts.resizeStep ?? 20;
  let selectedId: string | null = null;

  const selected = () =>
    state.windows.find((w) => w.id === selectedId) ?? state.windows[0] ?? null;

  const push = (cmd: WindowCommand) => applyCommand(state, cmd);

  const handlers: Record<string, () => void> = {
    // Move the selected window (arrow keys)
    'CommandOrControl+Alt+Left': () => { const w = selected(); if (w) push({ type: 'move', windowId: w.id, dx: -moveStep, dy: 0 }); },
    'CommandOrControl+Alt+Right': () => { const w = selected(); if (w) push({ type: 'move', windowId: w.id, dx: moveStep, dy: 0 }); },
    'CommandOrControl+Alt+Up': () => { const w = selected(); if (w) push({ type: 'move', windowId: w.id, dx: 0, dy: -moveStep }); },
    'CommandOrControl+Alt+Down': () => { const w = selected(); if (w) push({ type: 'move', windowId: w.id, dx: 0, dy: moveStep }); },
    // Resize the selected window (brackets)
    'CommandOrControl+Alt+BracketLeft': () => { const w = selected(); if (w) push({ type: 'resize', windowId: w.id, width: Math.max(1, w.width - resizeStep) }); },
    'CommandOrControl+Alt+BracketRight': () => { const w = selected(); if (w) push({ type: 'resize', windowId: w.id, width: w.width + resizeStep }); },
    // Rotate the active block
    'CommandOrControl+Alt+R': () => { const w = selected(); if (w) push({ type: 'rotate', windowId: w.id, angle: Math.PI / 2 }); },
    // Hold-to-slam: key repeat emits repeated slam commands; the engine requires
    // SLAM_HOLD_TICKS (20) consecutive slams before slamming, so a single tap never slams.
    'CommandOrControl+Alt+Space': () => { const w = selected(); if (w) push({ type: 'slam', windowId: w.id }); },
    // Pause / resume
    'CommandOrControl+Alt+P': () => {
      push({ type: state.status === 'paused' ? 'resume' : 'pause' });
    },
    // Cycle the selected window
    'CommandOrControl+Alt+Tab': () => {
      if (state.windows.length === 0) return;
      const idx = state.windows.findIndex((w) => w.id === selectedId);
      selectedId = state.windows[(idx + 1) % state.windows.length]!.id;
    },
  };

  for (const [accel, fn] of Object.entries(handlers)) {
    try { globalShortcut.register(accel, fn); } catch { /* accelerator unavailable on this platform */ }
  }

  return {
    selectedId: () => selectedId,
    dispose() {
      for (const accel of Object.keys(handlers)) {
        try { globalShortcut.unregister(accel); } catch { /* ignore */ }
      }
    },
  };
}
