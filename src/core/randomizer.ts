import type { BlockKind } from './types';

export const ALL_KINDS: BlockKind[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/** mulberry32 — deterministic 32-bit seeded RNG. */
export function nextRandom(state: number): { value: number; state: number } {
  let a = (state + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: a };
}

export class Randomizer {
  private state: number;
  private bag: BlockKind[] = [];

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  get rngState(): number {
    return this.state;
  }

  set rngState(s: number) {
    this.state = s >>> 0;
  }

  private refill() {
    const bag = [...ALL_KINDS];
    for (let i = bag.length - 1; i > 0; i--) {
      const r = nextRandom(this.state);
      this.state = r.state;
      const j = Math.floor(r.value * (i + 1));
      const tmp = bag[i]!; bag[i] = bag[j]!; bag[j] = tmp;
    }
    this.bag = bag;
  }

  next(): BlockKind {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop()!;
  }
}
