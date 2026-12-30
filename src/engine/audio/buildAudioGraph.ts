import { clampVolumeUnit } from '../../sim/musicLibrary.ts';
import { isChannelAllowedInScope } from '../../sim/audioSandbox.ts';
import type { AudioRuntime } from './runtime.ts';

/**
 * Constructs the full WebAudio mastering, sandbox sub-bus, slapback echo,
 * recording tap, engine synth, and ambient wind graph on `rt.ctx`.
 */
export function buildAudioGraph(rt: AudioRuntime): void {
  const ctx = rt.ctx;
  if (!ctx) return;

  rt.masterGain = ctx.createGain();
  rt.masterGain.gain.value = rt.muted ? 0 : clampVolumeUnit(rt.masterVol);

  // Punchy mastering limiter: loud & energetic without harsh digital clipping
  rt.limiter = ctx.createDynamicsCompressor();
  rt.limiter.threshold.value = -3.5;
  rt.limiter.knee.value = 10;
  rt.limiter.ratio.value = 6;
  rt.limiter.attack.value = 0.003;
  rt.limiter.release.value = 0.12;
  rt.masterGain.connect(rt.limiter);

  // Dedicated music bus bypasses Game Volume (masterGain) so Musik % and Game % are 100% independent
  rt.musicBus = ctx.createGain();
  rt.musicBus.gain.value = rt.muted ? 0 : clampVolumeUnit(rt.musicVol) * rt.musicFade;
  rt.musicBus.connect(rt.limiter);
  rt.limiter.connect(ctx.destination);

  // High-headroom SFX bus preserves transient snap & sub-bass punch
  rt.sfxGainNode = ctx.createGain();
  rt.sfxGainNode.gain.value = 0.98;
  rt.sfxLimiter = ctx.createDynamicsCompressor();
  rt.sfxLimiter.threshold.value = -5;
  rt.sfxLimiter.knee.value = 12;
  rt.sfxLimiter.ratio.value = 8;
  rt.sfxLimiter.attack.value = 0.002;
  rt.sfxLimiter.release.value = 0.11;
  rt.sfxGainNode.connect(rt.sfxLimiter);
  rt.sfxLimiter.connect(rt.masterGain);

  // Hardware-isolated Audio Sandbox sub-buses
  rt.engineBus = ctx.createGain();
  rt.engineBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'engine') ? 1 : 0;
  rt.engineBus.connect(rt.masterGain);

  rt.sirenBus = ctx.createGain();
  rt.sirenBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'siren') ? 1 : 0;
  rt.sirenBus.connect(rt.sfxGainNode);

  rt.vocalBus = ctx.createGain();
  rt.vocalBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'vocal_reaction') ? 1 : 0;
  rt.vocalBus.connect(rt.sfxGainNode);

  rt.worldSfxBus = ctx.createGain();
  rt.worldSfxBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'world_sfx') ? 1 : 0;
  rt.worldSfxBus.connect(rt.sfxGainNode);

  rt.stepBus = ctx.createGain();
  rt.stepBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'movement_step') ? 1 : 0;
  rt.stepBus.connect(rt.sfxGainNode);

  rt.eduBus = ctx.createGain();
  rt.eduBus.gain.value = isChannelAllowedInScope(rt.sandboxScope, 'edu_quiz') ? 1 : 0;
  rt.eduBus.connect(rt.sfxGainNode);

  // Short slapback room echo send routed into sfxGainNode (100% captured in recordings!)
  rt.echoInput = ctx.createGain();
  rt.echoInput.gain.value = 0.52;
  const echoDelay = ctx.createDelay(0.5);
  echoDelay.delayTime.value = 0.095;
  const echoFilter = ctx.createBiquadFilter();
  echoFilter.type = 'lowpass';
  echoFilter.frequency.value = 2600;
  const echoFeedback = ctx.createGain();
  echoFeedback.gain.value = 0.24;
  const echoWet = ctx.createGain();
  echoWet.gain.value = 0.34;
  rt.echoInput.connect(echoDelay);
  echoDelay.connect(echoFilter);
  echoFilter.connect(echoFeedback);
  echoFeedback.connect(echoDelay);
  echoFilter.connect(echoWet);
  echoWet.connect(rt.sfxGainNode);

  // Pre-allocated white noise buffer for zero-GC crisp gunshots, blasts & breath
  const nLen = Math.floor(ctx.sampleRate * 1.5);
  rt.noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
  const nCh = rt.noiseBuffer.getChannelData(0);
  for (let i = 0; i < nLen; i++) {
    nCh[i] = Math.random() * 2 - 1;
  }

  // Parallel audio tap feeding MediaRecorder so recorded MP4/WebM videos capture full studio sound!
  if (typeof ctx.createMediaStreamDestination === 'function') {
    rt.recordDest = ctx.createMediaStreamDestination();
    rt.limiter.connect(rt.recordDest);
  }

  // Engine synth (strictly routed through engineBus so sandbox shuts it off instantaneously)
  rt.engineFilter = ctx.createBiquadFilter();
  rt.engineFilter.type = 'lowpass';
  rt.engineFilter.frequency.value = 320;
  rt.engineGain = ctx.createGain();
  rt.engineGain.gain.value = 0;

  rt.engineOsc = ctx.createOscillator();
  rt.engineOsc.type = 'sawtooth';
  rt.engineOsc.frequency.value = 55;
  rt.engineSubOsc = ctx.createOscillator();
  rt.engineSubOsc.type = 'triangle';
  rt.engineSubOsc.frequency.value = 27.5;

  rt.engineOsc.connect(rt.engineFilter);
  rt.engineSubOsc.connect(rt.engineFilter);
  rt.engineFilter.connect(rt.engineGain);
  rt.engineGain.connect(rt.engineBus);
  rt.engineOsc.start();
  rt.engineSubOsc.start();

  // Secondary turbine / supercharger / jet whine oscillator
  rt.engineWhineOsc = ctx.createOscillator();
  rt.engineWhineOsc.type = 'sine';
  rt.engineWhineOsc.frequency.value = 320;
  rt.engineWhineGain = ctx.createGain();
  rt.engineWhineGain.gain.value = 0;
  rt.engineWhineOsc.connect(rt.engineWhineGain);
  rt.engineWhineGain.connect(rt.engineBus);
  rt.engineWhineOsc.start();

  // Continuous surface/air texture noise (offroad gravel, jet whoosh, boat spray, rotor wash)
  if (rt.noiseBuffer) {
    const engNoise = ctx.createBufferSource();
    engNoise.buffer = rt.noiseBuffer;
    engNoise.loop = true;
    rt.engineNoiseFilter = ctx.createBiquadFilter();
    rt.engineNoiseFilter.type = 'bandpass';
    rt.engineNoiseFilter.frequency.value = 420;
    rt.engineNoiseFilter.Q.value = 0.9;
    rt.engineNoiseGain = ctx.createGain();
    rt.engineNoiseGain.gain.value = 0;
    engNoise.connect(rt.engineNoiseFilter);
    rt.engineNoiseFilter.connect(rt.engineNoiseGain);
    rt.engineNoiseGain.connect(rt.engineBus);
    engNoise.start();
  }

  // Gentle ambient wind noise
  const bufSize = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuf;
  noiseSrc.loop = true;

  rt.ambientFilter = ctx.createBiquadFilter();
  rt.ambientFilter.type = 'bandpass';
  rt.ambientFilter.frequency.value = 380;
  rt.ambientFilter.Q.value = 0.7;

  rt.ambientGain = ctx.createGain();
  rt.ambientGain.gain.value = rt.ambientVol * 0.08;

  noiseSrc.connect(rt.ambientFilter);
  rt.ambientFilter.connect(rt.ambientGain);
  rt.ambientGain.connect(rt.masterGain);
  noiseSrc.start();
}
