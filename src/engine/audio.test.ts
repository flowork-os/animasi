import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRecordMimeCandidates,
  pickRecordMimeType,
  pickRecordMimeTypeForFormat,
  resolveActiveEngineAudio,
} from './audio.ts';

test('pickRecordMimeType prefers vp9+opus and falls back safely to vp8+opus then webm', () => {
  assert.equal(pickRecordMimeType((m) => m === 'video/webm;codecs=vp9,opus'), 'video/webm;codecs=vp9,opus');
  assert.equal(pickRecordMimeType((m) => m === 'video/webm;codecs=vp8,opus'), 'video/webm;codecs=vp8,opus');
  assert.equal(pickRecordMimeType(() => false), 'video/webm');
});

test('pickRecordMimeTypeForFormat prefers Canva-ready MP4 H.264 and honestly reports WebM fallback', () => {
  const h264Aac = pickRecordMimeTypeForFormat(
    (m) => m === 'video/mp4;codecs=avc1.42E01E,mp4a.40.2' || m === 'video/webm;codecs=vp9,opus',
    'mp4',
  );
  assert.equal(h264Aac.format, 'mp4');
  assert.equal(h264Aac.fellBack, false);
  assert.equal(h264Aac.mimeType, 'video/mp4;codecs=avc1.42E01E,mp4a.40.2');

  const webmFallback = pickRecordMimeTypeForFormat(
    (m) => m === 'video/webm;codecs=vp9,opus',
    'mp4',
  );
  assert.equal(webmFallback.format, 'webm');
  assert.equal(webmFallback.fellBack, true);

  const forcedWebm = pickRecordMimeTypeForFormat(
    (m) => m.startsWith('video/mp4') || m === 'video/webm;codecs=vp9,opus',
    'webm',
  );
  assert.equal(forcedWebm.format, 'webm');
  assert.equal(forcedWebm.fellBack, false);

  // When audio is present, audio-bearing WebM Opus MUST be chosen over video-only MP4 avc1 so screams/music are recorded!
  const withAudioOrder = getRecordMimeCandidates('mp4', true);
  assert.ok(
    withAudioOrder.indexOf('video/webm;codecs=vp9,opus') < withAudioOrder.indexOf('video/mp4;codecs=avc1'),
    'audio-bearing codec must precede video-only mp4',
  );
  const avoidsSilentMp4 = pickRecordMimeTypeForFormat(
    (m) => m === 'video/mp4;codecs=avc1' || m === 'video/webm;codecs=vp9,opus',
    'mp4',
    true,
  );
  assert.equal(avoidsSilentMp4.mimeType, 'video/webm;codecs=vp9,opus');
});

test('resolveActiveEngineAudio keeps engine active in Spelling, Auto-Track RUN, Rescue, and Manual modes', () => {
  // Editor mode is always silent
  assert.equal(
    resolveActiveEngineAudio({
      mode: 'editor',
      paused: false,
      spellingActive: true,
      spellingRunner: { soundClass: 'truck', speedAbs: 7, maxSpeed: 18 },
      rescueActive: false,
      runActive: true,
      autoRunMovers: [],
    }).active,
    false,
  );

  // Spelling mode (mode baca/eja) drives engine with runner's soundClass and speed
  const sp = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    spellingActive: true,
    spellingRunner: { soundClass: 'tractor', speedAbs: 6.5, maxSpeed: 16 },
    rescueActive: false,
    runActive: false,
    autoRunMovers: [],
  });
  assert.equal(sp.active, true);
  assert.equal(sp.soundClass, 'tractor');
  assert.equal(sp.speedAbs, 6.5);

  // Auto-Track / Waypoint RUN picks fastest moving autonomous vehicle
  const auto = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    spellingActive: false,
    rescueActive: false,
    runActive: true,
    autoRunMovers: [
      { soundClass: 'sedan', speedAbs: 3, maxSpeed: 20 },
      { soundClass: 'aircraft', speedAbs: 14, maxSpeed: 30 },
    ],
  });
  assert.equal(auto.active, true);
  assert.equal(auto.soundClass, 'aircraft');
  assert.equal(auto.speedAbs, 14);

  // Rescue Story keeps tow truck humming
  const res = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    spellingActive: false,
    rescueActive: true,
    rescueActIndex: 1,
    runActive: false,
    autoRunMovers: [],
  });
  assert.equal(res.active, true);
  assert.equal(res.soundClass, 'truck');

  // Manual driving fallback (moving)
  const man = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    spellingActive: false,
    rescueActive: false,
    runActive: false,
    autoRunMovers: [],
    manualVehicle: { soundClass: 'sedan', speedAbs: 9, maxSpeed: 22 },
  });
  assert.equal(man.active, true);
  assert.equal(man.soundClass, 'sedan');
  assert.equal(man.speedAbs, 9);

  // Parked manual vehicle (speed 0) MUST be silent (no leaking motor drone!)
  const parked = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    spellingActive: false,
    rescueActive: false,
    runActive: false,
    autoRunMovers: [],
    manualVehicle: { soundClass: 'sedan', speedAbs: 0, maxSpeed: 22 },
  });
  assert.equal(parked.active, false);

  // Paused MUST be silent even if vehicle has speed
  const paused = resolveActiveEngineAudio({
    mode: 'play',
    paused: true,
    spellingActive: false,
    rescueActive: true,
    rescueActIndex: 1,
    runActive: true,
    autoRunMovers: [{ soundClass: 'aircraft', speedAbs: 14, maxSpeed: 30 }],
    manualVehicle: { soundClass: 'sedan', speedAbs: 9, maxSpeed: 22 },
  });
  assert.equal(paused.active, false);

  // Tebak Suara! sandbox MUST silence background engine audio completely
  const quiz = resolveActiveEngineAudio({
    mode: 'play',
    paused: false,
    guessSoundActive: true,
    spellingActive: false,
    rescueActive: true,
    rescueActIndex: 1,
    runActive: true,
    autoRunMovers: [{ soundClass: 'sedan', speedAbs: 12, maxSpeed: 22 }],
    manualVehicle: { soundClass: 'sedan', speedAbs: 9, maxSpeed: 22 },
  });
  assert.equal(quiz.active, false);
});

test('formatLetterTtsText and formatWordTtsText format Eja Kata and A-Z utterances for clear TTS', async () => {
  const { formatLetterTtsText, formatWordTtsText } = await import('./audio.ts');
  assert.equal(formatLetterTtsText('a'), 'A');
  assert.equal(formatLetterTtsText('z'), 'Z');
  assert.equal(formatLetterTtsText('Huruf B'), 'B');
  assert.equal(formatWordTtsText('ARKA'), 'Arka');
  assert.equal(formatWordTtsText('budi'), 'Budi');
  assert.equal(formatWordTtsText('  SHANON  '), 'Shanon');
  assert.equal(formatWordTtsText('  '), '');
});
