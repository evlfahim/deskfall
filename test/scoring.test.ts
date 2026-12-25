import { describe, it, expect } from 'vitest';
import { createGame, step, absorbBlock } from '../src/core';
import type { GameConfig, WindowModel } from '../src/core';

function cfg(over: Partial<GameConfig> = {}): GameConfig {
  return { seed: 1, blockSize: 20, gravity: 2, spawnIntervalMs: 16, maxCapacity: 5, desktopWidth: 400, desktopHeight: 600, ...over };
}

function win(id: string, x = 100, y = 400, width = 120): WindowModel {
  return { id, x, y, width, height: 100, score: 0, combo: 0, blocks: [] };
}

describe('scoring', () => {
  it('combo multiplier grows across 5 consecutive catches and resets after a miss', () => {
    const state = createGame(cfg({ maxCapacity: 10 }));
    state.status = 'playing';
    state.windows = [win('w1')];
    const mults: number[] = [];
    for (let i = 0; i < 5; i++) {
      const block = { id: i + 1, kind: 'O' as const, x: 110, y: 380, size: 20, rotation: 0, state: 'resting' as const, windowId: 'w1' };
      absorbBlock(state, block, 'w1');
      mults.push(state.windows[0]!.combo);
    }
    expect(mults).toEqual([1, 2, 3, 4, 5]);
    // miss: block lands on floor
    const miss = { id: 99, kind: 'O' as const, x: 10, y: 580, size: 20, rotation: 0, state: 'resting' as const, windowId: null };
    absorbBlock(state, miss, null);
    expect(state.windows[0]!.combo).toBe(0);
  });

  it('awards points proportional to combo', () => {
    const state = createGame(cfg());
    state.status = 'playing';
    state.windows = [win('w1')];
    for (let i = 0; i < 3; i++) {
      absorbBlock(state, { id: i + 1, kind: 'T' as const, x: 110, y: 380, size: 20, rotation: 0, state: 'resting' as const, windowId: 'w1' }, 'w1');
    }
    expect(state.windows[0]!.score).toBe(10 * (1 + 2 + 3));
    expect(state.score).toBe(10 * (1 + 2 + 3));
  });

  it('bursts a window at capacity and scatters blocks', () => {
    const state = createGame(cfg({ maxCapacity: 3 }));
    state.status = 'playing';
    state.windows = [win('w1')];
    for (let i = 0; i < 3; i++) {
      absorbBlock(state, { id: i + 1, kind: 'O' as const, x: 110, y: 380, size: 20, rotation: 0, state: 'resting' as const, windowId: 'w1' }, 'w1');
    }
    expect(state.windows[0]!.blocks.length).toBe(0);
    expect(state.windows[0]!.combo).toBe(0);
  });
});
