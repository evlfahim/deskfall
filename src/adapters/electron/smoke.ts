/**
 * Headless Electron smoke script.
 * Verifies: overlay creation, click-through, geometry sync, and no-focus invariant.
 * Run with: npm run smoke:electron
 */
import { app, BrowserWindow } from 'electron';
import { createOverlay, syncWindowsFromHost, desktopSize } from './overlay';
import { ElectronWindowHost } from './host';
import { createGame, step } from '../../core';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error('SMOKE FAIL:', msg);
    app.exit(1);
  }
  console.log('ok:', msg);
}

app.whenReady().then(() => {
  try {
    const size = desktopSize();
    assert(size.width > 0 && size.height > 0, `desktop size ${size.width}x${size.height}`);

    const overlay = createOverlay({ width: size.width, height: size.height });
    assert(!overlay.window.isDestroyed(), 'overlay window created');
    assert(typeof overlay.window.setIgnoreMouseEvents === 'function', 'overlay click-through API available');
    assert(overlay.window.isFocused() === false, 'overlay never focused');

    // Create a real (hidden) window to act as a playfield window
    const real = new BrowserWindow({
      width: 300, height: 200, show: false, frame: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true },
    });
    const host = new ElectronWindowHost();
    host.register('test-window', real);

    const state = createGame({
      seed: 1, blockSize: 24, gravity: 0.5, spawnIntervalMs: 100,
      maxCapacity: 10, desktopWidth: size.width, desktopHeight: size.height,
    });
    state.status = 'playing';

    syncWindowsFromHost(host, state);
    assert(state.windows.length === 1, 'geometry synced from host');
    assert(state.windows[0]!.width === 300, 'synced width matches real window');

    // Run a few ticks
    for (let i = 0; i < 5; i++) step(state, 16);
    overlay.draw(state);
    assert(true, 'overlay draw executed without throwing');

    // Host setBounds round-trip
    host.setBounds('test-window', { x: 50, y: 60, width: 400, height: 250 });
    const synced = host.getWindows()[0]!;
    assert(synced.width === 400 && synced.height === 250, 'host setBounds round-trip');

    overlay.destroy();
    real.destroy();
    console.log('SMOKE PASS');
    app.exit(0);
  } catch (err) {
    console.error('SMOKE FAIL:', err);
    app.exit(1);
  }
});
