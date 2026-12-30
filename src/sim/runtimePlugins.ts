export interface RuntimePluginEntry {
  id: string;
  name: string;
  kind: 'object' | 'map' | 'theme' | string;
  url: string;
  version?: string;
  description?: string;
}

export interface RuntimePluginIndex {
  schemaVersion?: number;
  plugins: RuntimePluginEntry[];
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

export async function downloadRuntimePluginFile(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}
