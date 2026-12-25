/**
 * Electron overlay module (runs in the main process).
 *
 * Creates a transparent, click-through BrowserWindow that renders the falling
 * blocks and syncs geometry with real BrowserWindows. It never calls focus()
 * and uses setIgnoreMouseEvents(true) so it never steals focus or blocks clicks.
 */
import { BrowserWindow, screen } from 'electron';
import type { GameState } from '../../core/types';
import { reconcileLayout } from '../../core/layout';

export interface OverlayHandle {
  window: BrowserWindow;
  setBounds(rect: { x: number; y: number; width: number; height: number }): void;
  draw(state: GameState): void;
  destroy(): void;
}

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;overflow:hidden;background:transparent;}
  canvas{display:block;}
</style></head><body><canvas id="c"></canvas><script>
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  window.draw = function(state){
    canvas.width = state.config.desktopWidth;
    canvas.height = state.config.desktopHeight;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for (const w of state.windows) {
      ctx.strokeStyle = 'rgba(120,200,255,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.width, w.height);
      ctx.fillStyle = 'rgba(120,200,255,0.12)';
      ctx.fillRect(w.x, w.y, w.width, w.height);
    }
    for (const w of state.windows) {
      for (const b of w.blocks) {
        ctx.fillStyle = 'rgba(255,200,80,0.85)';
        ctx.fillRect(b.x, b.y, b.size, b.size);
      }
    }
    if (state.activeBlock) {
      const b = state.activeBlock;
      ctx.fillStyle = 'rgba(255,90,90,0.9)';
      ctx.fillRect(b.x, b.y, b.size, b.size);
    }
  };
</script></body></html>`;

export function createOverlay(opts: { width: number; height: number }): OverlayHandle {
  const win = new BrowserWindow({
    x: 0,
    y: 0,
    width: opts.width,
    height: opts.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreen: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.showInactive();

  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(HTML));

  return {
    window: win,
    setBounds(rect) {
      win.setBounds({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
    },
    draw(state) {
      if (win.isDestroyed()) return;
      const payload = JSON.stringify(state);
      win.webContents.executeJavaScript(`window.draw(${payload})`).catch(() => {});
    },
    destroy() {
      if (!win.isDestroyed()) win.destroy();
    },
  };
}

/** Sync engine windows with real BrowserWindows via the host.
 *  Auto-pauses the game when the desktop layout changes underneath it. */
export function syncWindowsFromHost(
  host: { getWindows(): { id: string; x: number; y: number; width: number; height: number }[] },
  state: GameState,
): boolean {
  return reconcileLayout(state, host.getWindows());
}

export function desktopSize(): { width: number; height: number } {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  return { width, height };
}
