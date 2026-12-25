import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import type { GameConfig, GameState, WindowCommand } from './types';

export interface ReplayCommand { tick: number; cmd: WindowCommand }

export interface Replay {
  version: 1;
  seed: number;
  config: GameConfig;
  commands: ReplayCommand[];
  ticks: number;
  score: number;
  createdAt: string;
}

export interface HighScoreEntry {
  seed: number;
  score: number;
  ticks: number;
  date: string;
}

export interface HighScoresFile {
  version: 1;
  scores: HighScoreEntry[];
}

export function recordReplay(state: GameState, commands: ReplayCommand[]): Replay {
  return {
    version: 1,
    seed: state.config.seed,
    config: { ...state.config },
    commands: commands.map((c) => ({ tick: c.tick, cmd: { ...c.cmd } })),
    ticks: state.ticks,
    score: state.score,
    createdAt: new Date().toISOString(),
  };
}

export function saveReplay(path: string, replay: Replay): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(replay, null, 2));
}

export function loadReplay(path: string): Replay {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  if (!raw || raw.version !== 1 || !Array.isArray(raw.commands)) {
    throw new Error('Invalid replay file');
  }
  return raw as Replay;
}

export function loadHighScores(path: string): HighScoresFile {
  if (!existsSync(path)) return { version: 1, scores: [] };
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  if (!raw || !Array.isArray(raw.scores)) return { version: 1, scores: [] };
  return { version: 1, scores: raw.scores };
}

export function saveHighScores(path: string, file: HighScoresFile): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(file, null, 2));
}

export function addHighScore(path: string, entry: HighScoreEntry, max = 10): HighScoresFile {
  const file = loadHighScores(path);
  file.scores.push(entry);
  file.scores.sort((a, b) => b.score - a.score);
  file.scores = file.scores.slice(0, max);
  saveHighScores(path, file);
  return file;
}
