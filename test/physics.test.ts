import { describe, it, expect } from 'vitest';
import { createGame, spawnBlock, step } from '../src/core';
import type { GameConfig } from '../src/core';

const cfg: GameConfig = {
  seed: 42, blockSize: 20, gravity: 5, spawnIntervalMs: 16,
  maxCapacity: 10, desktopWidth: 800, desktopHeight: 600,
};

describe('physics', () => {
  it('a dropped block rests exactly on a window top edge', () => {
    const state = createGame(cfg);
    state.status = 'playing';
    state.windows.push({ id: 'w1', x: 100, y: 300, width: 200, height: 100, score: 0, combo: 0, blocks: [] });
    spawnBlock(state);
    const block = state.activeBlock!;
    block.x = 150; // over window
    for (let i = 0; i < 500 && state.activeBlock; i++) step(state, 16);
    expect(state.activeBlock).toBeNull();
    const w = state.windows[0]!;
    expect(w.blocks.length).toBe(1);
    expect(w.blocks[0]!.y).toBe(300 - 20);
    expect(w.blocks[0]!.windowId).toBe('w1');
  });

  it('a dropped block with no window rests on the desktop floor', () => {
    const state = createGame(cfg);
    state.status = 'playing';
    spawnBlock(state);
    for (let i = 0; i < 500 && state.activeBlock; i++) step(state, 16);
    expect(state.activeBlock).toBeNull();
  });
});
