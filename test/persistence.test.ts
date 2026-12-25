import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGame, step, applyCommand, recordReplay, saveReplay, loadReplay, addHighScore, loadHighScores } from '../src/core/index';
import type { GameConfig, WindowCommand } from '../src/core/types';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'deskfall-persist-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function config(seed: number): GameConfig {
  return { seed, blockSize: 20, gravity: 2, spawnIntervalMs: 100, maxCapacity: 8, desktopWidth: 800, desktopHeight: 400 };
}

function defaultWindows() {
  return [
    { id: 'w1', x: 80, y: 260, width: 220, height: 90, score: 0, combo: 0, blocks: [] },
    { id: 'w2', x: 380, y: 200, width: 200, height: 130, score: 0, combo: 0, blocks: [] },
  ];
}

function runGame(seed: number, ticks: number, script: { tick: number; cmd: WindowCommand }[]) {
  const state = createGame(config(seed));
  state.status = 'playing';
  state.windows = defaultWindows();
  const recorded: { tick: number; cmd: WindowCommand }[] = [];
  let idx = 0;
  for (let i = 0; i < ticks; i++) {
    while (idx < script.length && script[idx]!.tick <= state.ticks + 1) {
      applyCommand(state, script[idx]!.cmd);
      recorded.push({ tick: state.ticks + 1, cmd: script[idx]!.cmd });
      idx++;
    }
    step(state, 16);
  }
  return { state, recorded };
}

describe('persistence', () => {
  it('replay save/load round-trips and reproduces the original score', () => {
    const script = [
      { tick: 5, cmd: { type: 'resize', windowId: 'w1', width: 260 } as WindowCommand },
      { tick: 40, cmd: { type: 'move', windowId: 'w2', dx: 20, dy: 0 } as WindowCommand },
      { tick: 80, cmd: { type: 'slam', windowId: 'w1' } as WindowCommand },
    ];
    const { state, recorded } = runGame(7, 300, script);
    const replay = recordReplay(state, recorded);
    const path = join(dir, 'replay.json');
    saveReplay(path, replay);
    const loaded = loadReplay(path);
    expect(loaded.score).toBe(state.score);
    expect(loaded.commands.length).toBe(recorded.length);

    // Replay from scratch using the loaded replay
    const replayed = createGame(loaded.config);
    replayed.status = 'playing';
    replayed.windows = defaultWindows();
    let idx = 0;
    for (let i = 0; i < loaded.ticks; i++) {
      while (idx < loaded.commands.length && loaded.commands[idx]!.tick <= replayed.ticks + 1) {
        applyCommand(replayed, loaded.commands[idx]!.cmd);
        idx++;
      }
      step(replayed, 16);
    }
    expect(replayed.score).toBe(loaded.score);
    expect(replayed.ticks).toBe(loaded.ticks);
  });

  it('high scores save/load round-trips and sorts descending', () => {
    const path = join(dir, 'scores.json');
    addHighScore(path, { seed: 1, score: 50, ticks: 100, date: '2026-01-01' });
    addHighScore(path, { seed: 2, score: 200, ticks: 100, date: '2026-01-02' });
    addHighScore(path, { seed: 3, score: 100, ticks: 100, date: '2026-01-03' });
    const file = loadHighScores(path);
    expect(file.scores.map((s) => s.score)).toEqual([200, 100, 50]);
  });
});
