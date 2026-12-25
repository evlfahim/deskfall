import type { Block, GameState } from './types';
import { clearRows } from './lineclear';

export const BASE_CATCH_POINTS = 10;

/**
 * Absorb a resting block. Caught blocks bank into the window's own score with a
 * combo multiplier that grows on consecutive catches and resets on a miss.
 * Overstuffing a window (blocks >= maxCapacity) bursts it: blocks scatter to the floor.
 */
export function absorbBlock(state: GameState, block: Block, windowId: string | null): void {
  if (!windowId) {
    // Miss: block landed on the desktop floor. Reset every window's combo.
    for (const w of state.windows) w.combo = 0;
    state.status = 'over';
    return;
  }
  const w = state.windows.find((w) => w.id === windowId);
  if (!w) {
    for (const win of state.windows) win.combo = 0;
    return;
  }
  w.combo += 1;
  const mult = w.combo;
  const points = BASE_CATCH_POINTS * mult;
  w.score += points;
  state.score += points;
  w.blocks.push(block);
  clearRows(state, w);

  if (w.blocks.length >= state.config.maxCapacity) {
    // Overflow burst: scatter all blocks onto the desktop floor.
    const floorY = state.config.desktopHeight - block.size;
    for (const b of w.blocks) {
      b.state = 'scattered';
      b.windowId = null;
      b.y = floorY;
    }
    w.blocks = [];
    w.combo = 0;
  }
}
