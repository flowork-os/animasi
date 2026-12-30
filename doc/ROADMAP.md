# ROADMAP — Razia Monolitik & Refactor Nano-Modular ("Everything is Plugin")

> **Otoritas Tertinggi:** Wajib mematuhi **`goldenrules.md` Bagian 0** (**1 File = 1 Fungsi, Soft Cap `<= 150` baris, Hard Ceiling `<= 250` baris, Plug & Play — "Everything is Plugin"**).
> **Aturan Eksekusi:** **Zero Monolith Growth** — dilarang menambah kode fitur baru ke file `>= 300` baris sebelum diekstrak menjadi plugin/modul kecil tersendiri.

---

## Ringkasan Hasil Razia Monolitik (Terverifikasi)

Total file non-test & non-generated yang diaudit di `src/` dan `scripts/`: **`269` file** (per update terakhir `npm run audit:monoliths`).

| Kategori | Ambang Baris | Jumlah File | Status |
|---|---|---|---|
| **P0 — Mega-Monoliths** | `>= 1.000` baris | **9 file** *(turun dari 11)* | Prioritas Kritis |
| **P1 — Heavy Monoliths** | `500 – 999` baris | **32 file** | Prioritas Tinggi |
| **P2 — Oversized Modules** | `300 – 499` baris | **26 file** (`22` di `src/` + `4` di `scripts/`) | Prioritas Menengah |
| **Total Pelanggaran (`>= 300`)** | `>= 300` baris | **67 file** *(turun dari 69)* | Target turun ke **`0` file** |

*(Catatan: `src/entities/registry.generated.ts` — `1.886` baris adalah file auto-generated, dikecualikan dari batas manual, namun tetap dipantau untuk opsi lazy dynamic import bila ukuran bundle membesar.)*

---

## Definition of Done (Wajib Per File yang Dipecah)

- [ ] Setiap file hasil pecahan punya **1 fungsi / 1 tanggung jawab** yang jelas.
- [ ] Ukuran file hasil pecahan **`<= 250` baris** (target ideal **`<= 150` baris**).
- [ ] Logika murni (`src/sim/`) bebas import `three`/DOM/React dan disertai unit test `node:test`.
- [ ] `tsc --noEmit` (`lint_applet`) dan `npm run build` (`compile_applet`) **0 error**.
- [ ] Perilaku runtime tetap identik (tidak ada regresi fitur, audio, reklame, kamera, maupun rekaman).
- [ ] Nol import menggantung dan nol duplikasi kode.

---

## Fase 0 — Guardrail & Audit Otomatis (Penjaga Hukum Tertinggi) — SELESAI

- [x] Buat `scripts/audit-monoliths.mjs` (`123` baris) untuk memindai seluruh file non-generated dan menampilkan daftar pelanggaran `>= 300` baris secara otomatis.
- [x] Tambahkan baseline *line-budget ratchet* (`scripts/monolith-baseline.json`) agar 68 file lama **tidak boleh bertambah panjang**, dan file baru otomatis ditolak jika melewati `250` baris.
- [x] Tambah perintah npm script `"audit:monoliths"` di `package.json`.

---

## Fase 1 (P0) — Pecah 5 Mega-Monolith Inti

### 1.1 `src/engine/SimulatorViewport.tsx` — **14.030 baris | 3 exp | 641 KB**
Target: shell orkestrasi tipis (`<= 250` baris) yang memuat plugin-plugin engine berikut:
- [ ] `terrainRuntime.ts` — terrain mesh, sculpt, craters (ref L724, L857, L3258, L3824)
- [ ] `vfxRuntime.ts` — partikel & efek visual panggung (ref L1080)
- [ ] `neonBrandingRuntime.ts` — pemasangan & update plang branding neon (ref L1722, L3425, L5564, L11702)
- [ ] `adBillboardsRuntime.ts` — spawn, surface slot, smash & zoom reklame (ref L1731, L5747, L10977)
- [ ] `objectRigRuntime.ts` — rig objek & map fisika (ref L2263)
- [ ] `spellingTrackRuntime.ts` — lintasan & panggung Eja Kata (ref L2461, L2926, L6389, L6622)
- [ ] `battleRuntime/` — plugin arena, AI, manual, combat, v4 (ref L2678, L8116, L8172, L8834, L9238)
- [ ] `recordingRuntime.ts` — multi-layer canvas & video recorder (ref L3115, L3121, L4879, L4897, L13900)
- [ ] `vehicleControlRuntime.ts` — masuk/keluar kendaraan & hitch trailer (ref L4754, L4798, L10934)
- [ ] `colorTunnelRuntime.ts` — lorong warna & garasi sortir (ref L5969, L6001, L12851, L12919)
- [ ] `playgroundRescueRuntime.ts` — playground, carwash & dispatch ambulans (ref L6032, L11851, L11932, L12757, L13042)
- [ ] `quizSeekerRuntime.ts` — kuis "Find It!" & beacon (ref L6706, L13329)
- [ ] `trafficCollisionRuntime.ts` — traffic otonom, makhluk & all-pairs collision (ref L7269, L7427, L7772, L7846)
- [ ] `dayNightRuntime.ts` — siklus siang-malam otomatis (ref L10093)
- [ ] `cameraDirectorRuntime.ts` — preset, auto-orbit & integrasi `adZoomDirector` (ref L10962, L11496, L13214)
- [ ] `dynamicPhysicsRuntime.ts` — bola fisika, flip kartun, penyok, proyektil (ref L11577, L12097, L12129, L12244)
- [ ] `guessSoundRuntime.ts` — panggung & kamera Tebak Suara (ref L13513, L13569)

### 1.2 `src/App.tsx` — **5.730 baris | 0 exp | 217,2 KB**
Target: root tipis (`<= 250` baris) dengan state/handler dipecah ke hook & plugin konteks:
- [ ] `usePersistedStudioState.ts` — load/save `localStorage` & migrasi default
- [ ] `useModeLockController.ts` — transisi tunggal `deactivateAllModesExcept()` & profil sandbox aktif
- [ ] `useBattleLauncher.ts` — start/stop battle, default `awenkaudico`, batch Shorts
- [ ] `useEduModeHandlers.ts` — handler Eja Kata, Kuis, Tebak Suara, Color Tunnel
- [ ] `useAdConfigController.ts` — config reklame, `adSurfaceMode`, slot override
- [ ] `useRecordingController.ts` — start/stop rekam, aspek rasio, export overlay
- [ ] `useKeyboardShortcuts.ts` — shortcut global editor/play/battle
- [ ] `StudioModalsHost.tsx` — registry render semua modal secara lazy/plug-and-play

### 1.3 `src/engine/audio.ts` — **4.365 baris | 12 exp | 158,6 KB**
Target: facade tipis `StudioAudioEngine` (`<= 200` baris) yang merakit sub-plugin audio:
- [ ] `audioBuses.ts` — WebAudio context, limiter, `recordDest`, ducking & sandbox sub-bus (ref L1074–1467)
- [ ] `audioMusicPlayer.ts` — buffer musik latar & crossfade (ref L228–351)
- [ ] `audioSfxLibrary.ts` — pemutar folder SFX & cache buffer (ref L814–946)
- [ ] `audioEngineLoops.ts` — loop mesin kendaraan & derik trailer (ref L1590–1893)
- [ ] `audioWorldSfx.ts` — klakson, benturan, playground, tabrakan (ref L2047–2257)
- [ ] `audioVocalReactions.ts` — reaksi vokal & teriakan (ref L2295–2457)
- [ ] `audioEduVoice.ts` — cue edukasi & stitching audio kata/kalimat (ref L2461–3185)
- [ ] `audioGuessSound.ts` — slot audio entitas & panggung Tebak Suara (ref L3209–3548)
- [ ] `audioSpeechPhonics.ts` — fallback phonics & speech global (ref L3555–3596)

### 1.4 `src/sim/adBillboards.ts` — **SELESAI (`1.967` → `98` baris barrel + 12 nano-modul `<= 243` baris)**
Target: barrel export tipis + sub-modul murni (`src/sim/adBillboards/`):
- [x] `types.ts` (`178` baris) — tipe & interface murni
- [x] `constants.ts` (`125` baris) — konstanta, `AD_STYLE_DIMS`, default config
- [x] `normalize.ts` (`192` baris) — RNG, sanitasi, proteksi, import/export JSON
- [x] `mediaFit.ts` (`121` baris) — fit media, UV cover/contain, collider
- [x] `pool.ts` (`139` baris) — expand, interleave, branding zone & spacing psikologi
- [x] `placementHelpers.ts` (`230` baris) — anchor sisi, wash station, arch & Shorts gate/decal
- [x] `quizSelection.ts` (`103` baris) — urutan & siklus Find It! (`quiz`)
- [x] `eduModeRules.ts` (`216` baris) — aturan eksak 5 mode edu (`spell`, `az`, `shapes`, `colors`, `quiz`)
- [x] `eduFallbackRoutes.ts` (`191` baris) — route/seek-corridor fallback & `computeEduStrategicPlacements`
- [x] `washAndSlots.ts` (`243` baris) — stasiun cuci, `adSlots.json` & ring fallback permukaan
- [x] `scatterPlacement.ts` (`159` baris) — dispatcher `computeAdBillboardPlacements` & ring/cluster/random
- [x] `smashPhysics.ts` (`127` baris) — fisika roboh/topple billboard

### 1.5 `src/sim/battle.ts` — **SELESAI (`1.487` → `142` baris barrel + 11 nano-modul `<= 232` baris)**
Target: barrel export tipis + sub-modul murni (`src/sim/battle/`):
- [x] `types.ts` (`232` baris) — seluruh tipe & interface tempur
- [x] `constants.ts` (`135` baris) — konstanta, `DEFAULT_HERO_USERNAME`, default centang penuh
- [x] `predicates.ts` (`73` baris) — klasifikasi entitas tempur & hero
- [x] `ninjaLeap.ts` (`104` baris) — combo & kinematika lompat-tebas Ninja
- [x] `zones.ts` (`141` baris) — zona arena, hash, patroli & sebaran spawn
- [x] `targeting.ts` (`183` baris) — pemilih target, bidik sniper & kamera fokus Shorts
- [x] `movementAi.ts` (`129` baris) — AI gerak (`chase`, `roam_fire`, `retreat_fire`) & pitch proyektil
- [x] `combat.ts` (`170` baris) — damage, wave, cover, chain blast, ragdoll & summon boss
- [x] `director.ts` (`112` baris) — state machine Auto-Director
- [x] `shortsAndEvents.ts` (`141` baris) — skin hero, one-click/batch Shorts, chase, airdrop & airstrike
- [x] `helpers.ts` (`62` baris) — sanitasi username, total kill & utilitas durasi rekaman

---

## Fase 2 (P0) — Pecah 6 Mega-Monolith Lainnya (`>= 1.000` baris)

- [ ] `src/components/AdBillboardsModal.tsx` — **1.215 baris | 1 exp | 53,2 KB** (pecah per tab: daftar iklan, slot peta, surface mode, preview & export)
- [ ] `src/sim/movementSounds.ts` — **1.203 baris | 14 exp | 27,4 KB** (pecah per tipe entitas/permukaan & matcher)
- [ ] `src/components/RunPanel.tsx` — **1.199 baris | 7 exp | 47 KB** (pecah per section: mode selector, edu quick launch, live controls, recorder)
- [ ] `src/components/EditorDock.tsx` — **1.119 baris | 1 exp | 51,2 KB** (pecah per dock tab: entity/vehicle/prop/map/lighting/tools)
- [ ] `src/components/BattlePanel.tsx` — **1.107 baris | 6 exp | 48,6 KB** (pecah per section: hero/player, wave & advanced checks, skins/batch Shorts)
- [ ] `src/engine/recordOverlays.ts` — **1.021 baris | 6 exp | 35,7 KB** (pecah per layer overlay: safe-frame, HUD caption, branding watermark, battle/edu banners)

---

## Fase 3 (P1) — Pecah 32 Heavy Monoliths (`500 – 999` baris)

### UI Components (7 file)
- [ ] `src/components/ProStudioModal.tsx` (996)
- [ ] `src/components/Modals.tsx` (690)
- [ ] `src/components/BattleGameHud.tsx` (660)
- [ ] `src/components/DriveHUD.tsx` (637)
- [ ] `src/components/ColorTunnelPanel.tsx` (602)
- [ ] `src/components/SpellingPanel.tsx` (565)
- [ ] `src/components/ThumbnailStudioModal.tsx` (555)

### Engine 3D, VFX & Props (8 file)
- [ ] `src/engine/realisticTankParts.ts` (900)
- [ ] `src/engine/neonPlanks.ts` (882)
- [ ] `src/engine/weaponFx.ts` (878)
- [ ] `src/engine/adBillboards3d.ts` (850)
- [ ] `src/engine/realisticFx.ts` (702)
- [ ] `src/engine/realisticCarParts.ts` (678)
- [ ] `src/engine/guessSound3d.ts` (612)
- [ ] `src/props/facilities/foam_car_wash/model.ts` (516)

### Pure Simulation Logic & Maps Shared (17 file — total P1 tepat **32 file**)
- [ ] `src/sim/colorTunnel.ts` (855)
- [ ] `src/sim/edu.ts` (772)
- [ ] `src/sim/youtubeStudio.ts` (746)
- [ ] `src/maps/shared.ts` (740)
- [ ] `src/sim/studioPro.ts` (733)
- [ ] `src/sim/eduModes/guessSound.ts` (709)
- [ ] `src/sim/spelling.ts` (699)
- [ ] `src/sim/battleVoices.ts` (666)
- [ ] `src/sim/pluggable.ts` (660)
- [ ] `src/sim/physics.ts` (653)
- [ ] `src/sim/eduAutoDirector.ts` (637)
- [ ] `src/sim/eduVoiceCatalog.ts` (585)
- [ ] `src/sim/traffic.ts` (572)
- [ ] `src/sim/adPlatform.ts` (565)
- [ ] `src/sim/livingWorld.ts` (562)
- [ ] `src/sim/modeSandbox.ts` (520)
- [ ] `src/sim/actorModes.ts` (507)

---

## Fase 4 (P2) — Pecah 26 Oversized Modules (`300 – 499` baris)

### `src/` (22 file)
- [ ] `src/sim/naturalMotion.ts` (499)
- [ ] `src/sim/battleV4.ts` (490)
- [ ] `src/components/InspectorPanel.tsx` (487)
- [ ] `src/sim/vehicleDynamics.ts` (480)
- [ ] `src/components/LiveStudioModal.tsx` (474)
- [ ] `src/sim/types.ts` (465)
- [ ] `src/engine/environmentParts.ts` (453)
- [ ] `src/props/facilities/color_tunnel/model.ts` (450)
- [ ] `src/sim/challengeModes.ts` (445)
- [ ] `src/components/ImportWizardModal.tsx` (428)
- [ ] `src/entities/characters/satria_bintang/model.ts` (381)
- [ ] `src/entities/characters/penjaga_lampion/model.ts` (359)
- [ ] `src/sim/battleHud.ts` (352)
- [ ] `src/engine/modelLoader.ts` (350)
- [ ] `src/entities/vehicles/supercar_svj/model.ts` (335)
- [ ] `src/sim/worldColliders.ts` (331)
- [ ] `src/components/GuessSoundHud.tsx` (329)
- [ ] `src/weapons/types.ts` (326)
- [ ] `src/objects/shared.ts` (320)
- [ ] `src/entities/vehicles/pickup_raptor/model.ts` (309)
- [ ] `src/sim/eduPhaseMachine.ts` (306)
- [ ] `src/entities/vehicles/suv_g63/model.ts` (303)

### `scripts/` (4 file)
- [ ] `scripts/generate-sfx-ai.mjs` (421)
- [ ] `scripts/sync-entities.mjs` (379)
- [ ] `scripts/sync-weapons.mjs` (332)
- [ ] `scripts/desktop-server.mjs` (324)

---

## Fase 5 (P3) — Zero Legacy & 100% "Everything is Plugin"

### Pindahkan 4 Grup Prop Hardcoded ke `src/props/`
- [ ] `ad_billboard` (keluar dari logic/engine hardcoded → plugin prop mandiri)
- [ ] `branding_sign` (ekstrak dari `src/engine/neonPlanks.ts` → plugin prop mandiri)
- [ ] `mystery_garage` (ekstrak dari `src/engine/guessSound3d.ts` → plugin prop mandiri)
- [ ] `perimeter_tree` (ekstrak ke plugin prop mandiri)

### Pensiunkan Manifest Ganda Legacy
- [ ] Migrasikan seluruh pembaca `src/sim/modeManifests.json` (`496` baris) ke `MODE_FOLDER_MANIFESTS` (`src/modes/<id>/manifest.json` — 24 folder terisolasi) lalu hapus duplikat legacy.

### Bangun 4 Mode Edukasi Terjadwal sebagai Plugin Murni (`1 File = 1 Fungsi`)
- [ ] `edu_traffic_light` (*Lampu Merah, Lampu Hijau*) — `status: "planned"`
- [ ] `edu_math_race` — `status: "planned"`
- [ ] `edu_compare_race` — `status: "planned"`
- [ ] `edu_habitat_sort` — `status: "planned"`

---

## Urutan Eksekusi yang Disarankan

1. **Fase 0** (`audit-monoliths.mjs` + ratchet baseline) — kunci agar nol file baru melewati 250 baris.
2. **Fase 1.4 & 1.5** (`adBillboards.ts` & `battle.ts`) — risiko rendah, unit test sudah siap, langsung melatih pola nano-modular.
3. **Fase 1.3** (`audio.ts`) — pisah sub-bus, SFX, engine loop, edu voice & guess sound.
4. **Fase 1.2** (`App.tsx`) — ekstraksi hook/controller & modal registry.
5. **Fase 1.1** (`SimulatorViewport.tsx`) — ekstraksi bertahap per subsystem sambil menjaga build & browser tetap hijau.
6. **Fase 2 → Fase 3 → Fase 4 → Fase 5** — tuntaskan hingga **`0` file non-generated `>= 300` baris** dan 100% *Everything is Plugin*.
