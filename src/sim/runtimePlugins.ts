export interface RuntimePluginEntry {
  id: string;
  name: string;
  kind: 'object' | 'map' | 'theme' | string;
  url: string;
  file?: string;
  ext?: string;
  version?: string;
  description?: string;
}

export interface RuntimePluginIndex {
  schemaVersion?: number;
  plugins?: RuntimePluginEntry[];
  objects?: RuntimePluginEntry[];
  maps?: RuntimePluginEntry[];
}

export async function fetchRuntimePluginIndex(): Promise<RuntimePluginIndex> {
  try {
    const res = await fetch('/plugins/index.json', { cache: 'no-store' });
    if (!res.ok) return { plugins: [], objects: [], maps: [] };
    const data = await res.json();
    return {
      schemaVersion: data?.schemaVersion ?? 1,
      plugins: Array.isArray(data?.plugins) ? data.plugins : [],
      objects: Array.isArray(data?.objects) ? data.objects : [],
      maps: Array.isArray(data?.maps) ? data.maps : [],
    };
  } catch {
    return { plugins: [], objects: [], maps: [] };
  }
}

export async function downloadRuntimePluginFile(urlOrEntry: string | RuntimePluginEntry): Promise<File> {
  const url = typeof urlOrEntry === 'string' ? urlOrEntry : urlOrEntry.url;
  const name = typeof urlOrEntry === 'string' ? (url.split('/').pop() || 'plugin.glb') : (urlOrEntry.file || `${urlOrEntry.id}${urlOrEntry.ext || '.glb'}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengunduh plugin: ${res.status}`);
  const blob = await res.blob();
  return new File([blob], name, { type: blob.type || 'application/octet-stream' });
}
