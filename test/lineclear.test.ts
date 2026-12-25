import { describe, it, expect } from 'vitest';
import { createGame, absorbBlock } from '../src/core';
import type { GameConfig, WindowModel } from '../src/core';

function cfg(over: Partial<GameConfig> = {}): GameConfig {
  return { seed: 1, blockSize: 20, gravity: 2, spawnIntervalMs: 16, maxCapacity: 10, desktopWidth: 400, desktopHeight: 600, ...over };
}

function win(id: string, x = 100, y = 400, width = 60): WindowModel {
  return { id, x, y, width, height: 100, score: 0, combo: 0, blocks: [] };
}

describe('lineclear', () => {
  it('clears a full-width stack and awards points', () => {
    const state = createGame(cfg());
    state.status = 'playing';
    state.windows = [win('w1', 100, 400, 60)];
    // three blocks side by side spanning 60px width, same row
    for (let i = 0; i < 3; i++) {
      absorbBlock(state, { id: i + 1, kind: 'O' as const, x: 100 + i * 20, y: 380, size: 20, rotation: 0, state: 'resting' as const, windowId: 'w1' }, 'w1');
    }
    const w = state.windows[0]!;
    expect(w.blocks.length).toBe(0);
    expect(w.score).toBeGreaterThan(0);
    expect(state.score).toBeGreaterThan(0);
  });

  it('does not clear a partial-width stack', () => {
    const state = createGame(cfg());
    state.status = 'playing';
    state.windows = [win('w1', 100, 400, 60)];
    absorbBlock(state, { id: 1, kind: 'O' as const, x: 100, y: 380, size: 20, rotation: 0, state: 'resting' as const, windowId: 'w1' }, 'w1');
    expect(state.windows[0]!.blocks.length).toBe(1);
  });

  it('ends the game on a floor miss', () => {
    const state = createGame(cfg());
    state.status = 'playing';
    state.windows = [win('w1')];
    absorbBlock(state, { id: 1, kind: 'O' as const, x: 10, y: 580, size: 20, rotation: 0, state: 'resting' as const, windowId: null }, null);
    expect(state.status).toBe('over');
  });
});
