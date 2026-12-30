import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

export function findChromiumBin() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env.LocalAppData || '', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
        ]
      : ['google-chrome', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge'];

  if (process.platform === 'win32') {
    return candidates.find((p) => p && fs.existsSync(p)) || null;
  }

  const pathDirs = (process.env.PATH || '').split(path.delimiter);
  for (const bin of candidates) {
    for (const dir of pathDirs) {
      const full = path.join(dir, bin);
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

export function openDesktopWindow(url) {
  const browser = findChromiumBin();
  if (browser) {
    const args = [`--app=${url}`, '--window-size=1440,900', '--no-first-run'];
    const child = spawn(browser, args, { detached: true, stdio: 'ignore' });
    child.unref();
    return `app-window (${path.basename(browser)})`;
  }
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    return 'default-browser';
  }
  if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    return 'default-browser';
  }
  spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  return 'default-browser';
}
