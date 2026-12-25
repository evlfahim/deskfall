import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createGame, reconcileLayout } from '../src/core';
import type { GameConfig } from '../src/core';

const cfg: GameConfig = { seed: 1, blockSize: 20, gravity: 1, spawnIntervalMs: 100, maxCapacity: 10, desktopWidth: 800, desktopHeight: 600 };

describe('no-focus invariant', () => {
  it('core source never requests focus', () => {
    const files = ['src/core/index.ts','src/core/physics.ts','src/core/input.ts','src/core/layout.ts','src/core/scoring.ts','src/core/lineclear.ts','src/core/difficulty.ts','src/core/randomizer.ts','src/core/types.ts'];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src).not.toMatch(/\.focus\s*\(/);
      expect(src).not.toMatch(/\.show\s*\(/);
      expect(src).not.toMatch(/\.activate\s*\(/);
    }
  });

  it('overlay uses ignore-mouse-events and showInactive, never focus', () => {
    const src = readFileSync('src/adapters/electron/overlay.ts', 'utf8');
    expect(src).toContain('setIgnoreMouseEvents(true');
    expect(src).toContain('showInactive');
    expect(src).not.toMatch(/\.focus\s*\(/);
    expect(src).not.toMatch(/\.show\s*\(/);
  });

  it('auto-pauses when layout changes underneath', () => {
    const state = createGame(cfg);
    state.status = 'playing';
    state.windows = [{ id: 'a', x: 0, y: 0, width: 100, height: 50, score: 0, combo: 0, blocks: [] }];
    const changed = reconcileLayout(state, [{ id: 'a', x: 10, y: 0, width: 100, height: 50 }]);
    expect(changed).toBe(true);
    expect(state.status).toBe('paused');
  });

  it('does not pause when layout is unchanged', () => {
    const state = createGame(cfg);
    state.status = 'playing';
    state.windows = [{ id: 'a', x: 0, y: 0, width: 100, height: 50, score: 0, combo: 0, blocks: [] }];
    const changed = reconcileLayout(state, [{ id: 'a', x: 0, y: 0, width: 100, height: 50 }]);
    expect(changed).toBe(false);
    expect(state.status).toBe('playing');
  });

  it('auto-pauses when a window is added or removed', () => {
    const state = createGame(cfg);
    state.status = 'playing';
    state.windows = [{ id: 'a', x: 0, y: 0, width: 100, height: 50, score: 0, combo: 0, blocks: [] }];
    expect(reconcileLayout(state, [{ id: 'a', x: 0, y: 0, width: 100, height: 50 }, { id: 'b', x: 200, y: 0, width: 50, height: 50 }])).toBe(true);
    expect(state.status).toBe('paused');
  });
});
