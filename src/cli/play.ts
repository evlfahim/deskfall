import { readFileSync } from 'node:fs';
import { createGame, step, applyCommand } from '../core/index';
import type { GameConfig, WindowCommand } from '../core/types';
import { render } from '../adapters/headless/renderer';

function fail(msg: string): never {
  console.error(`Error: ${msg}`);
  process.exit(2);
}

function numFlag(name: string, raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') fail(`Flag ${name} requires a value`);
  const n = Number(raw);
  if (!Number.isFinite(n)) fail(`Flag ${name} must be a number, got "${raw}"`);
  return n;
}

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
    if (a === '--seed') args.seed = numFlag('--seed', argv[++i]);
    else if (a === '--ticks') args.ticks = numFlag('--ticks', argv[++i]);
    else if (a === '--script') {
      const v = argv[++i];
      if (v === undefined) fail('Flag --script requires a value');
      args.script = v;
    } else if (a === '--width') args.width = numFlag('--width', argv[++i]);
    else if (a === '--height') args.height = numFlag('--height', argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('Usage: play --seed N --ticks N [--script file] [--width N] [--height N]');
      process.exit(0);
    } else {
      fail(`Unknown flag: ${a}`);
    }
  }
  if (!Number.isInteger(args.ticks) || args.ticks < 0) fail(`--ticks must be a non-negative integer, got ${args.ticks}`);
  if (args.width !== undefined && (!Number.isInteger(args.width) || args.width < 1)) fail(`--width must be a positive integer, got ${args.width}`);
  if (args.height !== undefined && (!Number.isInteger(args.height) || args.height < 1)) fail(`--height must be a positive integer, got ${args.height}`);
  return args;
}

interface ScriptLine { tick: number; cmd: WindowCommand }

function numKv(kv: Record<string, string>, key: string, lineNo: number, required = false): number | undefined {
  const raw = kv[key];
  if (raw === undefined) {
    if (required) throw new ScriptError(`Script line ${lineNo}: missing required "${key}=" value`);
    return undefined;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new ScriptError(`Script line ${lineNo}: "${key}" must be a number, got "${raw}"`);
  return n;
}

function parseScript(path: string): ScriptLine[] {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (err) {
    fail(`Cannot read script file "${path}": ${(err as Error).message}`);
  }
  try {
    return parseScriptText(text, path);
  } catch (err) {
    if (err instanceof ScriptError) throw err;
    fail(`Invalid script "${path}": ${(err as Error).message}`);
  }
}

class ScriptError extends Error {}

function parseScriptText(text: string, path: string): ScriptLine[] {
  const fail = (msg: string): never => { throw new ScriptError(msg); };
  const lines = text.split(/\r?\n/);
  const out: ScriptLine[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const line = lines[idx]!.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const tick = Number(parts[0]);
    if (!Number.isFinite(tick)) throw new ScriptError(`Script line ${lineNo}: tick must be a number, got "${parts[0]}"`);
    if (!Number.isInteger(tick) || tick < 0) throw new ScriptError(`Script line ${lineNo}: tick must be a non-negative integer, got "${parts[0]}"`);
    const type = parts[1];
    if (!type) throw new ScriptError(`Script line ${lineNo}: missing command`);
    const kv: Record<string, string> = {};
    for (const p of parts.slice(2)) {
      const eq = p.indexOf('=');
      if (eq > 0) kv[p.slice(0, eq)] = p.slice(eq + 1);
      else kv[p] = 'true';
    }
    const windowId = kv['windowId'] ?? kv['id'];
    let cmd: WindowCommand;
    switch (type) {
      case 'move': {
        if (!windowId) throw new ScriptError(`Script line ${lineNo}: move requires windowId=`);
        cmd = { type: 'move', windowId, dx: numKv(kv, 'dx', lineNo, true)!, dy: numKv(kv, 'dy', lineNo, true)! };
        break;
      }
      case 'resize': {
        if (!windowId) throw new ScriptError(`Script line ${lineNo}: resize requires windowId=`);
        const width = numKv(kv, 'width', lineNo);
        const height = numKv(kv, 'height', lineNo);
        if (width === undefined && height === undefined) throw new ScriptError(`Script line ${lineNo}: resize requires width= and/or height=`);
        cmd = { type: 'resize', windowId, width, height };
        break;
      }
      case 'rotate': {
        if (!windowId) throw new ScriptError(`Script line ${lineNo}: rotate requires windowId=`);
        cmd = { type: 'rotate', windowId, angle: numKv(kv, 'angle', lineNo, true)! };
        break;
      }
      case 'pause': cmd = { type: 'pause' }; break;
      case 'resume': cmd = { type: 'resume' }; break;
      case 'slam': {
        if (!windowId) throw new ScriptError(`Script line ${lineNo}: slam requires windowId=`);
        cmd = { type: 'slam', windowId };
        break;
      }
      case 'spawn': cmd = { type: 'spawn' }; break;
      default: throw new ScriptError(`Script line ${lineNo}: unknown command "${type}"`);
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
  try {
    run();
  } catch (err) {
    if (err instanceof ScriptError) fail(err.message);
    fail(`Unexpected error: ${(err as Error).message}`);
  }
}

function run() {
  const args = parseArgs(process.argv.slice(2));
  const config = defaultConfig(args.seed);
  const state = createGame(config);
  state.status = 'playing';
  state.windows = defaultWindows();
  const script = args.script ? parseScript(args.script) : [];
  const knownIds = new Set(state.windows.map((w) => w.id));
  for (const line of script) {
    const wid = (line.cmd as { windowId?: string }).windowId;
    if (wid !== undefined && !knownIds.has(wid)) {
      fail(`Script references unknown window "${wid}" (known: ${[...knownIds].join(', ')})`);
    }
  }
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
