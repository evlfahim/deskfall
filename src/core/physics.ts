import type { Block, GameState } from './types';
import { Randomizer } from './randomizer';
import { absorbBlock } from './scoring';
import { difficultyAt } from './difficulty';

let nextBlockId = 1;

export function spawnBlock(state: GameState): Block {
  const rng = new Randomizer(state.rngState);
  const kind = rng.next();
  state.rngState = rng.rngState;
  const size = state.config.blockSize;
  const block: Block = {
    id: nextBlockId++,
    kind,
    x: Math.floor((state.config.desktopWidth - size) / 2),
    y: 0,
    size,
    rotation: 0,
    state: 'falling',
    windowId: null,
  };
  state.activeBlock = block;
  return block;
}

/** Landing Y for a block at its current x: top edge of the highest window it overlaps, else the desktop floor. */
export function landingY(state: GameState, block: Block): { y: number; windowId: string | null } {
  const { desktopHeight, blockSize } = state.config;
  let best = desktopHeight - blockSize;
  let bestWindow: string | null = null;
  for (const w of state.windows) {
    const overlap = Math.min(block.x + block.size, w.x + w.width) - Math.max(block.x, w.x);
    if (overlap > 0 && block.y + blockSize >= w.y && w.y - blockSize < best) {
      best = w.y - blockSize;
      bestWindow = w.id;
    }
  }
  return { y: best, windowId: bestWindow };
}

export function applyPhysics(state: GameState, dt: number): void {
  const block = state.activeBlock;
  if (!block) return;
  block.y += difficultyAt(state).gravity * dt;
  const { y, windowId } = landingY(state, block);
  if (block.y >= y) {
    block.y = y;
    block.state = 'resting';
    block.windowId = windowId;
    absorbBlock(state, block, windowId);
    state.activeBlock = null;
  }
}
