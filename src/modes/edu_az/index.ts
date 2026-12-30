import type { ModeFolderManifest, ModePlugin } from '../types.ts';
import rawManifest from './manifest.json' with { type: 'json' };

const manifest = rawManifest as ModeFolderManifest;

const plugin: ModePlugin = {
  id: manifest.id,
  manifest,
};

export default plugin;
