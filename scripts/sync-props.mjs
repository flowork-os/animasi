import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PROP_GROUPS = ['edu', 'nature', 'buildings', 'surfaces', 'interactive', 'facilities'];
const PROP_INTERACTIONS = new Set(['decor', 'static', 'surface', 'destructible', 'dynamic']);
const ALLOWED_PROP_KEYS = new Set([
  'schemaVersion', 'id', 'name', 'group', 'interaction', 'defaultColor',
  'defaultScale', 'halfExtents', 'mass', 'maxSpeed', 'variantCount', 'tags', 'description',
]);
const ALLOWED_VARIANT_KEYS = new Set([
  'schemaVersion', 'id', 'parentId', 'labelId', 'labelEn', 'color', 'audioId', 'audioEn', 'audioPhonics',
]);
const ID_RE = /^[a-z][a-z0-9_]*$/;
const VARIANT_ID_RE = /^[A-Za-z0-9_]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath)) {
    if (fs.readFileSync(filePath, 'utf8') === content) return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function hasAudioInSfxFolder(customRootDir, relKey) {
  const dir = path.join(customRootDir, 'public/sfx', relKey);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return false;
  return fs.readdirSync(dir).some((f) => /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(f));
}

export function syncProps(customRootDir = rootDir) {
  const propsDir = path.join(customRootDir, 'src/props');
  const errors = [];
  const bundles = [];
  const seenIds = new Set();
  let totalVariants = 0;

  if (fs.existsSync(propsDir)) {
    for (const group of PROP_GROUPS) {
      const groupDir = path.join(propsDir, group);
      if (!fs.existsSync(groupDir) || !fs.statSync(groupDir).isDirectory()) continue;
      const entries = fs
        .readdirSync(groupDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
        .sort((a, b) => a.name.localeCompare(b.name));

      for (const ent of entries) {
        const id = ent.name;
        const propDir = path.join(groupDir, id);
        const manifestPath = path.join(propDir, 'manifest.json');
        const modelPath = path.join(propDir, 'model.ts');
        if (!fs.existsSync(manifestPath)) {
          errors.push(`[${group}/${id}] missing manifest.json`);
          continue;
        }
        if (!fs.existsSync(modelPath)) {
          errors.push(`[${group}/${id}] missing model.ts`);
          continue;
        }
        let raw;
        try {
          raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (err) {
          errors.push(`[${group}/${id}] invalid JSON: ${err.message}`);
          continue;
        }

        for (const k of Object.keys(raw)) {
          if (!ALLOWED_PROP_KEYS.has(k)) errors.push(`[${group}/${id}] unknown key "${k}"`);
        }
        if (raw.schemaVersion !== 1) errors.push(`[${group}/${id}] schemaVersion must equal 1`);
        if (typeof raw.id !== 'string' || !ID_RE.test(raw.id) || raw.id !== id) {
          errors.push(`[${group}/${id}] invalid or mismatched id "${String(raw.id)}"`);
        }
        if (raw.group !== group) errors.push(`[${group}/${id}] group "${String(raw.group)}" != "${group}"`);
        if (!PROP_INTERACTIONS.has(raw.interaction)) errors.push(`[${group}/${id}] invalid interaction "${String(raw.interaction)}"`);
        if (typeof raw.defaultColor !== 'string' || !HEX_RE.test(raw.defaultColor)) {
          errors.push(`[${group}/${id}] invalid defaultColor "${String(raw.defaultColor)}"`);
        }
        if (seenIds.has(raw.id)) {
          errors.push(`[${group}/${id}] duplicate prop id "${raw.id}"`);
          continue;
        }
        seenIds.add(raw.id);

        // Scan optional variants/*.json (used by letter_block, number_block, shape_block)
        const variants = [];
        const variantsDir = path.join(propDir, 'variants');
        if (fs.existsSync(variantsDir) && fs.statSync(variantsDir).isDirectory()) {
          const vFiles = fs.readdirSync(variantsDir).filter((f) => f.endsWith('.json')).sort();
          for (const vf of vFiles) {
            const expectedVid = vf.replace(/\.json$/, '');
            let vRaw;
            try {
              vRaw = JSON.parse(fs.readFileSync(path.join(variantsDir, vf), 'utf8'));
            } catch (err) {
              errors.push(`[${group}/${id}/variants/${vf}] invalid JSON: ${err.message}`);
              continue;
            }
            for (const k of Object.keys(vRaw)) {
              if (!ALLOWED_VARIANT_KEYS.has(k)) errors.push(`[${group}/${id}/variants/${vf}] unknown key "${k}"`);
            }
            if (vRaw.schemaVersion !== 1) errors.push(`[${group}/${id}/variants/${vf}] schemaVersion must be 1`);
            if (typeof vRaw.id !== 'string' || !VARIANT_ID_RE.test(vRaw.id) || vRaw.id !== expectedVid) {
              errors.push(`[${group}/${id}/variants/${vf}] invalid/mismatched variant id "${String(vRaw.id)}"`);
            }
            if (vRaw.parentId !== id) {
              errors.push(`[${group}/${id}/variants/${vf}] parentId "${String(vRaw.parentId)}" != "${id}"`);
            }
            if (typeof vRaw.labelId !== 'string' || !vRaw.labelId.trim()) {
              errors.push(`[${group}/${id}/variants/${vf}] labelId must be non-empty string`);
            }
            if (typeof vRaw.labelEn !== 'string' || !vRaw.labelEn.trim()) {
              errors.push(`[${group}/${id}/variants/${vf}] labelEn must be non-empty string`);
            }
            if (typeof vRaw.color !== 'string' || !HEX_RE.test(vRaw.color)) {
              errors.push(`[${group}/${id}/variants/${vf}] invalid color "${String(vRaw.color)}"`);
            }
            for (const ak of ['audioId', 'audioEn', 'audioPhonics']) {
              const av = vRaw[ak];
              if (av === null) continue;
              if (typeof av !== 'string' || !av.startsWith('edu/') || av.includes('..')) {
                errors.push(`[${group}/${id}/variants/${vf}] invalid ${ak}: "${String(av)}"`);
              } else if (!hasAudioInSfxFolder(customRootDir, av)) {
                errors.push(`[${group}/${id}/variants/${vf}] ${ak} folder missing audio: public/sfx/${av}`);
              }
            }
            variants.push(vRaw);
          }
        }
        if (variants.length !== raw.variantCount) {
          errors.push(`[${group}/${id}] variantCount (${raw.variantCount}) != actual variants (${variants.length})`);
        }
        totalVariants += variants.length;
        bundles.push({ group, id, manifest: raw, variants });
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Prop Bundle validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  bundles.sort((a, b) => a.id.localeCompare(b.id));

  const imports = bundles.map((b, i) => `import propModel_${i}_${b.id} from './${b.group}/${b.id}/model.ts';`);
  const idsLiteral = bundles.map((b) => JSON.stringify(b.id)).join(', ');
  const manifestLines = bundles.map(
    (b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.manifest, null, 2).replace(/\n/g, '\n  ')},`,
  );
  const modelLines = bundles.map((b, i) => `  ${JSON.stringify(b.id)}: propModel_${i}_${b.id},`);
  const variantLines = bundles
    .filter((b) => b.variants.length > 0)
    .map((b) => `  ${JSON.stringify(b.id)}: ${JSON.stringify(b.variants, null, 2).replace(/\n/g, '\n  ')},`);

  const content = `// AUTO-GENERATED by scripts/sync-props.mjs — DO NOT EDIT MANUALLY.
// Source of truth: src/props/<group>/<id>/{manifest.json,model.ts,variants/*.json}
import type { ObjectPlugin } from '../objects/types.ts';
import type { PropManifest, PropVariantManifest } from './types.ts';
${imports.join('\n')}

export const PROP_IDS: readonly string[] = [${idsLiteral}];

export const PROP_MANIFESTS: Readonly<Record<string, PropManifest>> = {
${manifestLines.join('\n')}
};

export const PROP_MODELS: Readonly<Record<string, ObjectPlugin>> = {
${modelLines.join('\n')}
};

export const PROP_VARIANTS: Readonly<Record<string, readonly PropVariantManifest[]>> = {
${variantLines.join('\n')}
};
`;

  const changed = writeIfChanged(path.join(propsDir, 'registry.generated.ts'), content);
  return { propCount: bundles.length, variantCount: totalVariants, changed };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  try {
    const res = syncProps();
    console.log(
      `[sync-props] ${res.propCount} prop bundle(s), ${res.variantCount} edu variant(s)${res.changed ? ' (updated)' : ''}`,
    );
  } catch (err) {
    console.error(`[sync-props] ERROR: ${err.message}`);
    process.exit(1);
  }
}
