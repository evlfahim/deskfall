import type { Block, GameState, WindowModel } from './types';

export const ROW_CLEAR_POINTS = 50;

/**
 * Per-window row clears: blocks resting in a window stack up; when the blocks
 * at a given row (same y) span the window's full width, the row is cleared and
 * points are awarded. Returns the number of blocks cleared.
 */
export function clearRows(state: GameState, w: WindowModel): number {
  const byRow = new Map<number, Block[]>();
  for (const b of w.blocks) {
    const key = Math.round(b.y);
    const row = byRow.get(key);
    if (row) row.push(b);
    else byRow.set(key, [b]);
  }
  let cleared = 0;
  for (const [, row] of byRow) {
    // union of x-ranges
    const ranges = row.map((b) => [b.x, b.x + b.size] as [number, number]).sort((a, b) => a[0] - b[0]);
    let covered = 0;
    let curStart = -Infinity;
    let curEnd = -Infinity;
    for (const [s, e] of ranges) {
      if (s > curEnd) {
        if (curEnd > -Infinity) covered += curEnd - curStart;
        curStart = s; curEnd = e;
      } else {
        curEnd = Math.max(curEnd, e);
      }
    }
    if (curEnd > -Infinity) covered += curEnd - curStart;
    const windowWidth = w.width;
    if (covered >= windowWidth - 1) {
      for (const b of row) {
        b.state = 'scattered';
        b.windowId = null;
        cleared++;
      }
      w.blocks = w.blocks.filter((b) => !row.includes(b));
      const points = ROW_CLEAR_POINTS * row.length;
      w.score += points;
      state.score += points;
    }
  }
  return cleared;
}
