import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createDesktopServer,
  getMimeType,
  parseByteRange,
  resolveSafeSubpath,
} from './desktop-server.mjs';

test('getMimeType maps audio, 3D, and web assets accurately', () => {
  assert.equal(getMimeType('song.mp3'), 'audio/mpeg');
  assert.equal(getMimeType('track.WAV'), 'audio/wav');
  assert.equal(getMimeType('model.glb'), 'model/gltf-binary');
  assert.equal(getMimeType('app.mjs'), 'application/javascript; charset=utf-8');
  assert.equal(getMimeType('unknown.xyz'), 'application/octet-stream');
});

test('resolveSafeSubpath prevents directory traversal outside base directory', () => {
  const base = path.resolve('/tmp/flow-test-root');
  assert.equal(resolveSafeSubpath(base, '/music/song.mp3'), path.join(base, 'music/song.mp3'));
  assert.equal(resolveSafeSubpath(base, '/../../etc/passwd'), null);
  assert.equal(resolveSafeSubpath(base, '/%2e%2e/secret.txt'), null);
  assert.equal(resolveSafeSubpath(base, '/bad%E0%A4%A'), null);
});

test('parseByteRange parses normal, open-ended, and suffix ranges', () => {
  assert.deepEqual(parseByteRange('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseByteRange('bytes=50-', 100), { start: 50, end: 99 });
  assert.deepEqual(parseByteRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.equal(parseByteRange('bytes=120-150', 100), null);
  assert.equal(parseByteRange('invalid', 100), null);
});

test('createDesktopServer serves live /music/index.json, audio ranges, and SPA fallback', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-desktop-'));
  try {
    fs.mkdirSync(path.join(tmp, 'dist'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public/music'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public/plugins/objects'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public/plugins/maps'), { recursive: true });

    fs.writeFileSync(path.join(tmp, 'dist/index.html'), '<!doctype html><title>FLOW</title>');
    fs.writeFileSync(path.join(tmp, 'public/music/Test Beat.mp3'), '0123456789ABCDEF');

    const server = createDesktopServer({ rootDir: tmp });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const idxRes = await fetch(`${baseUrl}/music/index.json`);
      assert.equal(idxRes.status, 200);
      const idxJson = await idxRes.json();
      assert.equal(idxJson.tracks.length, 1);
      assert.equal(idxJson.tracks[0].file, 'Test Beat.mp3');

      const rangeRes = await fetch(`${baseUrl}${idxJson.tracks[0].url}`, {
        headers: { Range: 'bytes=0-3' },
      });
      assert.equal(rangeRes.status, 206);
      assert.equal(await rangeRes.text(), '0123');

      const spaRes = await fetch(`${baseUrl}/operator`);
      assert.equal(spaRes.status, 200);
      assert.match(await spaRes.text(), /FLOW/);

      const rawTravStatus = await new Promise((resolve, reject) => {
        import('node:http').then(({ default: http }) => {
          const req = http.request(
            { host: '127.0.0.1', port: addr.port, path: '/music/%2e%2e/%2e%2e/etc/passwd' },
            (res) => {
              res.resume();
              resolve(res.statusCode);
            },
          );
          req.on('error', reject);
          req.end();
        }, reject);
      });
      assert.equal(rawTravStatus, 404);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
