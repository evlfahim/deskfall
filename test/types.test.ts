import { describe, it, expect } from 'vitest';
import { createGame, step, applyCommand, snapshotLayout, restoreLayout } from '../src/core';

describe('core types', () => {
  it('creates an empty game and steps it', () => {
    const s = createGame({ seed: 1, blockSize: 24, gravity: 1, spawnIntervalMs: 1000, maxCapacity: 10, desktopWidth: 1920, desktopHeight: 1080 });
    expect(s.status).toBe('idle');
    expect(s.ticks).toBe(0);
    step(s, 16);
    expect(s.ticks).toBe(1);
  });

  it('queues commands and round-trips layout', () => {
    const s = createGame({ seed: 1, blockSize: 24, gravity: 1, spawnIntervalMs: 1000, maxCapacity: 10, desktopWidth: 1920, desktopHeight: 1080 });
    applyCommand(s, { type: 'pause' });
    expect(s.commandQueue).toHaveLength(1);
    const wins = [{ id: 'a', x: 1, y: 2, width: 3, height: 4 }];
    const snap = snapshotLayout(wins);
    wins[0]!.x = 99;
    restoreLayout(wins, snap);
    expect(wins[0]!.x).toBe(1);
  });
});
