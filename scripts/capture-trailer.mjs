import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'artifacts', 'trailer');
const DEFAULT_URL = 'http://localhost:3000/?trailer=1&record=1&autostart=1';
const CDP_PORT = 9222;

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function isUrlReachable(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isUrlReachable(url)) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(msg.error.message || 'CDP error'));
        } else {
          resolve(msg.result);
        }
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function main() {
  const browserExe = findBrowserExecutable();
  if (!browserExe) {
    console.error('No Chrome or Edge executable found. Set CHROME_PATH or install Chrome.');
    process.exit(1);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const targetUrl = process.argv[2] || DEFAULT_URL;
  const baseOrigin = new URL(targetUrl).origin;

  let viteProc = null;
  if (!(await isUrlReachable(baseOrigin))) {
    console.log(`[trailer] Starting Vite dev server at ${baseOrigin}...`);
    const viteBin = path.join(PROJECT_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
    viteProc = spawn(process.execPath, [viteBin, '--port=3000', '--host=127.0.0.1'], {
      cwd: PROJECT_ROOT,
      stdio: 'ignore',
      detached: false,
    });
    const ready = await waitForUrl(baseOrigin, 30000);
    if (!ready) {
      viteProc.kill();
      throw new Error(`Vite dev server did not become ready at ${baseOrigin}`);
    }
  } else {
    console.log(`[trailer] Reusing running server at ${baseOrigin}`);
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bibitopia-trailer-'));
  console.log(`[trailer] Launching browser: ${browserExe}`);

  const browserProc = spawn(
    browserExe,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      '--autoplay-policy=no-user-gesture-required',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      'about:blank',
    ],
    { stdio: 'ignore', detached: false },
  );

  try {
    const cdpReady = await waitForUrl(`http://127.0.0.1:${CDP_PORT}/json/list`, 15000);
    if (!cdpReady) {
      throw new Error(`Browser CDP did not open on port ${CDP_PORT}`);
    }

    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find a debuggable browser page target.');
    }

    const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send('Browser.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: OUTPUT_DIR,
      eventsEnabled: true,
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    console.log(`[trailer] Navigating to ${targetUrl}`);
    await cdp.send('Page.navigate', { url: targetUrl });

    console.log('[trailer] Recording 60s 3D trailer... (waiting up to 90s)');
    const deadline = Date.now() + 90000;
    let done = false;
    while (Date.now() < deadline) {
      const evalRes = await cdp.send('Runtime.evaluate', {
        expression:
          'JSON.stringify({ done: Boolean(window.__TRAILER_DONE__), err: window.__TRAILER_ERROR__ || null, size: window.__TRAILER_BLOB_SIZE__ || 0, file: window.__TRAILER_FILENAME__ || null })',
        returnByValue: true,
      });
      const status = JSON.parse(evalRes.result.value);
      if (status.err) {
        throw new Error(`In-browser recorder error: ${status.err}`);
      }
      if (status.done) {
        done = true;
        console.log(
          `[trailer] Recording finished! Blob size: ${(status.size / (1024 * 1024)).toFixed(2)} MB`,
        );
        break;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!done) {
      throw new Error('Timed out waiting for 60s trailer recording to complete.');
    }

    // Give Chrome a moment to flush the download file
    await new Promise((r) => setTimeout(r, 1500));
    cdp.close();

    const expectedFile = path.join(OUTPUT_DIR, 'bibitopia-td-trailer-60s.webm');
    if (fs.existsSync(expectedFile)) {
      const stat = fs.statSync(expectedFile);
      console.log(`[trailer] Saved: ${expectedFile} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
      console.log(
        `[trailer] Tip: Convert to MP4 (H.264) when ffmpeg is installed:\n  ffmpeg -i "${expectedFile}" -c:v libx264 -pix_fmt yuv420p "${expectedFile.replace(/\.webm$/, '.mp4')}"`,
      );
    } else {
      console.warn(`[trailer] Expected file not found at ${expectedFile}; check ${OUTPUT_DIR}`);
    }
  } finally {
    browserProc.kill();
    if (viteProc) viteProc.kill();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[trailer] Failed:', err);
  process.exit(1);
});
