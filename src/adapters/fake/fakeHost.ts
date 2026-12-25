import type { Rect, WindowHost } from '../../core/types';

/** In-memory WindowHost used for tests and headless simulation. */
export class FakeWindowHost implements WindowHost {
  private windows: Map<string, Rect> = new Map();
  private desktop: { width: number; height: number };

  constructor(desktop: { width: number; height: number }, initial: ({ id: string } & Rect)[] = []) {
    this.desktop = { ...desktop };
    for (const w of initial) this.windows.set(w.id, { x: w.x, y: w.y, width: w.width, height: w.height });
  }

  getWindows(): Rect[] {
    return [...this.windows.values()].map((r) => ({ ...r }));
  }

  getWindow(id: string): (Rect & { id: string }) | undefined {
    const r = this.windows.get(id);
    return r ? { id, ...r } : undefined;
  }

  setBounds(id: string, rect: Rect): void {
    if (!this.windows.has(id)) throw new Error(`unknown window: ${id}`);
    this.windows.set(id, { ...rect });
  }

  addWindow(id: string, rect: Rect): void {
    this.windows.set(id, { ...rect });
  }

  getDesktopSize(): { width: number; height: number } {
    return { ...this.desktop };
  }
}
