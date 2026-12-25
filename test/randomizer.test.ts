import { describe, it, expect } from 'vitest';
import { Randomizer, ALL_KINDS } from '../src/core/randomizer';

describe('randomizer', () => {
  it('every 7-draw window contains all 7 pieces across 20 seeds', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = new Randomizer(seed);
      const draws: string[] = [];
      for (let i = 0; i < 70; i++) draws.push(r.next());
      for (let start = 0; start + 7 <= draws.length; start += 7) {
        const window = draws.slice(start, start + 7);
        expect(new Set(window).size).toBe(7);
        for (const k of ALL_KINDS) expect(window).toContain(k);
      }
    }
  });

  it('is deterministic for the same seed', () => {
    const a = new Randomizer(42);
    const b = new Randomizer(42);
    for (let i = 0; i < 50; i++) expect(a.next()).toBe(b.next());
  });
});
