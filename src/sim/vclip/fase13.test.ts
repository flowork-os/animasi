import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVisualizerBars, computeMultiBandCurves, downsampleSpectrum8, sampleAudioBands } from './audioBands.ts';
import { VCLIP_ACTIONS } from './presets.ts';
import { FASE13_VCLIP_ACTIONS } from './presetsFase13.ts';
import { FASE13_ACTION_EXPRESSIONS } from './fase13ActionExpressions.ts';
import { resolveActionExpression } from './actionExpressions.ts';
import { VCLIP_EXPRESSION_SPECS } from './expressions.ts';
import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import { applyVClipCharacterPose } from '../../vclip/actions/index.ts';
import type { VClipCharacterRig } from '../../vclip/characters/index.ts';

function makeStubRig(): VClipCharacterRig {
  const mk = () => ({ position: { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } }, rotation: { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } } });
  return {
    root: mk(), hips: mk(), spine: mk(), head: mk(),
    leftShoulder: mk(), leftElbow: mk(), rightShoulder: mk(), rightElbow: mk(),
    leftHip: mk(), leftKnee: mk(), rightHip: mk(), rightKnee: mk(),
  } as unknown as VClipCharacterRig;
}

test('Fase 13 audio spectrum produces deterministic 16-bar and 8-bar curves from PCM and BPM fallback', () => {
  const sr = 8000;
  const samples = new Float32Array(sr * 2);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sr;
    samples[i] = 0.6 * Math.sin(2 * Math.PI * 90 * t) + 0.35 * Math.sin(2 * Math.PI * 1000 * t) + 0.25 * Math.sin(2 * Math.PI * 4200 * t);
  }
  const curves = computeMultiBandCurves(samples, sr, 4);
  assert.ok(Array.isArray(curves.spectrum16) && curves.spectrum16.length >= 8);
  assert.equal(curves.spectrum16![0].length, 16);

  const a = sampleAudioBands(curves, 0.7, 0.75, 120, 0.85);
  const b = sampleAudioBands(curves, 0.7, 0.75, 120, 0.85);
  assert.deepEqual(a, b, 'scrubbing same timestamp must produce identical spectrum');
  assert.equal(a.spectrum16?.length, 16);
  assert.equal(a.spectrum8?.length, 8);
  assert.ok(a.spectrum16!.every((v) => v >= 0 && v <= 1));
  assert.deepEqual(downsampleSpectrum8(a.spectrum16!), a.spectrum8!);

  const fb = sampleAudioBands(undefined, 0.8, 1.25, 128, 0.9);
  assert.equal(fb.spectrum16?.length, 16);
  assert.equal(fb.spectrum8?.length, 8);
  const bars = buildVisualizerBars(fb, 1.25, 24);
  assert.equal(bars.length, 24);
  assert.ok(bars.every((v) => v >= 0 && v <= 1));
});

test('Fase 13 adds 20 music-reactive plugins (4 duo + 16 solo) reaching 168 total actions', () => {
  assert.equal(FASE13_VCLIP_ACTIONS.length, 20);
  assert.equal(VCLIP_ACTIONS.length, 168);
  assert.equal(VCLIP_ACTIONS_PLUGINS.length, 168);
  const pluginMap = new Map(VCLIP_ACTIONS_PLUGINS.map((p) => [p.id, p]));
  let duoCount = 0;
  for (const item of FASE13_VCLIP_ACTIONS) {
    const plugin = pluginMap.get(item.id);
    assert.ok(plugin, `missing plugin manifest for ${item.id}`);
    assert.equal(Boolean(plugin.duoOnly), Boolean(item.duoOnly), `duoOnly mismatch for ${item.id}`);
    if (item.duoOnly) duoCount++;
    const expr = FASE13_ACTION_EXPRESSIONS[item.id];
    assert.ok(expr && VCLIP_EXPRESSION_SPECS[expr], `invalid expression for ${item.id}`);
    const resolved = resolveActionExpression(item.id, 'chorus', false, 'night_drive_neon');
    assert.ok(VCLIP_EXPRESSION_SPECS[resolved]);
  }
  assert.equal(duoCount, 4);
});

test('Fase 13 one-shot [SEKALI] actions remain settled and do not rewind or loop', () => {
  for (const id of ['stage_drop_burst', 'backstage_ready'] as const) {
    const r1 = makeStubRig();
    const r2 = makeStubRig();
    applyVClipCharacterPose(r1, id, 12, 0.5, 0, 0.5, 12);
    applyVClipCharacterPose(r2, id, 28, 0.5, 0, 0.5, 28);
    assert.equal(r1.leftShoulder.rotation.x, r2.leftShoulder.rotation.x, `${id} leftShoulder must stay settled`);
    assert.equal(r1.rightShoulder.rotation.x, r2.rightShoulder.rotation.x, `${id} rightShoulder must stay settled`);
    assert.equal(r1.hips.position.y, r2.hips.position.y, `${id} hips.y must stay settled`);
  }
});
