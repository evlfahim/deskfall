import { describe, it, expect } from 'vitest';
import { createGame, applyCommand, step, type GameConfig, type GameState } from '../src/core';
import { SLAM_HOLD_TICKS, difficultyAt } from '../src/core/difficulty';

function makeConfig(seed: number): GameConfig {
  return { seed, blockSize: 20, gravity: 1, spawnIntervalMs: 200, maxCapacity: 10, desktopWidth: 200, desktopHeight: 400 };
}

function playingState(seed: number): GameState {
  const s = createGame(makeConfig(seed));
  s.status = 'playing';
  s.windows.push({ id: 'w1', x: 80, y: 200, width: 40, height: 100, score: 0, combo: 0, blocks: [] });
  return s;
}

describe('difficulty', () => {
  it('single slam tap never triggers a slam across seeds', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = playingState(seed);
      for (let i = 0; i < 20 && !s.activeBlock; i++) step(s, 16);
      expect(s.activeBlock).not.toBeNull();
      applyCommand(s, { type: 'slam', windowId: 'w1' });
      step(s, 16);
      expect(s.activeBlock).not.toBeNull(); // block still falling
      expect(s.windows[0]!.score).toBe(0);
    }
  });

  it('sustained slam (SLAM_HOLD_TICKS taps) triggers the slam', () => {
    const s = playingState(7);
    for (let i = 0; i < 20 && !s.activeBlock; i++) step(s, 16);
    for (let i = 0; i < SLAM_HOLD_TICKS; i++) { applyCommand(s, { type: 'slam', windowId: 'w1' }); step(s, 16); }
    expect(s.windows[0]!.score).toBeGreaterThan(0);
  });

  it('difficulty curve increases gravity and shrinks spawn interval over ticks', () => {
    const s = playingState(1);
    const early = difficultyAt(s);
    s.ticks = 300;
    const late = difficultyAt(s);
    expect(late.gravity).toBeGreaterThan(early.gravity);
    expect(late.spawnIntervalMs).toBeLessThan(early.spawnIntervalMs);
  });
});
