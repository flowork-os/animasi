/**
 * Parses a standard 16-bit mono PCM WAV buffer, trims leading/trailing silence,
 * peak-normalizes to -0.8 dBFS so every clip sounds loud & punchy, and writes a clean WAV.
 */
export function trimAndNormalizeWav(wavBuf) {
  if (wavBuf.length < 44 || wavBuf.toString('ascii', 0, 4) !== 'RIFF') {
    return wavBuf;
  }
  const channels = wavBuf.readUInt16LE(22);
  const sampleRate = wavBuf.readUInt32LE(24);
  const bitsPerSample = wavBuf.readUInt16LE(34);
  if (bitsPerSample !== 16 || channels < 1) {
    return wavBuf;
  }
  let offset = 12;
  let dataStart = -1;
  let dataSize = 0;
  while (offset + 8 <= wavBuf.length) {
    const id = wavBuf.toString('ascii', offset, offset + 4);
    const size = wavBuf.readUInt32LE(offset + 4);
    if (id === 'data') {
      dataStart = offset + 8;
      dataSize = Math.min(size, wavBuf.length - dataStart);
      break;
    }
    offset += 8 + size;
  }
  if (dataStart < 0 || dataSize <= 0) return wavBuf;

  const sampleCount = Math.floor(dataSize / 2);
  const samples = new Int16Array(sampleCount);
  let peak = 0;
  for (let i = 0; i < sampleCount; i++) {
    const v = wavBuf.readInt16LE(dataStart + i * 2);
    samples[i] = v;
    const av = Math.abs(v);
    if (av > peak) peak = av;
  }
  if (peak < 200) return wavBuf;

  const threshold = Math.max(320, Math.floor(peak * 0.035));
  let start = 0;
  while (start < sampleCount && Math.abs(samples[start]) < threshold) start++;
  let end = sampleCount - 1;
  while (end > start && Math.abs(samples[end]) < threshold) end--;

  const padStart = Math.max(0, start - Math.floor(sampleRate * 0.02) * channels);
  const padEnd = Math.min(sampleCount - 1, end + Math.floor(sampleRate * 0.045) * channels);
  const trimmedLen = Math.max(1, padEnd - padStart + 1);
  const targetPeak = 30000;
  const gain = Math.min(4.5, targetPeak / peak);

  const outDataSize = trimmedLen * 2;
  const out = Buffer.alloc(44 + outDataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + outDataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * 2, 28);
  out.writeUInt16LE(channels * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(outDataSize, 40);

  for (let i = 0; i < trimmedLen; i++) {
    const scaled = Math.round(samples[padStart + i] * gain);
    out.writeInt16LE(Math.max(-32767, Math.min(32767, scaled)), 44 + i * 2);
  }
  return out;
}
