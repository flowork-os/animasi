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

import {
  VCLIP_ACTIONS_PLUGINS,
  VCLIP_CAMERAS_PLUGINS,
  VCLIP_CHARACTERS_PLUGINS,
  VCLIP_HATS_PLUGINS,
  VCLIP_OUTFITS_PLUGINS,
  VCLIP_PROPS_PLUGINS,
  VCLIP_SHOES_PLUGINS,
  VCLIP_STAGES_PLUGINS,
  VCLIP_VEHICLES_PLUGINS,
  VCLIP_WEATHER_PLUGINS,
} from '../../vclip/registry.generated.ts';

test('VClip plugin registry exposes all 10 categories with valid unique IDs and customization defaults', () => {
  const groups = [
    VCLIP_CHARACTERS_PLUGINS,
    VCLIP_OUTFITS_PLUGINS,
    VCLIP_HATS_PLUGINS,
    VCLIP_SHOES_PLUGINS,
    VCLIP_PROPS_PLUGINS,
    VCLIP_VEHICLES_PLUGINS,
    VCLIP_ACTIONS_PLUGINS,
    VCLIP_STAGES_PLUGINS,
    VCLIP_WEATHER_PLUGINS,
    VCLIP_CAMERAS_PLUGINS,
  ];
  for (const list of groups) {
    assert.ok(list.length >= 2, 'each plugin category must have >= 2 plugins');
    const ids = new Set(list.map((p) => p.id));
    assert.equal(ids.size, list.length, 'plugin ids must be unique within category');
    for (const item of list) {
      assert.equal(item.schemaVersion, 1);
      assert.ok(item.label.trim().length > 0);
    }
  }
  assert.equal(VCLIP_OUTFITS_PLUGINS.length, 10);
  assert.equal(VCLIP_HATS_PLUGINS.length, 5);
  assert.equal(VCLIP_SHOES_PLUGINS.length, 8);
  assert.equal(VCLIP_VEHICLES_PLUGINS.length, 11);
  assert.equal(VCLIP_STAGES_PLUGINS.length, 10);
  assert.equal(VCLIP_ACTIONS_PLUGINS.length, 168);
  assert.ok(DEFAULT_GIRL_STYLE.outfitId && DEFAULT_GIRL_STYLE.hatId && DEFAULT_GIRL_STYLE.shoeId);
  assert.ok(DEFAULT_BOY_STYLE.outfitId && DEFAULT_BOY_STYLE.hatId && DEFAULT_BOY_STYLE.shoeId);
});

import {
  evaluateSponsorEndSlateAlpha,
  evaluateSponsorLowerThirdAlpha,
  getVClipBannerSpec,
  getVClipDiegeticAdTint,
  pickBestSponsorDeckCandidates,
  pickVClipBannerForSession,
  resolveVClipEligibleCampaigns,
} from './sponsor.ts';
import { createDefaultAdItem, DEFAULT_AD_BILLBOARDS_CONFIG } from '../adBillboards.ts';

test('VClip sponsor resolution enforces exclusivity lock, vclip targeting, and default fallback', () => {
  const bSpec = getVClipBannerSpec('billboard', 3.4);
  assert.equal(bSpec.widthPx, 1280);
  assert.equal(bSpec.heightPx, 576);
  assert.ok(Math.abs(bSpec.widthM / bSpec.heightM - 12.0 / 5.4) < 0.001);
  const vSpec = getVClipBannerSpec('videotron', 3.4);
  assert.equal(vSpec.widthPx, 1280);
  assert.equal(vSpec.heightPx, 640);
  assert.ok(Math.abs(vSpec.widthM / vSpec.heightM - 13.6 / 6.8) < 0.001);
  assert.equal(getVClipBannerSpec('totem', 3.4).effectiveStyle, 'billboard');

  const emptyRes = resolveVClipEligibleCampaigns(
    { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] },
    { enabled: true, exclusiveCampaignId: '', showLowerThird: true, showEndSlate: true },
  );
  assert.equal(emptyRes.isFallback, true);
  assert.equal(emptyRes.primary.id, 'flowork_default_ad_slot');

  const c1 = createDefaultAdItem('text', { id: 'a1', campaignId: 'brand_a', text: 'Brand A', targetModes: ['vclip'] });
  const c2 = createDefaultAdItem('text', { id: 'b1', campaignId: 'brand_b', text: 'Brand B', targetModes: ['colors'] });
  const c3 = createDefaultAdItem('text', { id: 'c1', campaignId: 'brand_c', text: 'Brand C' });

  const openRes = resolveVClipEligibleCampaigns({ enabled: true, items: [c1, c2, c3] }, { enabled: true });
  assert.equal(openRes.isFallback, false);
  assert.deepEqual(openRes.items.map((x) => x.id), ['a1', 'c1']);

  // Single banner rotates per session (segmentIndex) and wraps smoothly
  assert.equal(pickVClipBannerForSession(openRes.items, 1, 0).id, 'a1');
  assert.equal(pickVClipBannerForSession(openRes.items, 2, 0).id, 'c1');
  assert.equal(pickVClipBannerForSession(openRes.items, 3, 0).id, 'a1');
  assert.equal(pickVClipBannerForSession(openRes.items, 1, 1).id, 'c1');
  assert.equal(pickVClipBannerForSession([], 1, 0).id, 'flowork_default_ad_slot');

  const lockedRes = resolveVClipEligibleCampaigns(
    { enabled: true, items: [c1, c2, c3] },
    { enabled: true, exclusiveCampaignId: 'brand_c' },
  );
  assert.equal(lockedRes.isExclusive, true);
  assert.equal(lockedRes.items.length, 1);
  assert.equal(lockedRes.primary.campaignId, 'brand_c');
  assert.equal(pickVClipBannerForSession(lockedRes.items, 1, 7).id, 'c1');
  assert.equal(pickVClipBannerForSession(lockedRes.items, 4, 7).id, 'c1');

  assert.ok(getVClipDiegeticAdTint('cyber_neon').emissiveIntensity > getVClipDiegeticAdTint('clean_daylight').emissiveIntensity);
  assert.equal(evaluateSponsorLowerThirdAlpha(2.0, 120, true), 0); // clear of title card
  assert.ok(evaluateSponsorLowerThirdAlpha(8.0, 120, true) > 0.9);
  assert.ok(evaluateSponsorEndSlateAlpha(117.5, 120, true) > 0.9);
  assert.equal(evaluateSponsorEndSlateAlpha(117.5, 120, false), 0);

  const deck = pickBestSponsorDeckCandidates([
    { timeSec: 4, coverageRatio: 0.4, surfaceId: 's1', campaignId: 'a', label: 'A' },
    { timeSec: 10, coverageRatio: 0.85, surfaceId: 's1', campaignId: 'a', label: 'A' },
    { timeSec: 11, coverageRatio: 0.8, surfaceId: 's2', campaignId: 'a', label: 'A' },
    { timeSec: 20, coverageRatio: 0.78, surfaceId: 's3', campaignId: 'a', label: 'A' },
    { timeSec: 32, coverageRatio: 0.92, surfaceId: 's4', campaignId: 'a', label: 'A' },
  ], 3, 3.0);
  assert.deepEqual(deck.map((d) => d.timeSec), [10, 20, 32]);
});

import {
  getVClipSetpieceMeta,
  isAirborneCameoEntity,
  pickNearbyWorldAdSlots,
  pickWorldLaneOrigin,
  VCLIP_CAMEO_ENTITY_IDS,
  VCLIP_REAL_VEHICLE_IDS,
  VCLIP_SETPIECE_OPTIONS,
} from './worldCatalog.ts';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import { ENTITY_MANIFESTS } from '../../entities/registry.generated.ts';

test('VC-10 world catalog validates 31 real maps, real entities, setpieces, and lane origin picker', () => {
  assert.equal(MAP_IDS.length, 31);
  assert.equal(VCLIP_SETPIECE_OPTIONS.length, 15);
  const setpieceIds = new Set(VCLIP_SETPIECE_OPTIONS.map((s) => s.id));
  assert.equal(setpieceIds.size, 15);
  assert.equal(getVClipSetpieceMeta('train_sunset').isInterior, true);
  assert.equal(getVClipSetpieceMeta('rooftop_rain').allowOutdoorWeather, true);
  assert.equal(getVClipSetpieceMeta('none').isInterior, false);

  for (const id of VCLIP_REAL_VEHICLE_IDS) {
    assert.ok(ENTITY_MANIFESTS[id], `missing real vehicle entity: ${id}`);
  }
  for (const id of VCLIP_CAMEO_ENTITY_IDS) {
    assert.ok(ENTITY_MANIFESTS[id], `missing cameo entity: ${id}`);
  }
  assert.equal(isAirborneCameoEntity('helicopter'), true);
  assert.equal(isAirborneCameoEntity('cat'), false);

  const origin = pickWorldLaneOrigin({
    schemaVersion: 1,
    mapId: 'lembah_sakura',
    lanes: [{
      id: 'l1', label: 'Main', widthM: 9, kind: 'loop',
      points: [{ x: 0, z: 20 }, { x: 0, z: -20 }],
      modes: ['free'], pair16x9SlotId: 's1', pair9x16SlotId: 's2',
    }],
  });
  assert.equal(origin.x, 0);
  assert.ok(origin.z < 20 && origin.z > 0);
  assert.ok(Math.abs(Math.abs(origin.headingRotY) - Math.PI) < 0.05);

  const nearby = pickNearbyWorldAdSlots({
    schemaVersion: 1,
    mapId: 'lembah_sakura',
    brandingExclusionZones: [],
    slots: [
      { id: 'far', format: '16:9', kind: 'side', style: 'billboard', x: 200, z: 200, headingRotY: 0, inwardTiltRad: 0, groundOffsetY: 0, maxScale: 1, clearanceRadius: 4, protected: true, modes: ['free'] },
      { id: 'near', format: '16:9', kind: 'side', style: 'videotron', x: 10, z: 10, headingRotY: 1, inwardTiltRad: 0, groundOffsetY: 0, maxScale: 1, clearanceRadius: 4, protected: true, modes: ['free'] },
    ],
  }, origin, 90, 4);
  assert.equal(nearby.length, 1);
  assert.equal(nearby[0].id, 'near');
});

import {
  buildUniqueDirectorSettings,
  buildVClipFingerprint,
  computeVClipUniquenessScore,
  evaluateDirectorFrame,
  hashSongSeed,
} from './director.ts';

test('VClip director produces deterministic seeded styles, multi-cam cuts, flashbacks, micro-events, and uniqueness score', () => {
  const s1 = hashSongSeed('Lagu Pertama');
  const s2 = hashSongSeed('Lagu Kedua');
  assert.notEqual(s1, s2);
  assert.deepEqual(buildUniqueDirectorSettings(s1), buildUniqueDirectorSettings(s1));

  const segs = buildDefaultVClipStoryboard(100, 'galau_hujan', 'girl');
  const cfg: VClipProjectConfig = {
    title: 'Lagu Pertama', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: [], segments: segs, durationSec: 100, bpm: 90, beatTimesSec: buildSyntheticBeatGrid(100, 90),
    director: { ...buildUniqueDirectorSettings(s1), chaosMode4s: false, flashbackEnabled: true, flashbackSetpieceId: 'night_cafe', multiCamCuts: true, microEventsEnabled: true },
  };

  const dIntro = evaluateDirectorFrame(cfg, evaluateVClipFrameState(cfg, 2));
  const dLate = evaluateDirectorFrame(cfg, evaluateVClipFrameState(cfg, 88));
  assert.ok(dLate.timeOfDayFactor01 > dIntro.timeOfDayFactor01);
  assert.notEqual(dLate.sunAzimuthRad, dIntro.sunAzimuthRad);
  assert.match(dIntro.licensePlateCode, /^[A-Z]{2}-\d{4}$/);

  const dFb = evaluateDirectorFrame(cfg, evaluateVClipFrameState(cfg, 62));
  assert.equal(dFb.isFlashback, true);
  assert.equal(dFb.effectiveSetpieceId, 'night_cafe');
  assert.ok(dFb.flashbackAlpha > 0.5);

  const dCut1 = evaluateDirectorFrame(cfg, evaluateVClipFrameState(cfg, 1));
  const dCut2 = evaluateDirectorFrame(cfg, evaluateVClipFrameState(cfg, 7));
  assert.notEqual(dCut1.activeCamera, dCut2.activeCamera);

  const fp = buildVClipFingerprint(cfg);
  const dup = computeVClipUniquenessScore(cfg, [fp]);
  const fresh = computeVClipUniquenessScore(cfg, ['kota_cyberpunk|train_sunset|cyber_neon|supercar_svj|hoodie|vhs_90s|jp_vertical|shutter_flash|plaid|wooden_pier']);
  assert.ok(fresh.percent > dup.percent);
});

import {
  appendFingerprintHistory,
  createFingerprintRecord,
  evaluatePreExportQc,
  normalizeFingerprintHistory,
  rollUniqueDirectorForQc,
} from './fingerprintHistory.ts';

test('VC-11 fingerprint history dedupes, caps, evaluates Pre-Export QC levels, and rolls higher uniqueness', () => {
  const segs = buildDefaultVClipStoryboard(90, 'galau_hujan', 'girl');
  const cfg: VClipProjectConfig = {
    title: 'Hujan Pertama', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: [], segments: segs, durationSec: 90, bpm: 84, beatTimesSec: buildSyntheticBeatGrid(90, 84),
    director: buildUniqueDirectorSettings(hashSongSeed('Hujan Pertama')),
  };

  assert.equal(evaluatePreExportQc(cfg, []).level, 'pass');
  assert.deepEqual(normalizeFingerprintHistory('bad-json'), []);

  const rec1 = createFingerprintRecord(cfg, [], '2026-12-31T10:00:00.000Z');
  const hist1 = appendFingerprintHistory([], rec1, 2);
  assert.equal(hist1.length, 1);

  const dupQc = evaluatePreExportQc(cfg, hist1);
  assert.equal(dupQc.level, 'risk');
  assert.equal(dupQc.exactMatchTitle, 'Hujan Pertama');

  const rec1Updated = createFingerprintRecord(cfg, hist1, '2026-12-31T11:00:00.000Z');
  const histDedup = appendFingerprintHistory(hist1, rec1Updated, 2);
  assert.equal(histDedup.length, 1);
  assert.equal(histDedup[0].createdAtIso, '2026-12-31T11:00:00.000Z');

  const histCapped = appendFingerprintHistory(
    appendFingerprintHistory(histDedup, { ...rec1, id: 'r2', fingerprint: 'b|b|b|b|b|b|b|b|b|b' }, 2),
    { ...rec1, id: 'r3', fingerprint: 'c|c|c|c|c|c|c|c|c|c' },
    2,
  );
  assert.equal(histCapped.length, 2);

  const rolledDir = rollUniqueDirectorForQc(cfg, hist1, 99991);
  const rolledQc = evaluatePreExportQc({ ...cfg, director: rolledDir }, hist1);
  assert.ok(rolledQc.uniquenessPercent > dupQc.uniquenessPercent);
});

import {
  buildBatchProjectConfig,
  classifyVClipBatchFile,
  createVClipBatchEntries,
  formatSongTitleFromFile,
  normalizePairStem,
  pairVClipBatchFiles,
  summarizeVClipBatch,
  updateVClipBatchEntry,
} from './batchAdapter.ts';

test('VC-12 batch adapter pairs audio/lyric files, tracks queue summaries, and builds unique seeded configs', () => {
  assert.equal(classifyVClipBatchFile('senja_di_kota.mp3'), 'audio');
  assert.equal(classifyVClipBatchFile('senja_di_kota_lirik.lrc'), 'lyric');
  assert.equal(classifyVClipBatchFile('notes.pdf'), null);

  assert.equal(normalizePairStem('Senja_Di_Kota_Lirik.lrc'), 'senja di kota');
  assert.equal(normalizePairStem('Senja-Di-Kota.MP3'), 'senja di kota');
  assert.equal(formatSongTitleFromFile('hujan_malam_v2.wav'), 'Hujan Malam V2');

  const pairs = pairVClipBatchFiles(
    [
      { name: 'senja_di_kota.mp3', kind: 'audio' },
      { name: 'senja_di_kota_lirik.lrc', kind: 'lyric' },
      { name: 'hujan_malam.wav', kind: 'audio' },
      { name: 'orphan.srt', kind: 'lyric' },
    ],
    'both',
  );
  assert.equal(pairs.length, 2);
  assert.equal(pairs[0].title, 'Senja Di Kota');
  assert.equal(pairs[0].lyricName, 'senja_di_kota_lirik.lrc');
  assert.deepEqual(pairs[0].outputs, ['full_16x9', 'chorus_9x16']);
  assert.equal(pairs[1].title, 'Hujan Malam');
  assert.equal(pairs[1].lyricName, null);
  assert.notEqual(pairs[0].seed, pairs[1].seed);

  const shortsOnly = pairVClipBatchFiles([{ name: 'demo.mp3', kind: 'audio' }], 'chorus_9x16');
  assert.deepEqual(shortsOnly[0].outputs, ['chorus_9x16']);

  let entries = createVClipBatchEntries(pairs);
  assert.deepEqual(summarizeVClipBatch(entries), { total: 2, pending: 2, active: 0, done: 0, failed: 0, cancelled: 0 });
  entries = updateVClipBatchEntry(entries, pairs[0].id, { status: 'active', progressPercent: 45 });
  entries = updateVClipBatchEntry(entries, pairs[1].id, { status: 'done', progressPercent: 100 });
  assert.deepEqual(summarizeVClipBatch(entries), { total: 2, pending: 0, active: 1, done: 1, failed: 0, cancelled: 0 });

  const template: VClipProjectConfig = {
    title: 'Template', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: [], segments: buildDefaultVClipStoryboard(60, 'galau_hujan', 'girl'),
    durationSec: 60, bpm: 90, beatTimesSec: buildSyntheticBeatGrid(60, 90),
  };
  const analysis = {
    durationSec: 75,
    bpm: 112,
    beatTimesSec: buildSyntheticBeatGrid(75, 112),
    energyCurve: Array.from({ length: 75 }, (_, i) => (i >= 25 && i <= 55 ? 0.9 : 0.35)),
    peakChorusStartSec: 25,
    peakChorusEndSec: 55,
  };
  const c1 = buildBatchProjectConfig(template, pairs[0], '[00:04.00] Baris uji batch', analysis);
  const c2 = buildBatchProjectConfig(template, pairs[1], '', analysis);
  assert.equal(c1.title, 'Senja Di Kota');
  assert.equal(c1.durationSec, 75);
  assert.equal(c1.bpm, 112);
  assert.equal(c1.lyrics.length, 1);
  assert.equal(c1.director?.seed, pairs[0].seed);
  assert.equal(c2.director?.seed, pairs[1].seed);
  assert.notEqual(c1.director?.seed, c2.director?.seed);
});

import {
  CHAOS_CUT_CHOICES,
  getVClipVisualFilterCss,
  resolveChaosCutWindow,
  resolveVClipChaosSlot,
} from './chaosDirector.ts';

test('variable 4/8/12/16/20/24s chaos director switches maps across all 25 real maps, actions, colors, and varied cameras', () => {
  const segs = buildDefaultVClipStoryboard(120, 'galau_hujan', 'girl');
  const cfg: VClipProjectConfig = {
    title: 'Chaos Test', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: [], segments: segs, durationSec: 120, bpm: 120, beatTimesSec: buildSyntheticBeatGrid(120, 120),
    director: { ...buildUniqueDirectorSettings(777123), chaosMode4s: true, chaosIntervalSec: 4 },
  };

  assert.equal(resolveVClipChaosSlot({ ...cfg, director: { ...cfg.director!, chaosMode4s: false } }, 5), null);
  assert.deepEqual(resolveVClipChaosSlot(cfg, 4.5), resolveVClipChaosSlot(cfg, 4.5));

  // Verify consecutive slot cuts are random non-repeating multiples of 4s in [4, 8, 12, 16, 20, 24]
  const slots: ReturnType<typeof resolveVClipChaosSlot>[] = [];
  const durations = new Set<number>();
  let cursor = 0.5;
  for (let i = 0; i < 25; i++) {
    const win = resolveChaosCutWindow(777123, cursor);
    assert.ok(CHAOS_CUT_CHOICES.includes(win.intervalSec), `unexpected cut duration: ${win.intervalSec}`);
    assert.equal(win.intervalSec % 4, 0);
    if (i > 0) assert.notEqual(win.intervalSec, slots[i - 1]!.intervalSec, 'cut duration must not repeat back-to-back');
    durations.add(win.intervalSec);
    const slot = resolveVClipChaosSlot(cfg, cursor)!;
    slots.push(slot);
    cursor = win.slotEndSec + 0.5;
  }
  assert.ok(durations.size >= 4, `expected varied multiples of 4s, got ${durations.size}`);

  for (let i = 1; i < 6; i++) {
    assert.notEqual(slots[i]!.action, slots[i - 1]!.action);
    assert.notEqual(slots[i]!.colorGrade, slots[i - 1]!.colorGrade);
    assert.notEqual(slots[i]!.carColor, slots[i - 1]!.carColor);
    assert.notEqual(slots[i]!.camera, slots[i - 1]!.camera);
    assert.notEqual(slots[i]!.mapId, slots[i - 1]!.mapId);
  }

  // Cut fade starts gently at boundary (> 0.25) and settles to 0 mid-slot
  const w0 = resolveChaosCutWindow(777123, 0.1);
  assert.ok(resolveVClipChaosSlot(cfg, w0.slotEndSec + 0.02)!.cutFlash01 > 0.25);
  assert.equal(resolveVClipChaosSlot(cfg, w0.slotEndSec + 1.5)!.cutFlash01, 0);

  // Shuffle bag across 25 slots covers many distinct real world maps
  const seenWorldMaps = new Set<string>();
  for (const slot of slots) if (slot!.worldMapId) seenWorldMaps.add(slot!.worldMapId);
  assert.ok(seenWorldMaps.size >= 14, `expected wide coverage across 25 real maps, got ${seenWorldMaps.size}`);

  const fStart = evaluateVClipFrameState(cfg, w0.slotStartSec + 0.5);
  const fNext = evaluateVClipFrameState(cfg, w0.slotEndSec + 0.5);
  assert.notEqual(fStart.segment.colorGrade, fNext.segment.colorGrade);
  assert.notEqual(fStart.segment.action, fNext.segment.action);

  // Shared filter string varies across grades while keeping vivid grades colorful
  assert.notEqual(getVClipVisualFilterCss('cinematic_clean', 'warm_sunset'), getVClipVisualFilterCss('cinematic_clean', 'cyber_neon'));
  assert.equal(getVClipVisualFilterCss('cinematic_clean', 'monochrome_film'), 'grayscale(1) contrast(1.24)');
  assert.equal(getVClipVisualFilterCss('noir_film', 'sad_rain_blue'), 'grayscale(1) contrast(1.24)');
  assert.equal(getVClipVisualFilterCss('noir_film', 'warm_sunset'), 'saturate(1.26) contrast(1.06) sepia(0.14)');

  // Waypoint origin picker rotates positions across lanes.json
  const oA = pickWorldLaneOrigin({ schemaVersion: 1, mapId: 'darat', lanes: [{ id: 'a', label: 'A', widthM: 8, kind: 'loop', points: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 20, z: 20 }], modes: ['free'], pair16x9SlotId: 'x', pair9x16SlotId: 'y' }] }, 0);
  const oB = pickWorldLaneOrigin({ schemaVersion: 1, mapId: 'darat', lanes: [{ id: 'a', label: 'A', widthM: 8, kind: 'loop', points: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 20, z: 20 }], modes: ['free'], pair16x9SlotId: 'x', pair9x16SlotId: 'y' }] }, 1);
  assert.notEqual(oA.x, oB.x);
});

import {
  buildVisualizerBars,
  computeKineticWordProgress,
  computeMultiBandCurves,
  sampleAudioBands,
} from './audioBands.ts';

test('VC-13 multi-band audio analysis separates bass/mid/treble, drives kinetic word timing, and builds visualizer bars', () => {
  const sr = 12000;
  const durSec = 3; // 0-1s: 80Hz bass, 1-2s: 900Hz mid vocal, 2-3s: 4200Hz treble hat
  const pcm = new Float32Array(sr * durSec);
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sr;
    const freq = t < 1 ? 80 : t < 2 ? 900 : 4200;
    pcm[i] = Math.sin(2 * Math.PI * freq * t) * 0.85;
  }

  const curves = computeMultiBandCurves(pcm, sr, 4);
  assert.equal(curves.sampleRateHz, 4);
  assert.equal(curves.bass.length, 12);
  // Bass dominates 0..1s (bin 2), mid dominates 1..2s (bin 6), treble dominates 2..3s (bin 10)
  assert.ok(curves.bass[2] > curves.bass[10], `expected bass[2]=${curves.bass[2]} > bass[10]=${curves.bass[10]}`);
  assert.ok(curves.mid[6] > curves.mid[2], `expected mid[6]=${curves.mid[6]} > mid[2]=${curves.mid[2]}`);
  assert.ok(curves.treble[10] > curves.treble[2], `expected treble[10]=${curves.treble[10]} > treble[2]=${curves.treble[2]}`);

  const sampled = sampleAudioBands(curves, 0.4, 0.5, 110, 0.6);
  assert.ok(sampled.bass > 0.5 && sampled.bass <= 1);
  assert.ok(sampled.mid >= 0 && sampled.mid <= 1);
  assert.ok(sampled.treble >= 0 && sampled.treble <= 1);

  const synthetic = sampleAudioBands(undefined, 0.85, 1.25, 120, 0.8);
  assert.ok(synthetic.bass > 0.6 && synthetic.mid > 0.3 && synthetic.treble >= 0);

  const wStart = computeKineticWordProgress(0.05, 4);
  const wMid = computeKineticWordProgress(0.5, 4);
  const wEnd = computeKineticWordProgress(0.99, 4);
  assert.equal(wStart.activeWordIdx, 0);
  assert.ok(wMid.activeWordIdx >= 1 && wMid.activeWordIdx <= 2);
  assert.equal(wEnd.activeWordIdx, 3);

  const bars = buildVisualizerBars(sampled, 1.2, 24);
  assert.equal(bars.length, 24);
  assert.ok(bars.every((b) => b >= 0 && b <= 1));

  // findActiveLyricLine exposes lineProgress01 and evaluateVClipFrameState populates audioBands
  const cues = parseVClipLyrics('[00:02.00] Satu dua tiga empat\n[00:06.00] Lima', 30);
  const cueMid = findActiveLyricLine(cues, 4.0);
  assert.ok(cueMid && cueMid.lineProgress01 > 0.45 && cueMid.lineProgress01 < 0.6);

  const cfg: VClipProjectConfig = {
    title: 'VC13', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: false,
    lyrics: cues, segments: buildDefaultVClipStoryboard(30, 'galau_hujan', 'girl'),
    durationSec: 30, bpm: 120, beatTimesSec: buildSyntheticBeatGrid(30, 120),
    multiBand: curves, audioReactive: true, kineticLyrics: true, visualizerStyle: 'bars',
  };
  const frameOn = evaluateVClipFrameState(cfg, 4.0);
  assert.ok(frameOn.audioBands && (frameOn.audioBands.bass + frameOn.audioBands.mid + frameOn.audioBands.treble) > 0);
  const frameOff = evaluateVClipFrameState({ ...cfg, audioReactive: false }, 4.0);
  assert.deepEqual(frameOff.audioBands, { bass: 0, mid: 0, treble: 0 });
});

import { classifyVClipMapObject } from './worldCatalog.ts';

test('VClip scenic filter excludes ABC/123/edu blocks, foreign characters, animals, and aircraft while keeping scenery', () => {
  assert.equal(classifyVClipMapObject({ assetId: 'letter_block', kind: 'prop' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'number_block', kind: 'prop' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'shape_block', kind: 'prop' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'counting_tower', kind: 'prop' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'roblox_avatar', kind: 'character' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'cat', kind: 'animal' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'light_jet', kind: 'aircraft' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'ad_billboard', kind: 'prop' }), 'exclude');
  assert.equal(classifyVClipMapObject({ assetId: 'domino_block', kind: 'prop' }), 'exclude');

  assert.equal(classifyVClipMapObject({ assetId: 'sport_car', kind: 'vehicle' }), 'distant_vehicle');
  assert.equal(classifyVClipMapObject({ assetId: 'dump_truck', kind: 'vehicle' }), 'distant_vehicle');

  assert.equal(classifyVClipMapObject({ assetId: 'oak_tree', kind: 'prop' }), 'scenic');
  assert.equal(classifyVClipMapObject({ assetId: 'street_lamp', kind: 'prop' }), 'scenic');
  assert.equal(classifyVClipMapObject({ assetId: 'house', kind: 'prop' }), 'scenic');
  assert.equal(classifyVClipMapObject({ assetId: 'crate', kind: 'prop' }), 'scenic');
  assert.equal(classifyVClipMapObject({ assetId: 'ramp', kind: 'prop' }), 'exclude');

  const cfg: VClipProjectConfig = {
    title: 'Clean', artist: 'Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#374151',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: false,
    lyrics: [], segments: buildDefaultVClipStoryboard(60, 'galau_hujan', 'girl'),
    durationSec: 60, bpm: 120, beatTimesSec: buildSyntheticBeatGrid(60, 120),
    director: { ...buildUniqueDirectorSettings(12345), chaosMode4s: true, chaosIntervalSec: 4 },
  };
  for (let s = 0; s < 12; s++) {
    const slot = resolveVClipChaosSlot(cfg, s * 4 + 1)!;
    assert.equal(slot.entityVehicleId, undefined, 'chaos hero vehicle must come from VClip Studio only');
  }
});

import {
  buildStoryArcStoryboard,
  evaluateCharacterActing,
  evaluateStoryArcFrame,
  VCLIP_STORY_ARCS,
} from './storyArc.ts';

test('VC-14 Story Arc templates structure song pacing, speed ramp, split-screen memory, and character acting', () => {
  assert.equal(VCLIP_STORY_ARCS.length, 8);

  const arcSegs = buildStoryArcStoryboard('classic_ballad', 120, 'galau_hujan', 'duo');
  assert.equal(arcSegs.length, 6);
  assert.equal(arcSegs[0].sectionKind, 'intro');
  assert.equal(arcSegs[0].startSec, 0);
  assert.equal(arcSegs[arcSegs.length - 1].sectionKind, 'outro');
  assert.equal(arcSegs[arcSegs.length - 1].endSec, 120);
  assert.ok(arcSegs.some((s) => s.action === 'duo_walk' || s.action === 'duo_apart'));

  const driveSegs = buildStoryArcStoryboard('night_drive_arc', 90, 'night_drive_neon', 'girl');
  assert.ok(driveSegs.some((s) => s.action === 'drive_cruise'));

  // No arc -> neutral ramp & zero split-screen
  const offFrame = evaluateStoryArcFrame('none', arcSegs[2], 0.5);
  assert.equal(offFrame.speedRampMul, 1);
  assert.equal(offFrame.splitScreenAlpha, 0);

  // Chorus peak triggers slow-mo speed ramp & split-screen memory inset
  const chorusPeak = evaluateStoryArcFrame('classic_ballad', arcSegs[2], 0.5);
  assert.ok(chorusPeak.speedRampMul < 0.8);
  assert.ok(chorusPeak.splitScreenAlpha > 0.9);
  assert.equal(chorusPeak.memoryCaption, 'MEMORI · CHORUS');

  const bridgePeak = evaluateStoryArcFrame('classic_ballad', arcSegs[3], 0.5);
  assert.equal(bridgePeak.memoryCaption, 'MEMORI · BRIDGE');

  const outroRamp = evaluateStoryArcFrame('classic_ballad', arcSegs[5], 0.5);
  assert.ok(outroRamp.speedRampMul < 0.85);
  assert.equal(outroRamp.splitScreenAlpha, 0);

  // Character acting: blinking, expression, lip-sync, wind sway
  const singing = evaluateCharacterActing(3.64, 'chorus', 'sway_sing', true, 0.85, 0);
  assert.equal(singing.expression, 'singing');
  assert.ok(singing.blink01 > 0.5, `expected blink near 3.64s, got ${singing.blink01}`);
  assert.ok(singing.mouthOpen01 >= 0.14);
  assert.ok(singing.windStrength01 > 0.4);

  const sadIntro = evaluateCharacterActing(1.0, 'intro', 'sit_think', false, 0.1, 0);
  assert.equal(sadIntro.expression, 'sad');
  assert.ok(sadIntro.browTiltRad > 0.15);
  assert.equal(sadIntro.mouthOpen01, 0);

  const fastDrive = evaluateCharacterActing(1.0, 'verse', 'drive_cruise', false, 0.3, 0);
  assert.ok(fastDrive.windStrength01 > sadIntro.windStrength01);
});

import { analyzeLyricsToStoryboard, generateMultiShortsPlans } from './multiShorts.ts';

test('VC-15 Multi-Shorts generates 3 distinct 9:16 windows and offline Lyric-to-Storyboard Director maps moods accurately', () => {
  const lyrics = 'Hujan turun di malam sunyi\nMobil melaju di kota neon\nSenja sakura terasa hangat\nPagi cerah bebas berlari';
  const cfg: VClipProjectConfig = {
    title: 'Senja Neon', artist: 'VClip', moodId: 'night_drive_neon', cast: 'girl',
    girlStyle: DEFAULT_GIRL_STYLE, boyStyle: DEFAULT_BOY_STYLE, carColor: '#2563eb',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: parseVClipLyrics(lyrics, 120),
    segments: buildDefaultVClipStoryboard(120, 'night_drive_neon', 'girl'),
    durationSec: 120, bpm: 112, beatTimesSec: buildSyntheticBeatGrid(120, 112),
  };

  const plans = generateMultiShortsPlans(cfg, 40, 72);
  assert.equal(plans.length, 3);
  assert.deepEqual(plans.map((p) => p.kind), ['hook', 'chorus', 'bridge']);
  assert.equal(new Set(plans.map((p) => p.uniqueSeed)).size, 3);
  for (const p of plans) {
    assert.ok(p.endSec > p.startSec && p.teaserText.length > 0 && p.ctaText.length > 0);
  }

  const directed = analyzeLyricsToStoryboard(lyrics, 100, 'girl');
  assert.equal(directed.length, 4);
  assert.equal(directed[0].weather, 'rain_soft');
  assert.equal(directed[1].action, 'drive_cruise');
  assert.equal(directed[1].camera, 'cockpit_hood');
  assert.equal(directed[2].colorGrade, 'warm_sunset');
  assert.equal(directed[3].action, 'run_dramatic');
  assert.equal(directed[3].endSec, 100);
});

import {
  applyRandomStyleRoll,
  VCLIP_FABRIC_PATTERNS,
  VCLIP_OUTFIT_IDS,
  VCLIP_SHOE_IDS,
  VCLIP_TRANSITION_STYLES,
  VCLIP_TYPOGRAPHY_STYLES,
  VCLIP_VEHICLE_IDS,
} from './index.ts';

test('Fase 7 enriched pools, deterministic random roll, lock preservation, and optional mixWorldVehicles', () => {
  assert.equal(VCLIP_OUTFIT_IDS.length, 10);
  assert.equal(VCLIP_SHOE_IDS.length, 8);
  assert.equal(VCLIP_VEHICLE_IDS.length, 11);
  assert.equal(VCLIP_FABRIC_PATTERNS.length, 10);
  assert.equal(VCLIP_TYPOGRAPHY_STYLES.length, 8);
  assert.equal(VCLIP_TRANSITION_STYLES.length, 8);
  assert.equal(VCLIP_STORY_ARCS.length, 8);
  assert.equal(VCLIP_SETPIECE_OPTIONS.length, 15);

  const base: VClipProjectConfig = {
    title: 'Fase 7 Test', artist: 'VClip', moodId: 'senja_nostalgia', cast: 'duo',
    girlStyle: { ...DEFAULT_GIRL_STYLE, outfitId: 'coat', shoeId: 'boots', hatId: 'fedora', propId: 'umbrella' },
    boyStyle: { ...DEFAULT_BOY_STYLE, outfitId: 'jacket', shoeId: 'loafers', hatId: 'cap', propId: 'scarf' },
    vehicleId: 'sedan', carColor: '#374151', storyArcId: 'old_reunion',
    letterbox: true, lyricPosition: 'bottom_center', showTitleCard: true,
    lyrics: [], segments: buildStoryArcStoryboard('old_reunion', 120, 'senja_nostalgia', 'duo'),
    durationSec: 120, bpm: 100, beatTimesSec: buildSyntheticBeatGrid(120, 100),
    director: { ...buildUniqueDirectorSettings(777), chaosMode4s: true, chaosIntervalSec: 4 },
  };

  // Deterministic across identical seeds
  const r1 = applyRandomStyleRoll(base, 99123, {});
  const r2 = applyRandomStyleRoll(base, 99123, {});
  assert.deepEqual(r1.girlStyle, r2.girlStyle);
  assert.equal(r1.vehicleId, r2.vehicleId);
  assert.equal(r1.storyArcId, r2.storyArcId);

  // Locks strictly preserve every locked field across multiple seeds
  const lockedCfg = applyRandomStyleRoll(base, 444555, {
    storyArc: true, outfit: true, shoe: true, hat: true, prop: true, vehicle: true,
  });
  assert.equal(lockedCfg.storyArcId, 'old_reunion');
  assert.equal(lockedCfg.girlStyle.outfitId, 'coat');
  assert.equal(lockedCfg.boyStyle.outfitId, 'jacket');
  assert.equal(lockedCfg.girlStyle.shoeId, 'boots');
  assert.equal(lockedCfg.girlStyle.hatId, 'fedora');
  assert.equal(lockedCfg.girlStyle.propId, 'umbrella');
  assert.equal(lockedCfg.vehicleId, 'sedan');
  assert.equal(lockedCfg.carColor, '#374151');

  // Across many seeds, unlocked roll covers newly added outfits, shoes, vehicles, and arcs
  const seenOutfits = new Set<string>();
  const seenShoes = new Set<string>();
  const seenVehicles = new Set<string>();
  const seenArcs = new Set<string>();
  for (let i = 1; i <= 120; i++) {
    const rolled = applyRandomStyleRoll(base, i * 7919, {});
    if (rolled.girlStyle.outfitId) seenOutfits.add(rolled.girlStyle.outfitId);
    if (rolled.girlStyle.shoeId) seenShoes.add(rolled.girlStyle.shoeId);
    if (rolled.vehicleId) seenVehicles.add(rolled.vehicleId);
    if (rolled.storyArcId) seenArcs.add(rolled.storyArcId);
  }
  assert.equal(seenOutfits.size, 10);
  assert.equal(seenShoes.size, 8);
  assert.equal(seenVehicles.size, 11);
  assert.equal(seenArcs.size, 8);

  // mixWorldVehicles: off keeps entityVehicleId undefined, on mixes real world vehicles
  let mixedCount = 0;
  const mixedCfg: VClipProjectConfig = {
    ...base,
    director: { ...base.director!, mixWorldVehicles: true },
  };
  for (let s = 0; s < 30; s++) {
    const offSlot = resolveVClipChaosSlot(base, s * 4 + 1)!;
    assert.equal(offSlot.entityVehicleId, undefined);
    const onSlot = resolveVClipChaosSlot(mixedCfg, s * 4 + 1)!;
    if (onSlot.entityVehicleId) {
      assert.ok(VCLIP_REAL_VEHICLE_IDS.includes(onSlot.entityVehicleId));
      mixedCount++;
    }
  }
  assert.ok(mixedCount > 0, 'mixWorldVehicles=true should emit at least one real world vehicle');
});

import {
  blendHexWithRgb,
  classifyWallpaperProjection,
  resolveActiveWallpaper,
} from './wallpapers.ts';
import { VCLIP_WALLPAPERS } from '../../vclip/wallpapers.generated.ts';

test('Fase 10 sky wallpaper auto-index, seamless projection, shuffle-bag, lock, and tint blend', () => {
  assert.ok(VCLIP_WALLPAPERS.length >= 11, `expected >= 11 indexed wallpapers, got ${VCLIP_WALLPAPERS.length}`);
  assert.equal(classifyWallpaperProjection(2048, 1024), 'equirectangular');
  assert.equal(classifyWallpaperProjection(1280, 720), 'mirror_cylinder');

  // Auto mode picks deterministically & rotates across all indexed wallpapers
  const seen = new Set<string>();
  for (let slot = 0; slot < VCLIP_WALLPAPERS.length * 2; slot++) {
    const a = resolveActiveWallpaper({ mode: 'auto' }, 202601, slot);
    const b = resolveActiveWallpaper({ mode: 'auto' }, 202601, slot);
    assert.ok(a && b);
    assert.equal(a.url, b.url);
    assert.equal(a.projection, 'mirror_cylinder');
    seen.add(a.id);
  }
  assert.equal(seen.size, VCLIP_WALLPAPERS.length);

  // Gradient mode disables wallpaper cleanly
  assert.equal(resolveActiveWallpaper({ mode: 'gradient' }, 202601, 0), null);

  // Locked mode keeps the chosen wallpaper across slots
  const firstId = VCLIP_WALLPAPERS[0].id;
  for (let slot = 0; slot < 6; slot++) {
    const locked = resolveActiveWallpaper({ mode: 'auto', locked: true, wallpaperId: firstId }, 999, slot);
    assert.equal(locked?.id, firstId);
  }

  // Custom upload mode returns uploaded URL & honors rotation/horizon/fog clamps
  const custom = resolveActiveWallpaper({
    mode: 'custom',
    customUrl: 'data:image/png;base64,abc',
    customLabel: 'Gunung Senja.png',
    rotationOffsetDeg: 90,
    horizonOffset: 0.9,
    fogBlend01: 1.5,
  }, 1, 0);
  assert.equal(custom?.url, 'data:image/png;base64,abc');
  assert.equal(custom?.horizonOffset, 0.5);
  assert.equal(custom?.fogBlend01, 1);
  assert.ok(Math.abs((custom?.rotationOffsetRad ?? 0) - Math.PI / 2) < 0.001);

  // Auto-tint blend stays valid hex
  const tinted = blendHexWithRgb('#203050', { r: 240, g: 160, b: 100 }, 0.3);
  assert.match(tinted, /^#[0-9a-f]{6}$/i);
});



