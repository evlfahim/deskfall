export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type BlockKind = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface Block {
  id: number;
  kind: BlockKind;
  x: number;
  y: number;
  size: number;
  rotation: number;
  state: 'falling' | 'resting' | 'scattered';
  windowId: string | null;
}

export interface WindowModel extends Rect {
  id: string;
  score: number;
  combo: number;
  blocks: Block[];
}

export interface GameConfig {
  seed: number;
  blockSize: number;
  gravity: number;
  spawnIntervalMs: number;
  maxCapacity: number;
  desktopWidth: number;
  desktopHeight: number;
}

export type WindowCommand =
  | { type: 'move'; windowId: string; dx: number; dy: number }
  | { type: 'resize'; windowId: string; width?: number; height?: number }
  | { type: 'rotate'; windowId: string; angle: number }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'slam'; windowId: string }
  | { type: 'spawn' };

export interface GameState {
  config: GameConfig;
  windows: WindowModel[];
  activeBlock: Block | null;
  score: number;
  ticks: number;
  status: 'idle' | 'playing' | 'paused' | 'over';
  commandQueue: WindowCommand[];
  rngState: number;
  slamHoldTicks: number;
}

export interface WindowHost {
  getWindows(): Rect[];
  setBounds(id: string, rect: Rect): void;
  getDesktopSize(): { width: number; height: number };
}
