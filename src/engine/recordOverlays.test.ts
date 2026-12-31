import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOverlayLayout,
  drawStudioOverlaysOnCanvas,
  wrapTextLines,
  type RecordOverlayState,
} from './recordOverlays.ts';
import {
  buildGarageMatchEpisodePlan,
  buildGarageMatchHudSnapshot,
  computeGarageMatchPose,
  createGarageMatchMachine,
} from '../sim/garageMatch/index.ts';
import {
  buildConvoyOrderEpisodePlan,
  buildConvoyOrderHudSnapshot,
  createConvoyOrderMachine,
} from '../sim/convoyOrder/index.ts';
import type { TourMomentHudSnapshot } from '../sim/tourMoments/index.ts';
import {
  buildFactoryEndCta,
  buildHookBannerForConfig,
  type VideoGenConfig,
} from '../sim/videoGen/index.ts';

function createMockCanvasCtx() {
  const texts: string[] = [];
  let pathOps = 0;
  const grad = { addColorStop: () => {} };
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    beginPath: () => { pathOps++; },
    closePath: () => {},
    moveTo: () => { pathOps++; },
    lineTo: () => { pathOps++; },
    arc: () => { pathOps++; },
    arcTo: () => { pathOps++; },
    ellipse: () => { pathOps++; },
    quadraticCurveTo: () => { pathOps++; },
    bezierCurveTo: () => { pathOps++; },
    roundRect: () => { pathOps++; },
    rect: () => { pathOps++; },
    fill: () => {},
    stroke: () => {},
    clip: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    setLineDash: () => {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: (t: string) => ({ width: t.length * 14 }),
    fillText: (t: string) => { texts.push(String(t)); },
    strokeText: () => {},
  } as unknown as CanvasRenderingContext2D;
  return { ctx, texts, getPathOps: () => pathOps };
}

function emptyOverlayState(isPortrait: boolean): RecordOverlayState {
  return {
    isPortrait,
    spellingActive: false,
    spellingHud: null,
    birthdayActive: false,
    birthdayBannerText: '',
    birthdayFinale: null,
    driverCtaMsg: null,
    rescueSubtitle: null,
    eduPopup: null,
    quizBanner: null,
  };
}

test('computeOverlayLayout centers precisely and stacks Birthday Banner below WordBuilderHUD in 9:16 Shorts', () => {
  const m = computeOverlayLayout(1080, 1920, true, 6);
  assert.equal(m.centerX, 540);
  assert.ok(m.wordTileW * 6 + m.wordTileGap * 5 <= m.contentMaxW, '6 letter tiles must fit inside 9:16 safe width');
  assert.ok(m.birthdayBannerY > m.wordHudTopY + m.wordTileH + 40, 'Birthday Banner must sit cleanly below WordBuilderHUD');
  assert.ok(m.finaleCardW <= m.contentMaxW, 'Birthday finale card must fit inside 9:16 safe margins');
  assert.ok(m.ctaBottomY < 1920 * 0.85, 'Driver CTA bubble must stay above YouTube Shorts bottom bar');
});

test('computeOverlayLayout handles long 10-letter names cleanly without overflow in 9:16 and 16:9', () => {
  const p = computeOverlayLayout(1080, 1920, true, 10);
  assert.ok(p.wordTileW >= 24);
  assert.ok(p.wordTileW * 10 + p.wordTileGap * 9 <= p.contentMaxW);

  const l = computeOverlayLayout(1920, 1080, true, 10);
  assert.equal(l.centerX, 960);
  assert.ok(l.wordTileW * 10 + l.wordTileGap * 9 <= l.contentMaxW);
});

test('wrapTextLines wraps Indonesian CTA line cleanly within narrow portrait width', () => {
  const text = 'Mau namamu dieja atau dirayakan ulang tahun? Subscribe, Like, lalu komen namamu ya!';
  const lines = wrapTextLines(text, 320, (s) => s.length * 10, 3);
  assert.ok(lines.length >= 2 && lines.length <= 3);
  assert.ok(lines[0].includes('Mau'));
});

test('drawStudioOverlaysOnCanvas renders Garage Match 3s INTRO title and vector LIKE/COMMENT/SHARE cards in 9:16 & 16:9', () => {
  const plan = buildGarageMatchEpisodePlan({
    seed: 1001,
    theme: 'role',
    lang: 'id',
    format: 'short_9_16',
    roundCount: 2,
  });
  const round = plan.rounds[0];
  const machine = createGarageMatchMachine(plan.rounds.length);
  const pose = computeGarageMatchPose(round, machine);
  const garageMatchHud = buildGarageMatchHudSnapshot(plan, machine, round, pose);

  for (const [w, h, isPortrait] of [[1080, 1920, true], [1920, 1080, false]] as const) {
    const { ctx, texts, getPathOps } = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(ctx, w, h, {
      ...emptyOverlayState(isPortrait),
      garageMatchHud,
    });
    const joined = texts.join(' ').toUpperCase();
    assert.ok(joined.includes('LIKE'), `LIKE missing in ${w}x${h}`);
    assert.ok(joined.includes('COMMENT'), `COMMENT missing in ${w}x${h}`);
    assert.ok(joined.includes('SHARE'), `SHARE missing in ${w}x${h}`);
    assert.ok(joined.includes('DIMANAKAH') || joined.includes('DI MANAKAH'), `INTRO prompt missing in ${w}x${h}: ${joined}`);
    assert.ok(getPathOps() >= 15, `expected vector CTA icon paths drawn in ${w}x${h}`);
  }
});

test('drawStudioOverlaysOnCanvas renders Convoy Order 3s INTRO title and token slots in 9:16 & 16:9', () => {
  const plan = buildConvoyOrderEpisodePlan({
    seed: 2025,
    sequenceMode: 'custom',
    customText: 'JERUK',
    lang: 'id',
    format: 'short_9_16',
    terrainSize: 200,
  });
  const machine = createConvoyOrderMachine(plan);
  const convoyOrderHud = buildConvoyOrderHudSnapshot(plan, machine);

  for (const [w, h, isPortrait] of [[1080, 1920, true], [1920, 1080, false]] as const) {
    const { ctx, texts } = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(ctx, w, h, {
      ...emptyOverlayState(isPortrait),
      convoyOrderHud,
    });
    const joined = texts.join(' ').toUpperCase();
    assert.ok(joined.includes('JERUK'), `JERUK intro title missing in ${w}x${h}: ${joined}`);
    for (const ch of ['J', 'E', 'R', 'U', 'K']) {
      assert.ok(texts.includes(ch), `token ${ch} missing in ${w}x${h}`);
    }
  }
});

test('drawStudioOverlaysOnCanvas renders integrated Tour Moment HUDs (Car Wash, Bridge Count, Pattern Train) in 9:16 & 16:9', () => {
  const bridgeHud: TourMomentHudSnapshot = {
    momentId: 'tm_bridge_2',
    kind: 'bridge_count',
    phase: 'bridge_building',
    lang: 'id',
    title: 'BANGUN JEMBATAN',
    subtitle: 'Papan 3 / 5',
    progress: 0.6,
    planksPlaced: 3,
    plankTotal: 5,
  };
  const patternHud: TourMomentHudSnapshot = {
    momentId: 'tm_pattern_4',
    kind: 'pattern_train',
    phase: 'pattern_done',
    lang: 'id',
    title: 'SUSUN POLA (ABAB)',
    subtitle: 'Hebat! Jawabannya Biru!',
    progress: 1,
    patternSequence: [
      { id: 'red', labelId: 'Merah', labelEn: 'Red', colorHex: '#ef4444', shape: 'cube' },
      { id: 'blue', labelId: 'Biru', labelEn: 'Blue', colorHex: '#3b82f6', shape: 'sphere' },
      { id: 'red', labelId: 'Merah', labelEn: 'Red', colorHex: '#ef4444', shape: 'cube' },
    ],
    patternAnswer: { id: 'blue', labelId: 'Biru', labelEn: 'Blue', colorHex: '#3b82f6', shape: 'sphere' },
    patternRevealed: true,
  };

  for (const [w, h, isPortrait] of [[1080, 1920, true], [1920, 1080, false]] as const) {
    const b = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(b.ctx, w, h, { ...emptyOverlayState(isPortrait), tourMomentHud: bridgeHud });
    assert.ok(b.texts.join(' ').toUpperCase().includes('BANGUN JEMBATAN'), `bridge title missing in ${w}x${h}`);
    assert.ok(b.texts.includes('1') && b.texts.includes('5'), `bridge plank numbers missing in ${w}x${h}`);

    const p = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(p.ctx, w, h, { ...emptyOverlayState(isPortrait), tourMomentHud: patternHud });
    assert.ok(p.texts.join(' ').toUpperCase().includes('SUSUN POLA'), `pattern title missing in ${w}x${h}`);
    assert.ok(p.texts.includes('Merah') && p.texts.includes('Biru'), `pattern tokens missing in ${w}x${h}`);
  }
});

test('drawStudioOverlaysOnCanvas renders word_complete centered subtitle (JERUK) in 9:16 & 16:9', () => {
  const wordHud: TourMomentHudSnapshot = {
    momentId: 'tm_word_0_0',
    kind: 'word_complete',
    phase: 'word_celebrate',
    lang: 'id',
    title: 'KATA SELESAI! (1/3)',
    subtitle: 'Hebat! Ini kata JERUK!',
    progress: 0.5,
    wordLabel: 'JERUK',
    wordIndex: 0,
    wordTotal: 3,
  };

  for (const [w, h, isPortrait] of [[1080, 1920, true], [1920, 1080, false]] as const) {
    const r = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(r.ctx, w, h, { ...emptyOverlayState(isPortrait), tourMomentHud: wordHud });
    const joined = r.texts.join(' ').toUpperCase();
    assert.ok(joined.includes('KATA SELESAI'), `word_complete title missing in ${w}x${h}: ${joined}`);
    assert.ok(r.texts.includes('JERUK'), `JERUK word subtitle missing in ${w}x${h}`);
  }
});

test('drawStudioOverlaysOnCanvas renders CT-8 factoryHook banner and factoryEndCta in 9:16 & 16:9', () => {
  const cfg: VideoGenConfig = {
    mode: 'crash_edu_race',
    mapId: 'mega_ramp',
    actorId: 'pickup_raptor',
    lang: 'id',
    aspect: '9:16',
    resolution: '1080p',
    fps: 30,
    durationSec: 45,
    includeAudio: true,
    includeMusic: false,
    includeHook: true,
  };
  const factoryHook = buildHookBannerForConfig(cfg, 0.4, 'Raptor');
  const factoryEndCta = buildFactoryEndCta(cfg);

  for (const [w, h, isPortrait] of [[1080, 1920, true], [1920, 1080, false]] as const) {
    const hookRun = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(hookRun.ctx, w, h, {
      ...emptyOverlayState(isPortrait),
      factoryHook,
    });
    const hookJoined = hookRun.texts.join(' ').toUpperCase();
    assert.ok(hookJoined.includes('KLIMAKS'), `hook badge missing in ${w}x${h}: ${hookJoined}`);
    assert.ok(hookJoined.includes('TEBAK'), `hook title missing in ${w}x${h}: ${hookJoined}`);
    assert.ok(hookJoined.includes('LIKE') && hookJoined.includes('KOMEN'), `hook CTA actions missing in ${w}x${h}: ${hookJoined}`);

    const ctaRun = createMockCanvasCtx();
    drawStudioOverlaysOnCanvas(ctaRun.ctx, w, h, {
      ...emptyOverlayState(isPortrait),
      factoryEndCta,
    });
    const ctaJoined = ctaRun.texts.join(' ').toUpperCase();
    assert.ok(ctaJoined.includes('HEBAT'), `end CTA headline missing in ${w}x${h}: ${ctaJoined}`);
    assert.ok(ctaJoined.includes('SUBSCRIBE') || ctaJoined.includes('FOLLOW'), `end CTA action missing in ${w}x${h}: ${ctaJoined}`);
  }
});
