import type { Rect } from './types';

export interface LayoutSnapshot {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutTarget {
  id: string;
  from: Rect;
  to: Rect;
}

export function snapshotLayout(
  windows: ({ id: string } & Rect)[],
): LayoutSnapshot[] {
  return windows.map((w) => ({ id: w.id, x: w.x, y: w.y, width: w.width, height: w.height }));
}

export function restoreLayout(
  windows: ({ id: string } & Rect)[],
  snapshot: LayoutSnapshot[],
) {
  const byId = new Map(snapshot.map((s) => [s.id, s]));
  for (const w of windows) {
    const s = byId.get(w.id);
    if (s) {
      w.x = s.x; w.y = s.y; w.width = s.width; w.height = s.height;
    }
  }
  return windows;
}

export function restoreTargets(
  windows: ({ id: string } & Rect)[],
  snapshot: LayoutSnapshot[],
): LayoutTarget[] {
  const byId = new Map(snapshot.map((s) => [s.id, s]));
  const targets: LayoutTarget[] = [];
  for (const w of windows) {
    const s = byId.get(w.id);
    if (s) {
      targets.push({
        id: w.id,
        from: { x: w.x, y: w.y, width: w.width, height: w.height },
        to: { x: s.x, y: s.y, width: s.width, height: s.height },
      });
    }
  }
  return targets;
}

export function interpolateLayout(
  targets: LayoutTarget[],
  windows: ({ id: string } & Rect)[],
  t: number,
) {
  const clamped = Math.max(0, Math.min(1, t));
  const eased = clamped * clamped * (3 - 2 * clamped); // smoothstep
  const byId = new Map(windows.map((w) => [w.id, w]));
  for (const target of targets) {
    const w = byId.get(target.id);
    if (!w) continue;
    w.x = target.from.x + (target.to.x - target.from.x) * eased;
    w.y = target.from.y + (target.to.y - target.from.y) * eased;
    w.width = target.from.width + (target.to.width - target.from.width) * eased;
    w.height = target.from.height + (target.to.height - target.from.height) * eased;
  }
  return windows;
}
