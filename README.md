# FLOW-ANIMATION
UNTUK AGENT AI SEBELUM MEMULAI WAJIB BASA

- ARCHITECT.md
- WASIAT.md
- ROADMAP.md
- goldenrules.MD
- filtur.md
- 
JANGAN MULAI KERJAAN APAPUN SEBELUM BACA INI



Studio Peta 3D & Simulator Edukasi interaktif berbasis **browser lintas OS** (Windows, macOS, dan Linux) yang dibangun dengan React, TypeScript, Vite, Tailwind CSS, dan Three.js. Cocok untuk membuat konten **YouTube Kids Global**, **YouTube Shorts (`9:16`)**, dan **YouTube Live (`16:9`)**.

- Arsitektur teknis 5 pilar: [`doc/ARCHITECT.md`](./doc/ARCHITECT.md)
- Daftar lengkap fitur & inventaris aset: [`doc/filtur.md`](./doc/filtur.md)
- Aturan tertinggi arsitektur (Everything is Plugin): [`doc/goldenrules.md`](./doc/goldenrules.md)
- Roadmap refactor nano-modular: [`doc/ROADMAP.md`](./doc/ROADMAP.md)
- Panduan siaran OBS: [`doc/OBS_LIVE_GUIDE.md`](./doc/OBS_LIVE_GUIDE.md)
- Launcher desktop Linux/Windows: [`doc/DESKTOP_GUIDE.md`](./doc/DESKTOP_GUIDE.md)

---

## Menjalankan Proyek

```bash
npm install
npm run dev      # Jalankan server lokal di http://localhost:3000 (auto-sync semua pilar)
npm run lint     # Cek TypeScript (tsc --noEmit)
npm run build    # Build produksi ke folder dist/ (auto-sync semua pilar)
npm run desktop  # Jalankan via server desktop lokal ringan
```

Sinkronisasi manual per pilar:

```bash
npm run entities:sync   # Index src/entities/ & mirror MP3 → public/entities/
npm run weapons:sync    # Index src/weapons/ & mirror MP3 → public/weapons/
npm run props:sync      # Index src/props/ & validasi varian edukasi
npm run maps:sync       # Index src/maps/ (manifest, adSlots, lanes)
npm run modes:sync      # Index src/modes/ (24 folder mode)
npm run plugins:sync    # Index drop-in runtime public/plugins/
npm run music:sync      # Index public/music/
npm run sfx:sync        # Index public/sfx/manifest.json (v2)
```

Menjalankan unit test inti 5 pilar & sistem utama:

```bash
npx --yes tsx --test \
  src/entities/entities.test.ts \
  src/weapons/weapons.test.ts \
  src/props/props.test.ts \
  src/maps/maps.test.ts \
  src/modes/modes.test.ts \
  src/sim/adBillboards.test.ts \
  src/sim/adPlatform.test.ts \
  src/sim/modeSandbox.test.ts
```

---

## Cara Membuat Map Baru

Ada **2 cara** membuat map baru: **tanpa kode (Editor / Upload `.ZIP`)** atau **melalui folder map modular**.

### Cara 1 — Tanpa Kode (Edit di Studio atau Upload `.ZIP`)
1. Buka tab **`PETA`**, pilih salah satu dari **25 peta** bawaan (`21` standar + `4` Kids Live).
2. Ubah lanskap lewat tab **`LANSKAP`** & **`SKETCH`**, lalu susun objek dari dock bawah.
3. Simpan sebagai slot baru lewat tombol **Simpan Peta**, atau ekspor lewat tab **`BACKUP`**.
4. Untuk import map eksternal (`.glb` + `manifest.json` dalam `.zip`), klik **`Upload 3D`** di dock bawah:
   ```json
   {
     "manifestType": "map",
     "version": 1,
     "name": "Kota Pelangi",
     "targetSize": 320,
     "waterLevel": null,
     "skyHorizon": "#bae6fd",
     "spawn": { "x": 0, "y": 1, "z": 10 }
   }
   ```

### Cara 2 — Folder Map Modular (`src/maps/<id>/`)
Duplikasi salah satu folder map (mis. `src/maps/padang/`) menjadi `src/maps/<id>/`:
- `manifest.json` — metadata & konfigurasi bioma/preset (`kind`: `"standard"` atau `"kids"`)
- `adSlots.json` — **6 slot reklame terkalibrasi** (`4 × 16:9` sisi jalan + `2 × 9:16` overhead gate Shorts)
- `lanes.json` — koridor kering/datar bebas rintangan & zona branding
- `index.ts` — fungsi `sampleTerrain()` & `buildObjects()`

Jalankan `npm run maps:sync` (atau otomatis saat `npm run dev` / `npm run build`).

---

## Cara Membuat Entitas, Prop, Senjata & Mode Baru

### 1. Entitas Bergerak (`src/entities/<bucket>/<id>/`)
Bucket tersedia: `vehicles`, `trailers`, `aircraft`, `characters`, `animals`.
1. Duplikasi salah satu folder entitas menjadi `src/entities/<bucket>/<id>/`:
   - `manifest.json` — metadata, kategori, interaksi, suara, senjata default
   - `model.ts` — builder geometri Three.js (arah depan lokal **`-Z`**)
   - `sfx/` — file audio MP3 unik (otomatis di-mirror ke `public/entities/<id>/`)
2. Jalankan `npm run entities:sync`. Entitas otomatis terdaftar di `src/objects/registry.ts`.

### 2. Objek Mati, Edukasi & Fasilitas (`src/props/<group>/<id>/`)
Grup tersedia: `edu`, `facilities`, `interactive`, `buildings`, `nature`, `surfaces`.
1. Duplikasi folder prop menjadi `src/props/<group>/<id>/` berisi `manifest.json`, `model.ts`, dan (opsional) `variants/*.json` untuk variasi edukasi.
2. Jalankan `npm run props:sync` (memvalidasi kelengkapan `labelId`/`labelEn`/`color` pada varian edukasi).

### 3. Senjata & Ledakan (`src/weapons/<id>/`)
1. Duplikasi folder senjata menjadi `src/weapons/<id>/`:
   - `manifest.json` — stat senjata, visual, dan `explosionPreset` (dari 10 preset ledakan)
   - `sfx/` — `fire.mp3`, `explosion.mp3`, dan `impact.mp3` (otomatis di-mirror ke `public/weapons/<id>/`)
2. Jalankan `npm run weapons:sync`.

### 4. Mode Permainan (`src/modes/<id>/`)
1. Duplikasi folder mode menjadi `src/modes/<id>/` berisi `manifest.json` (aturan dunia, audio, kontrol, dan `ads`) serta `index.ts` (hook lifecycle `onEnter`/`onExit`).
2. Jalankan `npm run modes:sync`. Transisi antar mode dijaga otomatis oleh *Exclusive Single-Active-Mode Lock* di `src/modes/manager.ts`.

### 5. Tanpa Kode — Upload Model 3D (`.GLB` / `.glTF` / `.OBJ` / `.FBX` / `.ZIP`)
1. Klik **`Upload 3D`** di dock bawah untuk mengimpor model + opsional `manifest.json` (`"manifestType": "object"`).
2. Deteksi *socket* otomatis mengenali prefix: `wheel_`/`tire_`/`roda_`, `prop_`/`rotor_`/`baling_`, `headlight_`/`taillight_`, dan `lamp_`/`bulb_`.
3. Aset tersimpan permanen di tab **`KOLEKSI`** (IndexedDB).

---

## Catatan Penggunaan & Hak Cipta
- Pastikan semua model 3D eksternal dan file musik latar yang Anda unggah aman untuk publikasi/monetisasi.
- Untuk siaran YouTube Kids dengan OBS (`16:9` maupun `9:16` Shorts), ikuti checklist lengkap di [`doc/OBS_LIVE_GUIDE.md`](./doc/OBS_LIVE_GUIDE.md).
