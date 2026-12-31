import type { VClipLyricLine } from './types.ts';

function parseTimestampSec(raw: string): number {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/);
  if (!m) return 0;
  const mins = Number(m[1]) || 0;
  const secs = Number(m[2]) || 0;
  const fracRaw = m[3] ?? '0';
  const frac = Number(fracRaw) / Math.pow(10, fracRaw.length);
  return mins * 60 + secs + frac;
}

/**
 * Parses `.LRC`, `.SRT`, or plain multi-line lyrics into timed lyric cues.
 * Plain text lines are evenly spaced across the main body of the song (after intro).
 */
export function parseVClipLyrics(rawInput: string, songDurationSec: number): VClipLyricLine[] {
  const cleaned = rawInput.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const duration = Math.max(10, songDurationSec);

  // Detect SRT format (`00:00:01,000 --> 00:00:04,500`)
  if (/-->/.test(cleaned)) {
    const blocks = cleaned.split(/\n{2,}/);
    const lines: VClipLyricLine[] = [];
    for (const block of blocks) {
      const rows = block.split('\n').map((r) => r.trim()).filter(Boolean);
      const timeRowIdx = rows.findIndex((r) => r.includes('-->'));
      if (timeRowIdx < 0) continue;
      const [startPart, endPart] = rows[timeRowIdx].split('-->').map((p) => p.trim());
      const startSec = parseSrtTime(startPart);
      const endSec = Math.max(startSec + 1.0, parseSrtTime(endPart));
      const text = rows.slice(timeRowIdx + 1).join(' ').trim();
      if (!text) continue;
      lines.push({
        id: `lyr_srt_${lines.length}`,
        startSec,
        endSec: Math.min(duration, endSec),
        text,
      });
    }
    return lines.sort((a, b) => a.startSec - b.startSec);
  }

  // Detect LRC format (`[00:12.50] lyric line`)
  const lrcMatches: { startSec: number; text: string }[] = [];
  for (const row of cleaned.split('\n')) {
    const tagMatch = row.match(/^\[(\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]\s*(.*)$/);
    if (tagMatch) {
      const text = tagMatch[2].trim();
      if (text) lrcMatches.push({ startSec: parseTimestampSec(tagMatch[1]), text });
    }
  }
  if (lrcMatches.length > 0) {
    lrcMatches.sort((a, b) => a.startSec - b.startSec);
    return lrcMatches.map((item, idx) => {
      const nextStart = lrcMatches[idx + 1]?.startSec ?? Math.min(duration, item.startSec + 5.5);
      return {
        id: `lyr_lrc_${idx}`,
        startSec: item.startSec,
        endSec: Math.min(duration, Math.max(item.startSec + 1.2, nextStart - 0.15)),
        text: item.text,
      };
    });
  }

  // Plain text: distribute across 8% -> 94% of song duration
  const plainLines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (plainLines.length === 0) return [];

  const usableStart = Math.min(5, duration * 0.08);
  const usableEnd = Math.max(usableStart + 5, duration * 0.94);
  const step = (usableEnd - usableStart) / plainLines.length;

  return plainLines.map((text, idx) => ({
    id: `lyr_txt_${idx}`,
    startSec: usableStart + idx * step,
    endSec: usableStart + (idx + 1) * step - Math.min(0.35, step * 0.1),
    text,
  }));
}

function parseSrtTime(raw: string): number {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})(?:[.,](\d{1,3}))?$/);
  if (!m) return parseTimestampSec(raw);
  const hrs = Number(m[1]) || 0;
  const mins = Number(m[2]) || 0;
  const secs = Number(m[3]) || 0;
  const ms = Number(m[4] ?? '0') / Math.pow(10, (m[4] ?? '0').length);
  return hrs * 3600 + mins * 60 + secs + ms;
}

export function findActiveLyricLine(
  lines: readonly VClipLyricLine[],
  timeSec: number,
): { text: string; alpha: number; lineProgress01: number } | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (timeSec < line.startSec || timeSec > line.endSec) continue;
    const dur = Math.max(0.5, line.endSec - line.startSec);
    const lineProgress01 = Math.max(0, Math.min(1, (timeSec - line.startSec) / dur));
    const fadeIn = Math.min(0.45, dur * 0.22);
    const fadeOut = Math.min(0.45, dur * 0.22);
    let alpha = 1;
    if (timeSec - line.startSec < fadeIn) {
      alpha = (timeSec - line.startSec) / fadeIn;
    } else if (line.endSec - timeSec < fadeOut) {
      alpha = (line.endSec - timeSec) / fadeOut;
    }
    return { text: line.text, alpha: Math.max(0, Math.min(1, alpha)), lineProgress01 };
  }
  return null;
}
