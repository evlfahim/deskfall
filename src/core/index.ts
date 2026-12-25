import type { GameConfig, GameState, WindowCommand } from './types';
import { spawnBlock, applyPhysics } from './physics';

export * from './types';
export * from './physics';

export function createGame(config: GameConfig): GameState {
  return {
    config,
    windows: [],
    activeBlock: null,
    score: 0,
    ticks: 0,
    status: 'idle',
    commandQueue: [],
    rngState: config.seed >>> 0,
  };
}

export function step(state: GameState, dt: number): GameState {
  if (state.status === 'paused' || state.status === 'over') return state;
  state.ticks += 1;
  if (!state.activeBlock && state.status !== 'idle') {
    if (state.ticks % Math.max(1, Math.round(state.config.spawnIntervalMs / 16)) === 0) {
      spawnBlock(state);
    }
  }
  if (state.activeBlock) applyPhysics(state, dt);
  return state;
}

export function applyCommand(state: GameState, cmd: WindowCommand): GameState {
  state.commandQueue.push(cmd);
  return state;
}

export function snapshotLayout(windows: { id: string; x: number; y: number; width: number; height: number }[]) {
  return windows.map((w) => ({ id: w.id, x: w.x, y: w.y, width: w.width, height: w.height }));
}

export function restoreLayout(
  windows: { id: string; x: number; y: number; width: number; height: number }[],
  snapshot: { id: string; x: number; y: number; width: number; height: number }[],
) {
  const byId = new Map(snapshot.map((s) => [s.id, s]));
  for (const w of windows) {
    const s = byId.get(w.id);
    if (s) {
      w.x = s.x; w.y = s.y; w.width = s.width; w.height = s.height;
    }
  }
  return windows;
}
export * from "./randomizer";
export * from "./scoring";
export * from "./lineclear";
