import type { GameState, WindowCommand } from './types';

import { absorbBlock } from './scoring';
import { SLAM_HOLD_TICKS } from './difficulty';

/** Apply a single command immediately (drained from the queue each tick). */
export function executeCommand(state: GameState, cmd: WindowCommand): void {
  if (cmd.type !== 'slam') state.slamHoldTicks = 0;
  switch (cmd.type) {
    case 'move': {
      const w = state.windows.find((w) => w.id === cmd.windowId);
      if (!w) return;
      w.x = Math.max(0, Math.min(state.config.desktopWidth - w.width, w.x + cmd.dx));
      w.y = Math.max(0, Math.min(state.config.desktopHeight - w.height, w.y + cmd.dy));
      return;
    }
    case 'resize': {
      const w = state.windows.find((w) => w.id === cmd.windowId);
      if (!w) return;
      if (cmd.width !== undefined) w.width = Math.max(1, Math.min(state.config.desktopWidth, cmd.width));
      if (cmd.height !== undefined) w.height = Math.max(1, Math.min(state.config.desktopHeight, cmd.height));
      w.x = Math.min(w.x, state.config.desktopWidth - w.width);
      w.y = Math.min(w.y, state.config.desktopHeight - w.height);
      return;
    }
    case 'rotate': {
      if (state.activeBlock) state.activeBlock.rotation += cmd.angle;
      return;
    }
    case 'pause':
      if (state.status === 'playing') state.status = 'paused';
      return;
    case 'resume':
      if (state.status === 'paused') state.status = 'playing';
      return;
    case 'slam': {
      // Sustained-input mechanic: a single tap only increments the hold counter.
      state.slamHoldTicks += 1;
      if (state.slamHoldTicks < SLAM_HOLD_TICKS) return;
      state.slamHoldTicks = 0;
      const block = state.activeBlock;
      if (!block) return;
      // Land on the highest window overlapping the block's x-range, else the floor.
      const { desktopHeight, blockSize } = state.config;
      let best = desktopHeight - blockSize;
      let bestWindow: string | null = null;
      for (const w of state.windows) {
        const overlap = Math.min(block.x + block.size, w.x + w.width) - Math.max(block.x, w.x);
        if (overlap > 0 && w.y - blockSize < best) {
          best = w.y - blockSize;
          bestWindow = w.id;
        }
      }
      const y = best;
      const windowId = bestWindow;
      block.y = y;
      block.state = 'resting';
      block.windowId = windowId;
      absorbBlock(state, block, windowId);
      state.activeBlock = null;
      return;
    }
    case 'spawn':
      return; // spawning is driven by the tick clock
  }
}

/** Drain the command queue. Called once per tick before physics. */
export function drainCommands(state: GameState): void {
  while (state.commandQueue.length > 0) {
    const cmd = state.commandQueue.shift()!;
    executeCommand(state, cmd);
  }
}
