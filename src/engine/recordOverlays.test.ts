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
