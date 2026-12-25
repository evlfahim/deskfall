import type { GameConfig, GameState, WindowCommand } from './types';
import { spawnBlock, applyPhysics } from './physics';
import { drainCommands } from './input';
import { difficultyAt } from './difficulty';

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
    slamHoldTicks: 0,
  };
}

export function step(state: GameState, dt: number): GameState {
  drainCommands(state);
  if (state.status === 'paused' || state.status === 'over') return state;
  state.ticks += 1;
  const diff = difficultyAt(state);
  if (!state.activeBlock && state.status !== 'idle') {
    if (state.ticks % Math.max(1, Math.round(diff.spawnIntervalMs / 16)) === 0) {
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

export * from "./randomizer";
export * from "./scoring";
export * from "./lineclear";
export * from "./layout";
export * from "./input";
export * from "./difficulty";
export * from "./persistence";
