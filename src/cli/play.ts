import { readFileSync } from 'node:fs';
import { createGame, step, applyCommand } from '../core/index';
import type { GameConfig, WindowCommand } from '../core/types';
import { render } from '../adapters/headless/renderer';

interface Args {
  seed: number;
  ticks: number;
  script?: string;
  width?: number;
  height?: number;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { seed: 1, ticks: 600 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === '--seed') args.seed = Number(argv[++i]);
    else if (a === '--ticks') args.ticks = Number(argv[++i]);
    else if (a === '--script') args.script = argv[++i];
    else if (a === '--width') args.width = Number(argv[++i]);
    else if (a === '--height') args.height = Number(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('Usage: play --seed N --ticks N [--script file] [--width N] [--height N]');
      process.exit(0);
    } else {
      console.error(`Unknown flag: ${a}`);
      process.exit(2);
    }
  }
  return args;
}

interface ScriptLine { tick: number; cmd: WindowCommand }

function parseScript(path: string): ScriptLine[] {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/);
  const out: ScriptLine[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const tick = Number(parts[0]);
    const type = parts[1]!;
    const kv: Record<string, string> = {};
    for (const p of parts.slice(2)) {
      const eq = p.indexOf('=');
      if (eq > 0) kv[p.slice(0, eq)] = p.slice(eq + 1);
      else kv[p] = 'true';
    }
    const windowId = kv['windowId'] ?? kv['id'] ?? 'w1';
    let cmd: WindowCommand;
    switch (type) {
      case 'move':
        cmd = { type: 'move', windowId, dx: Number(kv['dx'] ?? 0), dy: Number(kv['dy'] ?? 0) };
        break;
      case 'resize':
        cmd = {
          type: 'resize', windowId,
          width: kv['width'] !== undefined ? Number(kv['width']) : undefined,
          height: kv['height'] !== undefined ? Number(kv['height']) : undefined,
        };
        break;
      case 'rotate':
        cmd = { type: 'rotate', windowId, angle: Number(kv['angle'] ?? 90) };
        break;
      case 'pause': cmd = { type: 'pause' }; break;
      case 'resume': cmd = { type: 'resume' }; break;
      case 'slam': cmd = { type: 'slam', windowId }; break;
      case 'spawn': cmd = { type: 'spawn' }; break;
      default: throw new Error(`Unknown script command: ${type}`);
    }
    out.push({ tick, cmd });
  }
  return out.sort((a, b) => a.tick - b.tick);
}

function defaultConfig(seed: number): GameConfig {
  return {
    seed,
    blockSize: 20,
    gravity: 2,
    spawnIntervalMs: 100,
    maxCapacity: 8,
    desktopWidth: 800,
    desktopHeight: 400,
  };
}

function defaultWindows() {
  return [
    { id: 'w1', x: 80, y: 260, width: 220, height: 90, score: 0, combo: 0, blocks: [] },
    { id: 'w2', x: 380, y: 200, width: 200, height: 130, score: 0, combo: 0, blocks: [] },
    { id: 'w3', x: 640, y: 300, width: 120, height: 60, score: 0, combo: 0, blocks: [] },
  ];
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = defaultConfig(args.seed);
  const state = createGame(config);
  state.status = 'playing';
  state.windows = defaultWindows();
  const script = args.script ? parseScript(args.script) : [];
  let scriptIdx = 0;

  for (let i = 0; i < args.ticks; i++) {
    while (scriptIdx < script.length && script[scriptIdx]!.tick <= state.ticks + 1) {
      applyCommand(state, script[scriptIdx]!.cmd);
      scriptIdx++;
    }
    step(state, 16);
  }

  console.log(render(state, { width: args.width ?? 80, height: args.height ?? 28 }));
}

main();
