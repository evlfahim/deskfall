import type { GameState, WindowModel } from '../../core/types';

const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const MAGENTA = '\x1b[35m';
const WHITE = '\x1b[97m';

export interface RenderOptions {
  width?: number;   // canvas columns
  height?: number;  // canvas rows
}

/** Render the game state to a deterministic ANSI string. */
export function render(state: GameState, opts: RenderOptions = {}): string {
  const W = opts.width ?? 80;
  const H = opts.height ?? 28;
  const { desktopWidth, desktopHeight, blockSize } = state.config;
  const sx = W / desktopWidth;
  const sy = H / desktopHeight;

  const grid: string[][] = [];
  for (let r = 0; r < H; r++) grid.push(new Array(W).fill(' '));

  const put = (x: number, y: number, ch: string) => {
    const cx = Math.floor(x * sx);
    const cy = Math.floor(y * sy);
    if (cx >= 0 && cx < W && cy >= 0 && cy < H) grid[cy]![cx] = ch;
  };

  // Desktop floor line
  for (let x = 0; x < W; x++) grid[H - 1]![x] = '─';

  // Windows
  for (const w of state.windows) {
    const x0 = Math.floor(w.x * sx);
    const y0 = Math.floor(w.y * sy);
    const x1 = Math.min(W - 1, Math.floor((w.x + w.width) * sx));
    const y1 = Math.min(H - 1, Math.floor((w.y + w.height) * sy));
    for (let x = x0; x <= x1; x++) {
      grid[y0]![x] = '═';
      if (y1 > y0) grid[y1]![x] = '═';
    }
    for (let y = y0; y <= y1; y++) {
      grid[y]![x0] = '║';
      if (x1 > x0) grid[y]![x1] = '║';
    }
    // window label
    const label = ` ${w.id} (${w.score}) `;
    for (let i = 0; i < label.length && x0 + i < x1; i++) {
      grid[y0]![x0 + i] = label[i]!;
    }
    // resting blocks inside window
    for (const b of w.blocks) {
      const bx = Math.floor(b.x * sx);
      const by = Math.floor(b.y * sy);
      if (bx >= 0 && bx < W && by >= 0 && by < H) grid[by]![bx] = '█';
    }
  }

  // Active block
  if (state.activeBlock) {
    const b = state.activeBlock;
    const bx = Math.floor(b.x * sx);
    const by = Math.floor(b.y * sy);
    if (bx >= 0 && bx < W && by >= 0 && by < H) grid[by]![bx] = '◆';
  }

  // Scattered blocks on the floor
  for (const w of state.windows) {
    for (const b of w.blocks) {
      if (b.state === 'scattered') {
        const bx = Math.floor(b.x * sx);
        const by = Math.floor(b.y * sy);
        if (bx >= 0 && bx < W && by >= 0 && by < H) grid[by]![bx] = '·';
      }
    }
  }

  const lines: string[] = [];
  lines.push(`${DIM}┌${'─'.repeat(W)}┐${RESET}`);
  for (const row of grid) {
    lines.push(`${DIM}│${RESET}${row.join('')}${DIM}│${RESET}`);
  }
  lines.push(`${DIM}└${'─'.repeat(W)}┘${RESET}`);

  const statusColor = state.status === 'over' ? MAGENTA : state.status === 'paused' ? YELLOW : GREEN;
  lines.push(
    `${WHITE}score${RESET} ${state.score}   ${WHITE}tick${RESET} ${state.ticks}   ${WHITE}status${RESET} ${statusColor}${state.status}${RESET}   ${WHITE}seed${RESET} ${state.config.seed}`,
  );
  const winSummary = state.windows
    .map((w: WindowModel) => `${w.id}:${w.score}(x${w.combo})`)
    .join(' ');
  lines.push(`${CYAN}windows${RESET} ${winSummary || '(none)'}`);
  return lines.join('\n');
}
