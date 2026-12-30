# FLOW-ANIMATION — Arsitektur Teknis

Dokumen ini menjelaskan **arsitektur teknis 5-Pilar Nano-Modular** yang aktif di **FLOW-ANIMATION** (aplikasi web 3D Map Studio & Simulator Edukasi YouTube Kids lintas OS — Windows, macOS, dan Linux). Untuk daftar lengkap seluruh fitur dan inventaris aset, lihat [`filtur.md`](./filtur.md).

---

## 1. Gambaran Teknologi (Tech Stack)

- **UI Framework:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `lucide-react`
- **3D Engine:** Three.js (`^0.188.0`, WebGL, `OrbitControls`, `RoomEnvironment`, shadow mapping, `TubeGeometry`, procedural `CanvasTexture`, `RealisticVfxSystem`, `WeaponVisualSystem`)
- **Import 3D & Paket Pluggable:** `GLTFLoader`, `OBJLoader`, `FBXLoader`, `JSZip` (ekstraksi `.zip` + validasi `manifest.json`)
- **Audio Nyata & Hybrid:** Web Audio API multi-layer + **51 MP3 entitas unik** (`public/entities/`) + **105 MP3 senjata unik** (`public/weapons/`, Mixkit, nol `null`) + **235 file `public/sfx/`** (222 MP3 edukasi Neural TTS + 13 WAV aksi dengan *audio stitching*) + **4 track `public/music/`** + Web Speech API (`speechSynthesis`, khusus pengecualian dinamis) + *auto-ducking* + **Rekam Aman (No-TTS)**
- **PWA & Offline:** `vite-plugin-pwa` (Workbox *autoUpdate*, limit cache `8 MB`, ikon maskable & Apple Touch Icon, indikator offline)
- **Penyimpanan Lokal:** `localStorage` (autosave, daftar peta, playlist kata, branding, mode Eco GPU) & `IndexedDB` (model 3D biner kustom)
- **Pengujian Otomatis:** `node:test` + `tsx` (**51 file unit test** di `src/` + `scripts/desktop-server.test.mjs`)

---

## 2. Arsitektur 5 Pilar Nano-Modular

Setiap domain konten utama dipisahkan ke foldernya masing-masing, membawa `manifest.json` + aset/audio lokalnya sendiri, dan diindeks otomatis saat `predev` / `prebuild` lewat `scripts/sync-*.mjs`.

| Pilar | Folder | Isi Aktual | Generator Otomatis | Output Registry |
|---|---|---|---|---|
| **1. Entitas Bergerak** | `src/entities/<bucket>/<id>/` | **51** entitas (`vehicles`: 21, `trailers`: 2, `aircraft`: 3, `characters`: 9, `animals`: 16) + **51 MP3 unik** | `scripts/sync-entities.mjs` (`npm run entities:sync`) | `src/entities/registry.generated.ts` + mirror `public/entities/` |
| **2. Senjata & Ledakan** | `src/weapons/<id>/` | **35** senjata unik + **10** preset ledakan + **105 MP3 Mixkit unik** (`fire`/`explosion`/`impact`) | `scripts/sync-weapons.mjs` (`npm run weapons:sync`) | `src/weapons/registry.generated.ts` + mirror `public/weapons/` |
| **3. Objek Mati & Edu** | `src/props/<group>/<id>/` | **28** prop (`edu`: 3, `facilities`: 5, `interactive`: 9, `buildings`: 4, `nature`: 3, `surfaces`: 4) + **56 varian JSON** (`A–Z`, `1–20`, 10 bentuk) | `scripts/sync-props.mjs` (`npm run props:sync`) | `src/props/registry.generated.ts` |
| **4. Peta & Reklame** | `src/maps/<id>/` | **25** peta (`21` standar + `4` Kids Live) + **150 `adSlots` presisi** (`16:9` & `9:16`) + **25 `lanes.json`** | `scripts/sync-maps.mjs` (`npm run maps:sync`) | `src/maps/registry.generated.ts` |
| **5. Mode Permainan** | `src/modes/<id>/` | **24** folder mode (**20** aktif + **4** rencana) + `ModeManager` (*Exclusive Single-Active-Mode Lock*) | `scripts/sync-modes.mjs` (`npm run modes:sync`) | `src/modes/registry.generated.ts` |

> **Gabungan Plugin Objek:** `src/objects/registry.ts` menyatukan `51` entitas + `28` prop menjadi **79 `OBJECT_PLUGINS`** tanpa duplikasi ID.

---

## 3. Struktur Direktori

```text
/
├── index.html                        # Entry HTML & metadata aplikasi
├── package.json                      # Skrip sync, dev, build, lint, desktop, preview
├── metadata.json                     # Metadata aplikasi
├── vite.config.ts                    # Konfigurasi Vite, Tailwind v4 & Workbox PWA (8 MB)
├── tsconfig.json                     # Konfigurasi TypeScript
├── README.md                         # Panduan menjalankan app & membuat map/entitas/prop baru
├── doc/                              # Seluruh dokumentasi teknis, aturan, roadmap & panduan
│   ├── ARCHITECT.md                  # Dokumen arsitektur teknis (file ini)
│   ├── filtur.md                     # Inventaris lengkap fitur aktual & backlog asli
│   ├── goldenrules.md                # Hukum Tertinggi: 1 File 1 Fungsi & Everything is Plugin
│   ├── ROADMAP.md                    # Peta jalan razia monolitik & refactor nano-modular
│   ├── OBS_LIVE_GUIDE.md             # Panduan streaming YouTube Live / Shorts dengan OBS
│   ├── DESKTOP_GUIDE.md              # Panduan launcher desktop Linux & Windows
│   ├── AUDIO_MAP.md                  # Pemetaan event ke folder audio public/sfx/
│   ├── LISTVOICE.md                  # Daftar folder suara & status pengisian
│   ├── TTS_VOICE_LIST.md             # Daftar titik TTS & migrasi audio hybrid
│   ├── SOUND_LANGKAH_CHECKLIST.md    # Checklist suara langkah/gerak
│   ├── object.md                     # Referensi inventaris objek
│   └── senjata.md                    # Referensi inventaris senjata
├── scripts/
│   ├── sync-entities.mjs             # Index 51 entitas & mirror MP3 → public/entities/
│   ├── sync-weapons.mjs              # Index 35 senjata & mirror MP3 → public/weapons/
│   ├── sync-props.mjs                # Index 28 prop & validasi 56 varian edukasi
│   ├── sync-maps.mjs                 # Index 25 map, adSlots.json & lanes.json
│   ├── sync-modes.mjs                # Index 24 folder mode & manifest
│   ├── sync-plugins.mjs              # Index runtime public/plugins/index.json
│   ├── sync-music.mjs                # Index musik latar public/music/
│   ├── sync-sfx.mjs                  # Index rekursif public/sfx/manifest.json (v2)
│   ├── generate-sfx-ai.mjs           # Generator SFX edukasi via Gemini API
│   ├── generate-sfx-free.mjs         # Generator MP3 edukasi Neural TTS (ffmpeg normalized)
│   ├── desktop-server.mjs            # Server desktop lokal ringan (Range audio + live scan)
│   └── desktop-server.test.mjs       # Unit test server desktop
├── public/
│   ├── entities/                     # Mirror MP3 entitas (gitignored, auto-generated)
│   ├── weapons/                      # Mirror MP3 senjata (gitignored, auto-generated)
│   ├── sfx/                          # 235 file audio aksi & edukasi (manifest.json v2)
│   ├── music/                        # 4 track musik latar otomatis
│   └── plugins/                      # Folder drop-in runtime (.glb/.zip & .json)
└── src/
    ├── main.tsx                      # Entry point React
    ├── index.css                     # Styling global Tailwind CSS v4
    ├── App.tsx                       # Orkestrator state, modal, pintasan, adSurfaceMode, overlay
    ├── entities/                     # Pilar 1: 51 entitas bergerak + loader + test
    │   ├── types.ts | loader.ts | registry.generated.ts | entities.test.ts
    │   └── <vehicles|trailers|aircraft|characters|animals>/<id>/{manifest.json,model.ts,sfx/}
    ├── weapons/                      # Pilar 2: 35 senjata + 10 preset ledakan + test
    │   ├── types.ts | loader.ts | registry.generated.ts | weapons.test.ts
    │   └── <id>/{manifest.json,sfx/{fire,explosion,impact}.mp3}
    ├── props/                        # Pilar 3: 28 prop + 56 varian JSON + test
    │   ├── types.ts | loader.ts | registry.generated.ts | props.test.ts
    │   └── <edu|facilities|interactive|buildings|nature|surfaces>/<id>/{manifest.json,model.ts,variants/}
    ├── maps/                         # Pilar 4: 25 map + 150 adSlots + 25 lanes + test
    │   ├── types.ts | shared.ts | loader.ts | registry.ts | registry.generated.ts | maps.test.ts
    │   └── <id>/{manifest.json,adSlots.json,lanes.json,index.ts}
    ├── modes/                        # Pilar 5: 24 mode + Exclusive Single-Active-Mode Lock + test
    │   ├── types.ts | defaults.json | manager.ts | loader.ts | registry.generated.ts | modes.test.ts
    │   └── <id>/{manifest.json,index.ts}
    ├── objects/                      # Registry gabungan: 51 entitas + 28 prop = 79 OBJECT_PLUGINS
    │   ├── types.ts | shared.ts | index.ts | registry.ts
    ├── components/                   # 21 komponen UI (EditorDock, Inspector, HUD, Modals, ProStudio, AdBillboards, dll.)
    ├── engine/                       # SimulatorViewport, models, modelLoader, audio, realisticFx, weaponFx, adBillboards3d, neonPlanks, realisticCarParts, realisticTankParts, recordOverlays, assetLibrary
    └── sim/                          # Logika simulasi murni & unit test (physics, battle/v4, challengeModes, meleeDuel, edu, spelling, colorTunnel, carwash, playground, realism, traffic, adPlatform, adBillboards, adProofOfPlay, modeSandbox, weapons, weaponVisuals, sfxLibrary, musicLibrary, storage, youtubeStudio, dll.)
```

---

## 4. Alur Inti & Kontrak Antar Lapisan

### A. Pipeline Sinkronisasi Otomatis (`predev` & `prebuild`)
Setiap kali `npm run dev` atau `npm run build` dijalankan, seluruh skrip dijalankan berurutan:
1. `sync-plugins.mjs` → memindai drop-in runtime `public/plugins/index.json` (`0 objects, 0 maps` legacy).
2. `sync-entities.mjs` → membangun `src/entities/registry.generated.ts` & menyalin MP3 ke `public/entities/`.
3. `sync-weapons.mjs` → membangun `src/weapons/registry.generated.ts` & menyalin MP3 ke `public/weapons/`.
4. `sync-props.mjs` → membangun `src/props/registry.generated.ts` & memvalidasi `labelId`/`labelEn`/`color` pada 56 varian edukasi.
5. `sync-maps.mjs` → membangun `src/maps/registry.generated.ts` lengkap dengan `adSlots.json` & `lanes.json`.
6. `sync-modes.mjs` → membangun `src/modes/registry.generated.ts` dari 24 folder mode.
7. `sync-music.mjs` & `sync-sfx.mjs` → menyusun indeks audio runtime.

### B. Exclusive Single-Active-Mode Lock (`src/modes/manager.ts`)
Semua transisi mode melewati `ModeManager` dengan urutan deterministik agar audio, state, dan cache antar mode tidak pernah bocor atau bertabrakan:
```text
onExit(prevMode) → flushTransientAudio() → clearTransientCaches() → onEnter(nextMode)
```
`src/sim/modeSandbox.ts` mengambil konfigurasi langsung dari `MODE_FOLDER_MANIFESTS` + `src/modes/defaults.json` serta mendukung alias lama (`battle → battle_manual`, `edu_spelling → edu_spell`, `edu_color_tunnel → edu_colors`).

### C. Arsitektur Reklame Terkalibrasi (SSOT)
- **Data Lokasi:** `src/maps/<id>/adSlots.json` (6 slot presisi per peta: `4 × 16:9` sisi jalan + `2 × 9:16` overhead gate Shorts) dan `lanes.json` (koridor kering/datar bebas rintangan & zona branding).
- **Resolver Tunggal:** `src/sim/adPlatform.ts` (policy & validasi) dan `src/sim/adBillboards.ts` (`computeCalibratedSlotPlacements`, `surfaceMode`, `mapAdSlots`).
- **Dukungan Mode Penuh:** `App.tsx` meneruskan `adSurfaceMode` eksplisit ke `SimulatorViewport.tsx` dan `adBillboards3d.ts` sehingga reklame muncul presisi di mode **Tempur (`battle_manual`/`battle_auto`)**, **Jalur (`track`)**, **Bebas (`free`)**, maupun **Edukasi** (`colors`, `spell`, `az`, `shapes`, `quiz`).
- **Analitik:** `src/sim/adProofOfPlay.ts` menghitung viewable impression (IAB/MRC) berbasis frustum kamera & ekspor CSV.

### D. Audio Pipeline Hybrid & Rekaman Video
- Semua sumber Web Audio (`entities`, `weapons`, `sfx`, `music`, SFX prosedural) terhubung ke bus independen (`musicBus` & `masterGain`) → `limiter` → `recordDest` agar rasio volume musik/game ikut terbakar ke `MP4`/`WebM` (`1080p`/`2K`/`4K`, `16:9` & `9:16` via `computeCoverCrop`).
- `drawStudioOverlaysOnCanvas` membakar HUD Edukasi, branding, subtitle, dan Battle HUD ke frame rekaman.
- Pengecualian TTS browser (`speechSynthesis`) hanya untuk input dinamis bebas (kata selesai dieja & nama ulang tahun kustom) dan otomatis dimatikan saat mode **Rekam Aman (No-TTS)** aktif.

---

## 5. Dokumen Terkait
- [`filtur.md`](./filtur.md) — Daftar lengkap seluruh fitur aktual, inventaris 5 pilar, dan daftar area pengembangan berikutnya.
- [`goldenrules.md`](./goldenrules.md) — Hukum Tertinggi (1 File = 1 Fungsi, Everything is Plugin) & Mode Sandbox.
- [`ROADMAP.md`](./ROADMAP.md) — Razia monolitik & progres refactor nano-modular.
- [`README.md`](../README.md) — Panduan menjalankan proyek, menambah map, entitas, prop, senjata, dan mode baru.
- [`OBS_LIVE_GUIDE.md`](./OBS_LIVE_GUIDE.md) — Checklist siaran YouTube Live / Shorts dengan OBS.
- [`DESKTOP_GUIDE.md`](./DESKTOP_GUIDE.md) — Panduan launcher desktop Linux & Windows.
- [`AUDIO_MAP.md`](./AUDIO_MAP.md) & [`TTS_VOICE_LIST.md`](./TTS_VOICE_LIST.md) — Pemetaan event SFX & titik suara hybrid.
