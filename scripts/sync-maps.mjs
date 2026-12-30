import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const MAP_KINDS = new Set(['standard', 'kids']);
const AD_FORMATS = new Set(['16:9', '9:16']);
const AD_SLOT_KINDS = new Set(['side', 'shorts_gate']);
const AD_STYLES = new Set(['billboard', 'videotron', 'totem']);
const AD_MODES = new Set([
  'spell',
  'guess_sound',
  'colors',
  'az',
  'shapes',
  'quiz',
  'track',
  'battle',
  'free',
  'manual',
]);
const ALLOWED_MANIFEST_KEYS = new Set([
  'schemaVersion',
  'id',
  'kind',
  'order',
  'name',
  'description',
  'terrainPreset',
  'terrainSize',
  'gridRes',
  'waterLevel',
  'safeHalfM',
  'defaultTimeOfDay',
  'tags',
  'recommendedModes',
]);
const ALLOWED_SLOT_KEYS = new Set([
  'id',
  'format',
  'kind',
  'style',
  'x',
  'z',
  'headingRotY',
  'inwardTiltRad',
  'groundOffsetY',
  'maxScale',
  'clearanceRadius',
  'protected',
  'modes',
  'clearanceY',
  'driveHalfSpanM',
  'decalOffsetForwardM',
]);
const ID_RE = /^[a-z][a-z0-9_]*$/;

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

export function syncMaps(customRootDir = rootDir) {
  const mapsDir = path.join(customRootDir, 'src/maps');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();
  let totalSlots = 0;
  let totalLanes = 0;

  if (fs.existsSync(mapsDir)) {
    const entries = fs
      .readdirSync(mapsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== 'shared' && !e.name.startsWith('.') && !e.name.startsWith('_'))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const ent of entries) {
      const id = ent.name;
      const dir = path.join(mapsDir, id);
      const manifestPath = path.join(dir, 'manifest.json');
      const adSlotsPath = path.join(dir, 'adSlots.json');
      const lanesPath = path.join(dir, 'lanes.json');
      const indexPath = path.join(dir, 'index.ts');

      if (!ID_RE.test(id)) errors.push(`[${id}] invalid folder id`);
      for (const [label, fp] of [
        ['manifest.json', manifestPath],
        ['adSlots.json', adSlotsPath],
        ['lanes.json', lanesPath],
        ['index.ts', indexPath],
      ]) {
        if (!fs.existsSync(fp)) errors.push(`[${id}] missing ${label}`);
      }
      if (
        !fs.existsSync(manifestPath) ||
        !fs.existsSync(adSlotsPath) ||
        !fs.existsSync(lanesPath) ||
        !fs.existsSync(indexPath)
      ) {
        continue;
      }

      let manifest;
      let adSlots;
      let lanes;
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        adSlots = JSON.parse(fs.readFileSync(adSlotsPath, 'utf8'));
        lanes = JSON.parse(fs.readFileSync(lanesPath, 'utf8'));
      } catch (err) {
        errors.push(`[${id}] invalid JSON: ${err.message}`);
        continue;
      }

      // Manifest validation
      for (const k of Object.keys(manifest)) {
        if (!ALLOWED_MANIFEST_KEYS.has(k)) errors.push(`[${id}/manifest] unknown key "${k}"`);
      }
      if (manifest.schemaVersion !== 1) errors.push(`[${id}/manifest] schemaVersion must equal 1`);
      if (manifest.id !== id) errors.push(`[${id}/manifest] id "${manifest.id}" != folder "${id}"`);
      if (!MAP_KINDS.has(manifest.kind)) errors.push(`[${id}/manifest] invalid kind "${manifest.kind}"`);
      if (typeof manifest.terrainSize !== 'number' || manifest.terrainSize < 64) {
        errors.push(`[${id}/manifest] invalid terrainSize`);
      }
      if (typeof manifest.safeHalfM !== 'number' || manifest.safeHalfM <= 16 || manifest.safeHalfM >= manifest.terrainSize / 2) {
        errors.push(`[${id}/manifest] safeHalfM must be inside (16, terrainSize/2)`);
      }
      if (seenIds.has(id)) {
        errors.push(`[${id}] duplicate map id`);
        continue;
      }
      seenIds.add(id);

      // Ad slots validation
      if (adSlots.schemaVersion !== 1) errors.push(`[${id}/adSlots] schemaVersion must equal 1`);
      if (adSlots.mapId !== id) errors.push(`[${id}/adSlots] mapId "${adSlots.mapId}" != "${id}"`);
      const zones = Array.isArray(adSlots.brandingExclusionZones) ? adSlots.brandingExclusionZones : [];
      if (zones.length < 2) errors.push(`[${id}/adSlots] must declare >= 2 brandingExclusionZones`);
      const slots = Array.isArray(adSlots.slots) ? adSlots.slots : [];
      const slotIds = new Set();
      let has16x9 = false;
      let has9x16 = false;
      let coversBattle = false;
      let coversTrack = false;
      let coversFree = false;

      for (const s of slots) {
        for (const k of Object.keys(s)) {
          if (!ALLOWED_SLOT_KEYS.has(k)) errors.push(`[${id}/adSlots/${s.id}] unknown key "${k}"`);
        }
        if (typeof s.id !== 'string' || !s.id.trim()) {
          errors.push(`[${id}/adSlots] slot missing id`);
          continue;
        }
        if (slotIds.has(s.id)) errors.push(`[${id}/adSlots] duplicate slot id "${s.id}"`);
        slotIds.add(s.id);
        if (!AD_FORMATS.has(s.format)) errors.push(`[${id}/adSlots/${s.id}] invalid format "${s.format}"`);
        if (!AD_SLOT_KINDS.has(s.kind)) errors.push(`[${id}/adSlots/${s.id}] invalid kind "${s.kind}"`);
        if (!AD_STYLES.has(s.style)) errors.push(`[${id}/adSlots/${s.id}] invalid style "${s.style}"`);
        if (s.format === '16:9') has16x9 = true;
        if (s.format === '9:16') has9x16 = true;
        if (Math.abs(s.x) > manifest.safeHalfM + 0.01 || Math.abs(s.z) > manifest.safeHalfM + 0.01) {
          errors.push(`[${id}/adSlots/${s.id}] out of safeHalfM (${manifest.safeHalfM}): (${s.x}, ${s.z})`);
        }
        for (const z of zones) {
          const d = Math.hypot(s.x - z.x, s.z - z.z);
          if (d + 0.01 < z.radius) {
            errors.push(`[${id}/adSlots/${s.id}] intrudes branding zone ${z.id} (${d.toFixed(1)}m < ${z.radius}m)`);
          }
        }
        if (!Array.isArray(s.modes) || s.modes.length === 0) {
          errors.push(`[${id}/adSlots/${s.id}] modes must be non-empty array`);
        } else {
          for (const m of s.modes) {
            if (!AD_MODES.has(m)) errors.push(`[${id}/adSlots/${s.id}] invalid mode "${m}"`);
            if (m === 'battle') coversBattle = true;
            if (m === 'track') coversTrack = true;
            if (m === 'free' || m === 'manual') coversFree = true;
          }
        }
      }
      if (!has16x9) errors.push(`[${id}/adSlots] missing 16:9 side slot`);
      if (!has9x16) errors.push(`[${id}/adSlots] missing 9:16 shorts_gate slot`);
      if (!coversBattle) errors.push(`[${id}/adSlots] no slot covers "battle" mode`);
      if (!coversTrack) errors.push(`[${id}/adSlots] no slot covers "track" mode`);
      if (!coversFree) errors.push(`[${id}/adSlots] no slot covers "free"/"manual" mode`);

      // Lanes validation
      if (lanes.schemaVersion !== 1) errors.push(`[${id}/lanes] schemaVersion must equal 1`);
      if (lanes.mapId !== id) errors.push(`[${id}/lanes] mapId "${lanes.mapId}" != "${id}"`);
      const laneList = Array.isArray(lanes.lanes) ? lanes.lanes : [];
      if (laneList.length === 0) errors.push(`[${id}/lanes] must declare >= 1 lane`);
      for (const ln of laneList) {
        if (!Array.isArray(ln.points) || ln.points.length < 2) {
          errors.push(`[${id}/lanes/${ln.id}] must have >= 2 points`);
        }
        if (!slotIds.has(ln.pair16x9SlotId)) {
          errors.push(`[${id}/lanes/${ln.id}] pair16x9SlotId "${ln.pair16x9SlotId}" not found in adSlots.json`);
        }
        if (!slotIds.has(ln.pair9x16SlotId)) {
          errors.push(`[${id}/lanes/${ln.id}] pair9x16SlotId "${ln.pair9x16SlotId}" not found in adSlots.json`);
        }
      }

      totalSlots += slots.length;
      totalLanes += laneList.length;
      bundles.push({ id, manifest, adSlots, lanes });
    }
  }

  if (errors.length > 0) {
    throw new Error(`Map Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => (a.manifest.order - b.manifest.order) || a.id.localeCompare(b.id));

  const imports = bundles.map((b, i) => `import mapPlugin_${i}_${b.id} from './${b.id}/index.ts';`);
  const idsLiteral = bundles.map((b) => JSON.stringify(b.id)).join(', ');
  const manifestLines = bundles.map(
    (b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.manifest, null, 2).replace(/\n/g, '\n  ')},`,
  );
  const slotLines = bundles.map(
    (b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.adSlots, null, 2).replace(/\n/g, '\n  ')},`,
  );
  const laneLines = bundles.map(
    (b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.lanes, null, 2).replace(/\n/g, '\n  ')},`,
  );
  const pluginLines = bundles.map((b, i) => `  mapPlugin_${i}_${b.id},`);

  const content = `// AUTO-GENERATED by scripts/sync-maps.mjs — DO NOT EDIT MANUALLY.
// Source of truth: src/maps/<id>/{manifest.json,adSlots.json,lanes.json,terrain.ts,layout.ts,index.ts}
import type { MapAdSlotsFile, MapLanesFile, MapManifest, MapPlugin } from './types.ts';
${imports.join('\n')}

export const MAP_IDS: readonly string[] = [${idsLiteral}];

export const MAP_MANIFESTS: Readonly<Record<string, MapManifest>> = {
${manifestLines.join('\n')}
};

export const MAP_AD_SLOTS: Readonly<Record<string, MapAdSlotsFile>> = {
${slotLines.join('\n')}
};

export const MAP_LANES: Readonly<Record<string, MapLanesFile>> = {
${laneLines.join('\n')}
};

export const MAP_BUNDLE_PLUGINS: readonly MapPlugin[] = [
${pluginLines.join('\n')}
];
`;

  const changed = writeIfChanged(path.join(mapsDir, 'registry.generated.ts'), content);
  return { mapCount: bundles.length, slotCount: totalSlots, laneCount: totalLanes, changed };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncMaps();
    console.log(
      `[sync-maps] ${res.mapCount} map bundle(s), ${res.slotCount} precision ad slot(s), ${res.laneCount} lane(s)${res.changed ? ' (updated)' : ''}`,
    );
  } catch (err) {
    console.error(`[sync-maps] ERROR: ${err.message}`);
    process.exit(1);
  }
}
