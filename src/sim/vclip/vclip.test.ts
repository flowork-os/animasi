import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePcmForVClip,
  buildDefaultVClipStoryboard,
  buildSyntheticBeatGrid,
  DEFAULT_BOY_STYLE,
  DEFAULT_GIRL_STYLE,
  evaluateBeatPulse,
  evaluateVClipFrameState,
  findActiveLyricLine,
  findBestChorusWindow,
  parseVClipLyrics,
  type VClipProjectConfig,
} from './index.ts';

test('parseVClipLyrics parses LRC, SRT, and plain text lyrics cleanly', () => {
  const lrc = parseVClipLyrics('[00:05.00] Baris pertama\n[00:11.50] Baris kedua', 60);
  assert.equal(lrc.length, 2);
  assert.equal(lrc[0].startSec, 5);
  assert.equal(lrc[0].text, 'Baris pertama');
  assert.ok(lrc[0].endSec < lrc[1].startSec);

  const srt = parseVClipLyrics(
    '1\n00:00:02,000 --> 00:00:06,500\nHalo malam\n\n2\n00:00:07,000 --> 00:00:12,000\nSampai pagi',
    60,
  );
  assert.equal(srt.length, 2);
  assert.equal(srt[0].startSec, 2);
  assert.equal(srt[1].text, 'Sampai pagi');

  const plain = parseVClipLyrics('Satu\nDua\nTiga\nEmpat', 80);
  assert.equal(plain.length, 4);
  assert.ok(plain[0].startSec > 0 && plain[3].endSec <= 80);

  const mid = findActiveLyricLine(plain, (plain[1].startSec + plain[1].endSec) / 2);
  assert.equal(mid?.text, 'Dua');
  assert.ok((mid?.alpha ?? 0) > 0.9);
});

test('analyzePcmForVClip estimates BPM, detects beats, and finds strongest chorus window', () => {
  const sr = 8000;
  const dur = 60;
  const samples = new Float32Array(sr * dur);
  // Build a 120 BPM pulse (every 0.5s), louder between 30s..50s (chorus)
  for (let i = 0; i < samples.length; i++) {
    const t = i / sr;
    const phase = t % 0.5;
    const amp = t >= 30 && t <= 50 ? 0.95 : 0.35;
    const kick = phase < 0.04 ? Math.sin(phase * Math.PI * 100) * amp : 0;
    samples[i] = kick;
  }
  const analysis = analyzePcmForVClip(samples, sr);
  assert.equal(analysis.durationSec, 60);
  assert.ok(analysis.bpm >= 110 && analysis.bpm <= 130, `expected ~120 BPM, got ${analysis.bpm}`);
  assert.ok(analysis.beatTimesSec.length >= 40);
  assert.ok(analysis.peakChorusStartSec >= 10 && analysis.peakChorusStartSec <= 35);

  const win = findBestChorusWindow([0.1, 0.2, 0.2, 0.9, 0.95, 0.9, 0.2, 0.1], 8, 3);
  assert.equal(win.startSec, 3);
});

test('buildDefaultVClipStoryboard adapts actions for solo vs duo and evaluateVClipFrameState tracks beat/fade/title', () => {
  const segsSolo = buildDefaultVClipStoryboard(120, 'galau_hujan', 'girl');
  assert.ok(segsSolo.length >= 3);
  assert.equal(segsSolo[0].startSec, 0);
  assert.equal(segsSolo[segsSolo.length - 1].endSec, 120);
  assert.ok(segsSolo.every((s) => s.action !== 'duo_walk' && s.action !== 'duo_apart'));

  const segsDuo = buildDefaultVClipStoryboard(120, 'senja_nostalgia', 'duo');
  assert.ok(segsDuo.some((s) => s.action === 'duo_walk' || s.action === 'duo_apart'));

  const cfg: VClipProjectConfig = {
    title: 'Senja Terakhir',
    artist: 'Studio MV',
    moodId: 'galau_hujan',
    cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE,
    boyStyle: DEFAULT_BOY_STYLE,
    carColor: '#374151',
    letterbox: true,
    lyricPosition: 'bottom_center',
    showTitleCard: true,
    lyrics: parseVClipLyrics('Malam turun pelan', 120),
    segments: segsSolo,
    durationSec: 120,
    bpm: 90,
    beatTimesSec: buildSyntheticBeatGrid(120, 90),
  };

  const introState = evaluateVClipFrameState(cfg, 2.0);
  assert.ok(introState.titleCardAlpha > 0.8);
  assert.ok(evaluateBeatPulse([0, 0.5, 1.0], 0.52) > 0.8);
  assert.equal(introState.segment.index, 1);
});
