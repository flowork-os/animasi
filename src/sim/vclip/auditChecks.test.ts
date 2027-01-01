import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getEntityWorldYawForZDir } from './ambientPlan.ts';
import { filterVClipActionsByCategory } from './actionFilter.ts';

test('Audit: entities facing -Z at rotY=0 orient correctly along +Z and -Z travel axes', () => {
  assert.equal(getEntityWorldYawForZDir(1), Math.PI, 'travel toward +Z must rotate 180 deg');
  assert.equal(getEntityWorldYawForZDir(-1), 0, 'travel toward -Z keeps rotY=0');
});

test('Audit: realEntityAdapter rotates main vehicles PI so they never drive backwards against -Z scroll', () => {
  const src = fs.readFileSync('src/vclip/vehicles/realEntityAdapter.ts', 'utf8');
  assert.match(src, /rotationY:\s*Math\.PI/, 'realEntityAdapter must face +Z (rotationY: Math.PI)');
  const swap = fs.readFileSync('src/vclip/vehicles/swapHost.ts', 'utf8');
  assert.match(swap, /realRef\s*\?\s*-wheelAng\s*:\s*wheelAng/, 'realEntity wheels must roll forward');
});

test('Audit: duo_tandem_bike faces forward (+Z) matching road scroll, never sideways (-PI/2)', () => {
  const staging = fs.readFileSync('src/vclip/actions/duoFase12Staging.ts', 'utf8');
  const m = staging.match(/case 'duo_tandem_bike':[\s\S]*?return true;/);
  assert.ok(m, 'duo_tandem_bike staging case must exist');
  assert.doesNotMatch(m[0], /-Math\.PI\s*\*\s*0\.5/, 'tandem riders must NOT sit sideways');
  assert.match(m[0], /rotation\.set\(0,\s*0,\s*0\)/, 'tandem riders must face +Z forward');
  const prop = fs.readFileSync('src/vclip/actions/duoBatch9AProps.ts', 'utf8');
  assert.match(prop, /tandem\.group\.rotation\.y\s*=\s*Math\.PI/, 'tandem bike must face +Z');
});

test('Audit: actionFilter filters all quick storyboard categories accurately', () => {
  const sample = [
    { id: 'walk_sad', label: 'Jalan Sedih', isMoving: true },
    { id: 'run_dramatic', label: 'Lari Dramatis', isMoving: true },
    { id: 'duo_tandem_bike', label: 'Sepeda Tandem Berdua', duoOnly: true, role: 'memory_duo' },
    { id: 'stage_vocalist', label: 'Vokalis Panggung Besar' },
    { id: 'smash_guitar', label: 'Banting Gitar', playMode: 'once' },
  ];
  assert.equal(filterVClipActionsByCategory(sample, 'all').length, 5);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'walk').map((x) => x.id), ['walk_sad']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'run').map((x) => x.id), ['run_dramatic']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'car').map((x) => x.id), ['duo_tandem_bike']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'duo').map((x) => x.id), ['duo_tandem_bike']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'stage').map((x) => x.id), ['stage_vocalist', 'smash_guitar']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'dramatic').map((x) => x.id), ['smash_guitar']);
  assert.deepEqual(filterVClipActionsByCategory(sample, 'oneshot').map((x) => x.id), ['smash_guitar']);
});

test('Audit: all edited Fase 15 & bugfix files obey <= 250 code-line ceiling and zero Three/DOM in pure sim', () => {
  const files = [
    'src/sim/vclip/actionFilter.ts',
    'src/sim/vclip/ambientPlan.ts',
    'src/sim/vclip/angleProfiles.ts',
    'src/vclip/ambient/livingAmbientHost.ts',
    'src/vclip/vehicles/realEntityAdapter.ts',
    'src/vclip/vehicles/swapHost.ts',
    'src/vclip/actions/duoBatch9AProps.ts',
    'src/vclip/actions/duoFase12Staging.ts',
    'src/vclip/actions/duo_tandem_bike/index.ts',
    'src/components/vclip/tabs/VClipStoryboardTab.tsx',
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    const codeLines = content.split(/\r?\n/).length - (content.endsWith('\n') ? 1 : 0);
    assert.ok(codeLines <= 250, `${f} has ${codeLines} lines (> 250 hard ceiling)`);
    if (f.startsWith('src/sim/vclip/')) {
      assert.doesNotMatch(content, /from ['"]three['"]|from ['"]react['"]|\bdocument\./, `${f} must remain pure sim`);
    }
  }
});
