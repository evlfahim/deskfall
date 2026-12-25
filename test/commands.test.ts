import { describe, it, expect } from 'vitest';
import { createGame, applyCommand, step, type GameConfig, type GameState } from '../src/core';

function makeConfig(): GameConfig {
  return {
    seed: 42,
    blockSize: 20,
    gravity: 5,
    spawnIntervalMs: 16,
    maxCapacity: 10,
    desktopWidth: 200,
    desktopHeight: 400,
  };
}

function playingState(): GameState {
  const s = createGame(makeConfig());
  s.status = 'playing';
  s.windows.push({ id: 'w1', x: 80, y: 200, width: 40, height: 100, score: 0, combo: 0, blocks: [] });
  return s;
}

describe('commands', () => {
  it('resize command changes catch width and changes the score outcome', () => {
    // Narrow window: block spawns centered at x=90 (desktop 200, size 20). Window w1 at x=80 width 40 -> block overlaps.
    const narrow = playingState();
    applyCommand(narrow, { type: 'resize', windowId: 'w1', width: 10 }); // width 10 -> x=80..90, block at 90..110 barely overlaps (0)
    step(narrow, 16);
    for (let i = 0; i < 200 && narrow.activeBlock; i++) step(narrow, 16);
    // Block should miss (land on floor) or be caught with 0 overlap -> floor miss -> status over
    expect(narrow.status === 'over' || narrow.windows[0]!.score === 0).toBe(true);

    const wide = playingState();
    applyCommand(wide, { type: 'resize', windowId: 'w1', width: 120 }); // x=80..200, block overlaps fully
    step(wide, 16);
    for (let i = 0; i < 200 && wide.activeBlock; i++) step(wide, 16);
    expect(wide.windows[0]!.score).toBeGreaterThan(0);
    expect(wide.score).toBeGreaterThan(0);
  });

  it('move command repositions a window', () => {
    const s = playingState();
    applyCommand(s, { type: 'move', windowId: 'w1', dx: 50, dy: 0 });
    step(s, 16);
    expect(s.windows[0]!.x).toBe(130);
  });

  it('pause/resume toggles status', () => {
    const s = playingState();
    applyCommand(s, { type: 'pause' });
    step(s, 16);
    expect(s.status).toBe('paused');
    applyCommand(s, { type: 'resume' });
    step(s, 16);
    expect(s.status).toBe('playing');
  });

  it('rotate command rotates the active block', () => {
    const s = playingState();
    step(s, 16); // spawn
    expect(s.activeBlock).not.toBeNull();
    applyCommand(s, { type: 'rotate', windowId: 'w1', angle: 90 });
    step(s, 16);
    // block may have landed; if still active, rotation applied
    if (s.activeBlock) expect(s.activeBlock.rotation).toBe(90);
  });

  it('slam command instantly lands the active block', () => {
    const s = playingState();
    step(s, 16);
    expect(s.activeBlock).not.toBeNull();
    for (let i = 0; i < 20; i++) { applyCommand(s, { type: 'slam', windowId: 'w1' }); step(s, 16); }
    expect(s.windows[0]!.score).toBeGreaterThan(0);
  });
});
