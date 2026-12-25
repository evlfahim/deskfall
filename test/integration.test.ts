import { describe, it, expect } from 'vitest';
import { createGame, step, applyCommand, snapshotLayout, restoreLayout } from '../src/core/index';
import type { GameConfig, WindowModel } from '../src/core/types';
import { render } from '../src/adapters/headless/renderer';
import { FakeWindowHost } from '../src/adapters/fake/fakeHost';

const DESKTOP = { width: 800, height: 400 };

function makeConfig(seed: number): GameConfig {
  return { seed, blockSize: 20, gravity: 2, spawnIntervalMs: 100, maxCapacity: 8, desktopWidth: DESKTOP.width, desktopHeight: DESKTOP.height };
}

function makeWindows(): WindowModel[] {
  return [
    { id: 'w1', x: 80, y: 260, width: 220, height: 90, score: 0, combo: 0, blocks: [] },
    { id: 'w2', x: 380, y: 200, width: 200, height: 130, score: 0, combo: 0, blocks: [] },
    { id: 'w3', x: 640, y: 300, width: 120, height: 60, score: 0, combo: 0, blocks: [] },
  ];
}

describe('integration: engine + renderer + fake host, 5-minute simulated run', () => {
  it('runs 18000 ticks without exceptions and scores non-zero', () => {
    const seed = 42;
    const config = makeConfig(seed);
    const state = createGame(config);
    state.status = 'playing';
    const host = new FakeWindowHost(DESKTOP, makeWindows());
    state.windows = makeWindows();

    const snapshot = snapshotLayout(state.windows);

    // Sync host geometry into the engine once per second (60 ticks).
    for (let tick = 0; tick < 18000; tick++) {
      if (tick % 60 === 0) {
        // host is the source of truth for geometry; engine mirrors it
        for (const id of ['w1', 'w2', 'w3']) {
          const hw = host.getWindow(id);
          const w = state.windows.find((w) => w.id === id);
          if (hw && w) { w.x = hw.x; w.y = hw.y; w.width = hw.width; w.height = hw.height; }
        }
      }
      // scripted-ish player: nudge windows and occasionally slam
      if (tick % 120 === 0) applyCommand(state, { type: 'resize', windowId: 'w2', width: 200 + (tick % 240) });
      if (tick % 90 === 0) applyCommand(state, { type: 'move', windowId: 'w1', dx: 5, dy: 0 });
      if (tick % 200 === 0) applyCommand(state, { type: 'slam', windowId: 'w2' });
      step(state, 16);
      // render occasionally to exercise the renderer
      if (tick % 600 === 0) {
        const out = render(state, { width: 80, height: 28 });
        expect(out.length).toBeGreaterThan(0);
      }
      if ((state.status as string) === 'over') break;
    }

    expect(state.ticks).toBeGreaterThan(0);
    expect(state.score).toBeGreaterThan(0);

    // restore layout returns identical geometry
    restoreLayout(state.windows, snapshot);
    for (const w of state.windows) {
      const s = snapshot.find((s) => s.id === w.id)!;
      expect(w.x).toBe(s.x); expect(w.y).toBe(s.y);
      expect(w.width).toBe(s.width); expect(w.height).toBe(s.height);
    }
  });
});
