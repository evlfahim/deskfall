import { describe, it, expect } from 'vitest';
import { snapshotLayout, restoreLayout, restoreTargets, interpolateLayout } from '../src/core/layout';

function makeWindows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `win-${i}`,
    x: 10 + i * 50,
    y: 20 + i * 30,
    width: 100 + i * 20,
    height: 80 + i * 10,
  }));
}

describe('layout snapshot/restore', () => {
  it('round-trip returns identical geometry for 8 windows', () => {
    const original = makeWindows(8);
    const snapshot = snapshotLayout(original);
    const mutated = makeWindows(8).map((w) => ({ ...w, x: w.x + 500, y: w.y + 300, width: w.width + 40, height: w.height + 25 }));
    restoreLayout(mutated, snapshot);
    for (let i = 0; i < 8; i++) {
      expect(mutated[i]!.x).toBe(original[i]!.x);
      expect(mutated[i]!.y).toBe(original[i]!.y);
      expect(mutated[i]!.width).toBe(original[i]!.width);
      expect(mutated[i]!.height).toBe(original[i]!.height);
    }
  });

  it('interpolation targets reach exact snapshot at t=1', () => {
    const original = makeWindows(8);
    const snapshot = snapshotLayout(original);
    const mutated = makeWindows(8).map((w) => ({ ...w, x: w.x + 500, y: w.y + 300, width: w.width + 40, height: w.height + 25 }));
    const targets = restoreTargets(mutated, snapshot);
    interpolateLayout(targets, mutated, 1);
    for (let i = 0; i < 8; i++) {
      expect(mutated[i]!.x).toBeCloseTo(original[i]!.x, 5);
      expect(mutated[i]!.y).toBeCloseTo(original[i]!.y, 5);
      expect(mutated[i]!.width).toBeCloseTo(original[i]!.width, 5);
      expect(mutated[i]!.height).toBeCloseTo(original[i]!.height, 5);
    }
  });

  it('interpolation at t=0 leaves windows unchanged', () => {
    const original = makeWindows(8);
    const snapshot = snapshotLayout(original);
    const mutated = makeWindows(8).map((w) => ({ ...w, x: w.x + 500 }));
    const targets = restoreTargets(mutated, snapshot);
    interpolateLayout(targets, mutated, 0);
    for (let i = 0; i < 8; i++) expect(mutated[i]!.x).toBeCloseTo(original[i]!.x + 500, 5);
  });
});
