import type { GameState } from './types';

export const SLAM_HOLD_TICKS = 20;

/** Difficulty curve: gravity rises and spawn interval shrinks as ticks accumulate. */
export function difficultyAt(state: GameState): { gravity: number; spawnIntervalMs: number } {
  const level = Math.floor(state.ticks / 300);
  const gravity = state.config.gravity * (1 + 0.15 * level);
  const spawnIntervalMs = Math.max(8, state.config.spawnIntervalMs * Math.pow(0.9, level));
  return { gravity, spawnIntervalMs };
}
