import JSZip from 'jszip';
import type { ThemePackDef } from './studioPro.ts';

export async function exportThemePackZip(pack: ThemePackDef): Promise<Blob> {
  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify({ manifestType: 'theme', version: 1, ...pack }, null, 2));
  return await zip.generateAsync({ type: 'blob' });
}

export async function parseThemePackZip(file: File | Blob): Promise<ThemePackDef | null> {
  try {
    const zip = await JSZip.loadAsync(file);
    const manifestFile = zip.file('manifest.json');
    if (!manifestFile) return null;
    const text = await manifestFile.async('string');
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null;
    return parsed as ThemePackDef;
  } catch {
    return null;
  }
}
