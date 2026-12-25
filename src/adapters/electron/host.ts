/**
 * Electron WindowHost: wraps real BrowserWindows as the playfield.
 * The host never calls focus(); it only reads/writes bounds.
 */
import { BrowserWindow } from 'electron';
import type { Rect, WindowHost } from '../../core/types';
import { desktopSize } from './overlay';

export class ElectronWindowHost implements WindowHost {
  private windows: Map<string, BrowserWindow> = new Map();

  /** Register a real BrowserWindow as a playfield window. */
  register(id: string, win: BrowserWindow): void {
    this.windows.set(id, win);
  }

  unregister(id: string): void {
    this.windows.delete(id);
  }

  getWindows(): (Rect & { id: string })[] {
    const out: (Rect & { id: string })[] = [];
    for (const [id, win] of this.windows) {
      if (win.isDestroyed()) { this.windows.delete(id); continue; }
      const b = win.getBounds();
      out.push({ id, x: b.x, y: b.y, width: b.width, height: b.height });
    }
    return out;
  }

  setBounds(id: string, rect: Rect): void {
    const win = this.windows.get(id);
    if (!win || win.isDestroyed()) return;
    win.setBounds({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
  }

  getDesktopSize(): { width: number; height: number } {
    return desktopSize();
  }
}
