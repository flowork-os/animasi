# Daftar Lengkap Fitur Aktual — FLOW-ANIMATION (`filtur.md`)

> Dokumen ini adalah **acuan tunggal** daftar fitur aktual dan arsitektur yang sudah terpasang di **FLOW-ANIMATION**, disusun langsung dari audit kode sumber dan struktur folder live (`src/entities/`, `src/weapons/`, `src/props/`, `src/maps/`, `src/modes/`).

---

## 1. Ringkasan Audit & Tech Stack

- **Arsitektur 5 Pilar Nano-Modular (Selesai):**
  - **79 Plugin Objek** (`src/objects/registry.ts`) = **51** entitas bergerak (`src/entities/`) + **28** objek mati/edukasi/fasilitas (`src/props/`, **56 varian JSON** `A–Z` / `1–20` / 10 bentuk)
  - **35 Senjata Unik + 10 Preset Ledakan** (`src/weapons/`, **105 MP3 Mixkit unik**, nol `null`)
  - **25 Peta** (`src/maps/<id>/`: **21** standar + **4** preset YouTube Kids Live, **150 slot reklame presisi** `16:9` & `9:16`, **25 `lanes.json`**)
  - **27 Folder Mode** (`src/modes/<id>/`: **27** aktif + **0** rencana, *Exclusive Single-Active-Mode Lock* di `src/modes/manager.ts`)
- **Unit Test:** **52** file `*.test.ts` di `src/` (`node:test` + `tsx`) + `scripts/desktop-server.test.mjs`
- **Framework:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `lucide-react`
- **3D & Asset:** Three.js (`^0.188.0`), `GLTFLoader`, `OBJLoader`, `FBXLoader`, `JSZip`, procedural `CanvasTexture`, `RealisticVfxSystem`, `WeaponVisualSystem`, `realisticCarParts`, `realisticTankParts`, `neonPlanks`
- **Audio Nyata & Hybrid:**
  - **51 MP3 entitas unik** (`src/entities/.../sfx/` → mirror `public/entities/<id>/`)
  - **105 MP3 senjata unik** (`src/weapons/<id>/sfx/` → mirror `public/weapons/<id>/`: `fire.mp3`, `explosion.mp3`, `impact.mp3`)
  - **235 file `public/sfx/`** (**222 MP3** edukasi Neural TTS + **13 WAV** aksi di **223 folder** dengan *audio stitching*)
  - **4 track musik latar** di `public/music/`
  - Web Audio API multi-layer (`sub + noise + drive + echo`) + Web Speech API (`speechSynthesis`, khusus pengecualian dinamis seperti eja kata utuh & nama ulang tahun kustom) + *auto-ducking* non-crushing + mode **Rekam Aman (No-TTS)**
- **PWA:** `vite-plugin-pwa` (Workbox *autoUpdate*, `maximumFileSizeToCacheInBytes` 8 MB, ikon maskable, Apple Touch Icon, banner offline)
- **Penyimpanan Lokal:** `localStorage` & `IndexedDB` (belum ada database cloud / backend)
- **Komunikasi Antar Tab:** `BroadcastChannel` untuk `#operator` (belum ada WebSocket lintas perangkat)
- **Catatan `package.json`:** `@google/genai`, `express`, dan `dotenv` terpasang di dependensi, **tetapi belum dipakai** di `src/` dan belum ada `server.ts`.

---

## 2. Arsitektur 5 Pilar Nano-Modular (100% Selesai)

Seluruh konten utama kini terisolasi per folder mandiri lengkap dengan manifest JSON, generator otomatis (`scripts/sync-*.mjs` pada `predev` & `prebuild`), dan unit test masing-masing.

### Pilar 1 — Entitas Bergerak (`src/entities/`) — **51/51 Selesai**
- **Struktur:** `src/entities/<bucket>/<id>/{manifest.json,model.ts,sfx/}` → diindeks oleh `scripts/sync-entities.mjs` ke `src/entities/registry.generated.ts` dan di-mirror ke `public/entities/<id>/`.
- **51 entitas di 5 bucket:**
  - **Vehicles (21):** `ambulance`, `cargo_truck`, `city_bus`, `dump_truck`, `farm_tractor`, `fire_truck`, `gank_motor`, `heavy_tractor`, `kapal_laut`, `monster_truck`, `pickup_raptor`, `police_car`, `sport_car`, `supercar_svj`, `suv_g63`, `suv_offroad`, `tank_abrams`, `tank_leopard`, `tank_merkava`, `tank_mini`, `tank_t90`.
  - **Trailers (2):** `cargo_trailer`, `farm_trailer`.
  - **Aircraft (3):** `helicopter`, `light_jet`, `prop_plane`.
  - **Characters (9):** `citizen`, `monster_titan`, `ninja_unit`, `penjaga_lampion`, `penjelajah_aurora`, `roblox_avatar`, `robot_unit`, `satria_bintang`, `siluman_rubah`.
  - **Animals (16):** `cat`, `chick`, `cow`, `crow`, `dog`, `duck`, `elephant`, `frog`, `horse`, `lion`, `monkey`, `owl`, `rooster`, `sheep`, `songbird`, `wolf`.
- **Audio:** **51/51 MP3 unik** (nol `null`), file `.ts` duplikat lama dan folder SFX mentah sudah dihapus.
- **Test:** `src/entities/entities.test.ts`.

### Pilar 2 — Senjata & Ledakan (`src/weapons/`) — **35/35 Selesai**
- **Struktur:** `src/weapons/<id>/{manifest.json,sfx/{fire,explosion,impact}.mp3}` → diindeks oleh `scripts/sync-weapons.mjs` ke `src/weapons/registry.generated.ts` dan di-mirror ke `public/weapons/<id>/`.
- **35 senjata unik:** `abrams_apfsds`, `air_rocket`, `amg_mortar`, `aurora_lance`, `bazoka_blok`, `biker_smg`, `boulder_cannon`, `citizen_blaster`, `crate_mortar`, `dual_mg`, `emp_burst`, `energy_bolt`, `harpoon_rail`, `hay_launcher`, `heal_wave`, `heat_missile`, `katana_slash`, `kitsune_orb`, `lantern_ember`, `laser_beam`, `lava_breath`, `leopard_l55`, `merkava_he`, `monster_crush`, `naval_cannon`, `raptor_baja_rocket`, `seismic_slam`, `sniper_rail`, `sonic_pulse`, `star_nova_blaster`, `svj_plasma`, `t90_atgm`, `tank_cannon`, `twin_plasma`, `water_cannon`.
- **10 preset ledakan:** `electric_burst`, `heal_aura`, `heavy_shell_plume`, `laser_burn`, `magma_inferno`, `missile_blast`, `shockwave_ring`, `slash_flare`, `small_spark`, `water_splash`.
- **Audio:** **105/105 MP3 Mixkit unik** (dinormalisasi dengan `ffmpeg`, nol slot `null`, tersambung langsung ke `src/engine/audio.ts`).
- `src/sim/weapons.ts` dan `src/sim/weaponVisuals.ts` otomatis membaca metadata dari `WEAPON_MANIFESTS`.
- **Test:** `src/weapons/weapons.test.ts`.

### Pilar 3 — Objek Mati, Edukasi & Fasilitas (`src/props/`) — **28/28 Selesai (56 Varian)**
- **Struktur:** `src/props/<group>/<id>/{manifest.json,model.ts,variants/}` → diindeks oleh `scripts/sync-props.mjs` ke `src/props/registry.generated.ts`.
- **28 prop di 6 grup:**
  - **Edu (3):** `letter_block` (**26 varian `A..Z`**), `number_block` (**20 varian `1..20`**), `shape_block` (**10 varian bentuk** lengkap dengan `labelId`, `labelEn`, dan `color` kanonis sesuai `SHAPE_DEFS` — tervalidasi otomatis oleh `sync-props.mjs`).
  - **Facilities (5):** `birthday_cake`, `color_garage`, `color_tunnel`, `counting_tower`, `foam_car_wash`.
  - **Interactive (9):** `crate`, `domino_block`, `hot_air_balloon`, `mud_puddle`, `physics_ball`, `ring_gate`, `swing_gate`, `traffic_cone`, `trampoline`.
  - **Buildings (4):** `barn`, `barrier`, `house`, `street_lamp`.
  - **Nature (3):** `oak_tree`, `pine_tree`, `rock_cluster`.
  - **Surfaces (4):** `bridge`, `ramp`, `road_strip`, `wobble_bridge`.
- `src/objects/registry.ts` menggabungkan **51 entitas + 28 prop = 79 `OBJECT_PLUGINS`** tanpa tumpang tindih; 28 file duplikat lama di `src/objects/` sudah dihapus.
- **Test:** `src/props/props.test.ts`.

### Pilar 4 — Peta & Presisi Reklame (`src/maps/`) — **25/25 Selesai (150 Slot + 25 Lane)**
- **Struktur:** `src/maps/<id>/{manifest.json,adSlots.json,lanes.json,index.ts}` → diindeks oleh `scripts/sync-maps.mjs` ke `src/maps/registry.generated.ts` (`src/maps/loader.ts` & `src/maps/registry.ts`). 25 file flat `.ts` lama sudah dihapus.
- **21 Peta Standar:** `darat`, `festival_lampion`, `gunung`, `gunung_berapi`, `gurun_ngarai`, `hutan_kunang`, `kota_cyberpunk`, `kota_mini`, `kota_terbengkalai`, `ladang`, `laut`, `lembah_sakura`, `mega_ramp`, `padang`, `pelabuhan_kontainer`, `pesisir`, `salju`, `sirkuit`, `taman_dino`, `teluk_aurora`, `udara`.
- **4 Preset YouTube Kids Live:** `kebun_traktor`, `pantai_pesawat`, `parade_warna`, `tanjakan_bola`.
- **150 `adSlots` presisi** (`4 × 16:9` sisi jalan + `2 × 9:16` overhead gate Shorts per peta) & **25 `lanes.json`** terverifikasi bebas zona branding (`floworkos_sign`/`subscribe_sign`), berada di dalam `safeHalfM`, kering/datar, dan bebas rintangan.
- **Perbaikan Reklame Mode Tempur, Jalur & Bebas (Manual & Auto):**
  - Menambahkan `computeCalibratedSlotPlacements`, `surfaceMode`, dan `mapAdSlots` di `src/sim/adBillboards.ts` (pola non-wash juga otomatis fallback ke `DEFAULT_EMPTY_WASH_AD_ITEM` saat daftar kampanye kosong).
  - Menghapus early-return yang sebelumnya memblokir render billboard di `src/engine/SimulatorViewport.tsx`, menyambungkan `adSurfaceMode` dan `getMapAdSlotsFile(presetId)?.slots`, serta meneruskan `adSurfaceMode` eksplisit dari `src/App.tsx`.
  - Mengaktifkan `ads.enabled: true` pada manifest `battle`, `battle_manual`, dan `battle_auto`.
  - Hasil: billboard reklame tampil rapi baik di **Tempur (`battle`)**, **Jalur (`track`)**, maupun **Bebas (`free`/`manual`)**, untuk kontrol **manual maupun auto**.
- **Test:** `src/maps/maps.test.ts`, `src/sim/adBillboards.test.ts`, `src/sim/adPlatform.test.ts`.

### Pilar 5 — Mode Permainan & Mode Lock (`src/modes/`) — **27/27 Folder (27 Aktif + 0 Rencana)**
- **Struktur:** `src/modes/<id>/{manifest.json,index.ts}`, `src/modes/defaults.json`, `src/modes/types.ts`, `src/modes/loader.ts`, `src/modes/manager.ts` → diindeks oleh `scripts/sync-modes.mjs` ke `src/modes/registry.generated.ts`.
- **Exclusive Single-Active-Mode Lock (`src/modes/manager.ts`):** memastikan hanya 1 mode aktif pada satu waktu dengan urutan transisi bersih: `onExit → flushTransientAudio → clearTransientCaches → onEnter`.
- **Integrasi Sandbox (`src/sim/modeSandbox.ts`):** membaca langsung dari `MODE_FOLDER_MANIFESTS` + `defaults.json` dengan alias kompatibilitas lama (`battle → battle_manual`, `edu_spelling → edu_spell`, `edu_color_tunnel → edu_colors`).
- **27 Mode Aktif:**
  - *Inti (4):* `editor`, `paused`, `play_free`, `play_auto_run`.
  - *Tempur (2, dipisah manual/auto):* `battle_manual` (`manualControl: true`), `battle_auto` (`manualControl: false`).
  - *Tantangan (5 mini-mode):* `challenge_obstacle`, `challenge_police_chase`, `challenge_elim_race`, `challenge_convoy_escape`, `challenge_melee_duel`.
  - *Edukasi (16 aktif):* `edu_colors`, `edu_spell` (`ads.policyKey: 'spell'`), `edu_az` (`ads.policyKey: 'az'`), `edu_shapes` (`ads.policyKey: 'shapes'`), `edu_quiz`, `edu_counting_drop`, `edu_guess_sound`, `edu_shadow_quiz`, `edu_garage_match`, `edu_convoy_order`, `edu_rescue`, `edu_birthday`, `edu_traffic_light`, `edu_math_race`, `edu_compare_race`, `edu_habitat_sort`.
- **Test:** `src/modes/modes.test.ts`, `src/sim/modeSandbox.test.ts`.

---

## 3. Mode Aplikasi, Navigasi & Kontrol

### A. Mode Utama & Panel
- **Mode KONSTRUKSI (Editor 3D):** Orbit bebas, pilih/geser/putar/skala objek, pasang jalur waypoint, pahat & cat tanah, kelola aset.
- **Mode SIMULASI (Play):** Kemudi kendaraan/pesawat/karakter/kapal, rem, klakson, lampu, sein, trailer, tembak senjata, kontrol sentuh layar.
- **5 Mode Kamera:** `orbit`, `follow`, `cinematic`, `top`, `cockpit` (bingkai kabin transparan dengan bodi kendaraan disembunyikan otomatis).
- **UI Clean (`H`):** Sembunyikan/tampilkan seluruh antarmuka untuk siaran/rekaman bersih.
- **Panel Fleksibel:** Panel `RUN` bisa dilipat & diatur transparansinya; tombol **Susun Ulang Panel** & **Atur Tampilan Panel** (`visibility`).
- **Dock Editor Bawah (12 Tab):** `BACKUP`, `PETA`, `KOLEKSI`, `KENDARAAN`, `PESAWAT`, `TRACTOR`, `KARAKTER`, `ANIMAL`, `DEKORASI`, `OBJEK`, `LANSKAP`, `SKETCH`.
- **Inspector Objek (`InspectorPanel.tsx`):** Ubah nama, warna, skala, kategori/interaksi (`static`, `surface`, `dynamic`, `destructible`, `decor`, `vehicle`, `trailer`, `aircraft`, `character`, `animal`), pilihan huruf `A–Z`, angka `1–20`, bentuk 3D, **jenis senjata per objek**, hapus, dan *hot-swap* model.
- **Login Gate (`LoginGate.tsx`, `accessGate.ts`) & Remote Operator (`#operator`):** Kontrol akses studio + halaman remote operator berbasis `BroadcastChannel` (`RemoteOperatorView.tsx`) dengan perintah `toggle_live`, `load_preset`, `update_settings`, `reset_destructibles`, `repair_vehicles`, `ping_state`.

### B. Pintasan Keyboard
- **Global (`App.tsx`):** `H` (UI Clean), `L` (Mode Live), `O` (Panel Operator), `1`–`4` (Ganti preset Kids Live instan).
- **Simulasi (`SimulatorViewport.tsx`):** `W/A/S/D` & Panah (gerak/kemudi), `Space` (rem / naik pesawat), `Shift`/`Ctrl`/`C`/`Q` (turun pesawat), `V` (mode melayang/hover), `B` (klakson), `K` (lampu), `C` (sambung/lepas trailer), `F` (masuk/keluar kendaraan), `R` (perbaiki kendaraan penyok), `E` / `Z` / `U` / `M` (aksi & fitur simulasi/senjata). *(Hotkey senjata utama terpusat lewat konstanta `WEAPON_HOTKEY` di `src/sim/weapons.ts`.)*

---

## 4. Sistem Lanskap, Fisika, Realisme & Interaksi Dunia

### A. Lanskap & Pahat Tanah (`physics.ts`, `EditorDock.tsx`)
- Ubah ukuran dunia (`resizeTerrain` mempertahankan kontur bukit) & pilih warna dasar tanah.
- Brush *Raise*, *Lower*, *Smooth*, dan *Paint* **5 tekstur permukaan** (`Rumput`, `Tanah`, `Pasir`, `Aspal`, `Kerikil`) + Hapus cat.

### B. Fisika Inti, Dinamika & Multi-Layer Replay (`physics.ts`, `vehicleDynamics.ts`, `worldColliders.ts`)
- Kinematika kendaraan darat/laut, pesawat (`stepAircraftKinematics`), trailer hitch (`stepTrailerHitch`), normal lereng terrain, kolisi lingkaran (`computeCirclePush`).
- **Multi-Layer Recording:** Rekam pergerakan 1 kendaraan lalu putar ulang sebagai *ghost layer* sambil mengemudikan kendaraan lain (plus tombol Hapus layer).
- **Anti-Stuck & Auto-Respawn:** Deteksi objek keluar batas peta / `NaN` / tersangkut.
- **Car Dent & Pohon Tumbang (`pluggable.ts`):** Deformasi penyok bodi saat tabrakan keras, perbaikan (`R`), pohon tumbang saat ditabrak lalu tumbuh kembali otomatis.
- **Animasi Alamiah:** `animalMotion.ts`, `craftMotion.ts`, `environmentMotion.ts`, `naturalMotion.ts`, `livingWorld.ts`.

### C. Sistem Realisme & Layanan Darurat (`realism.ts`, `realisticFx.ts`)
- **Peran Darurat & Sirene:** Deteksi `fire_truck`, `police_car`, `ambulance` + lampu sirene berkedip (`computeSirenState`).
- **Pemadaman Api Otomatis:** Cari target terbakar terdekat & semprot air (`findNearestBurningTarget`, `stepFireExtinguish`, VFX `waterStream`).
- **Auto Vehicle Lights:** Lampu depan & rem otomatis sesuai waktu siang/malam (`computeAutoVehicleLights`).
- **Efek Permukaan Ban (`TireSurfaceEffect`):** Jejak skid mark, debu/lumpur/percikan sesuai permukaan.
- **Slow-Motion Tabrakan Besar:** Toggle slow-mo otomatis (`triggerSlowMo`, `stepSlowMoState`).
- **Cuaca Badai Petir & Hujan Lebat:** `stepLightningState`, streak hujan, suara petir (`playThunder`).
- **VFX Partikel Lembut (`realisticFx.ts`):** Api, asap, semprotan air, percikan, bekas hangus (*scorch*), *skid mark*, *rain streak*, *shockwave*.

### D. Lalu Lintas Otonom & Kerusakan Kendaraan (`traffic.ts`)
- **AI Lalu Lintas (`stepAutonomousTrafficPose`):** Navigasi sektor, *separation* anti-tabrakan antar AI, dan *camera shake* saat tabrakan.
- **Tahap Kerusakan Bertingkat:** Normal → Berasap (`SMOKE_THRESHOLD`) → Terbakar (`BURN_THRESHOLD`) → Meledak (`EXPLODE_THRESHOLD`) → Respawn bangkai (`VEHICLE_WRECK_RESPAWN_SEC`).

### E. Car Wash & Kotoran Lumpur (`carwash.ts`, `colorTunnel.ts`)
- Akumulasi lumpur saat melewati `mud_puddle` (`stepVehicleDirt`, `applyDirtToColorHex`).
- Siklus cuci mobil otomatis di `foam_car_wash`: Busa Sabun → Bilas → Bersih berkilau + SFX gelembung busa.
- **Color Tunnel (`ColorTunnelPanel.tsx`, `colorTunnel.ts`):** Terowongan ganti warna otomatis + panel khusus kontrol warna & audio.

### F. Playground Fisika (`playground.ts`, `neonPlanks.ts`)
- `wobble_bridge`, `swing_gate`, `trampoline`, `domino_block`, `neonPlanks` (papan neon bercahaya), dan `buildPlaygroundShowcase`.

---

## 5. Mode Tempur / Battle v1–v4 & Format Shorts Viral

### A. Mode & Arena Tempur (`battle.ts`, `battleV4.ts`, `battleHud.ts`, `BattlePanel.tsx`, `BattleGameHud.tsx`)
- **6 Mode Duel:** `ffa`, `team`, `boss`, `chase`, `derby` (ring listrik mengecil + bonus *ramming damage*), `koth` (King of the Hill).
- **Zona Arena Acak (10 titik):** `random`, `center`, `corner_nw`, `corner_ne`, `corner_sw`, `corner_se`, `edge_n`, `edge_s`, `edge_w`, `edge_e`.
- **Wave Escalation:** Wave 1 (Rival Roblox) → Wave 2 (+ Gank Motor & Monster) → Wave 3 (Boss Monster Raksasa).
- **Barikade Cover Hancur & Tong Merah Peledak** (ledakan berantai).
- **Battle v4:** Boss Telegraph (`ground_slam`, `sweep_lane`), Combo Multiplier (`1× → 5×`), Weapon Evolution 4 tier (`ROOKIE → STRIKER → VANGUARD → APEX`), skill Boss panggil 2 pasukan mini saat HP ≤ 50%.
- **Aksi Sinematik Shorts:** Auto-Director kamera `9:16`, Slow-Mo Kill-Cam, Hook ledakan detik ke-0, Air Drop parasut, hujan meteor/airstrike, ragdoll launch KO, 5 skin hero (`neon`, `gold`, `fire`, `shadow`, `cyber`), 1-Klik Rekam Short & Batch Generator 5 Shorts.
- **Battle Game HUD:** Tactical Radar/Mini-map, Kill Feed, Active Weapon HUD, Streak Badge, Sniper Scope Overlay, Hit-Marker SVG.

### B. 5 Tantangan Mini-Mode (`challengeModes.ts`, `meleeDuel.ts`)
- **`challenge_obstacle` (`100 Rintangan`):** Jalur lurus 100 rintangan lengkap tepat di depan kendaraan utama.
- **`challenge_police_chase` (`Police Chase`):** 4 mobil polisi bersirine mengejar aktor utama dengan Auto-Director.
- **`challenge_elim_race` (`Elimination`):** Grid start 6 kendaraan; tiap 10 detik posisi paling belakang tereliminasi hingga tersisa 1 juara.
- **`challenge_convoy_escape` (`Convoy Escape`):** Konvoi kawalan polisi/tank dikejar Boss Monster & Gank Motor.
- **`challenge_melee_duel` (`Melee Duel`):** Arena 1v1 Ninja vs Roblox lengkap dengan *parry clash* dan *dash knockback*.

### C. Kendaraan & Karakter Tempur Unggulan
- **4 Tank Tempur Utama Realistis (MBT)** dengan kit bersama `src/engine/realisticTankParts.ts`: `tank_abrams` (M1A2 Abrams), `tank_leopard` (Leopard 2A7+), `tank_t90` (T-90M Proryv), `tank_merkava` (Merkava Mk.4M), plus `tank_mini` & `monster_truck`.
- **Karakter Fantasi & Tempur (9):** `ninja_unit`, `robot_unit`, `citizen`, `roblox_avatar`, `monster_titan`, `penjaga_lampion`, `penjelajah_aurora`, `satria_bintang`, `siluman_rubah`.

---

## 6. Edukasi Global, Mode Eja Kata & Tebak Suara

- **RUN Waypoint Otomatis (`RunPanel.tsx`):** Waypoint bernomor, *auto-snap*, `Undo`, `Hapus`, `Jeda`, `Awal`, slider kecepatan, `Loop` otomatis.
- **Mode Eja Kata (`spelling.ts`, `SpellingPanel.tsx`):** Multi-nama, **6 arketipe rute acak** (`slalom`, `grand_arc`, `spiral`, `cross_quadrant`, `figure_eight`, `wild_rally`), kurva `Centripetal Catmull-Rom`, jalur energi menyala, timing tepat `3–8 dtk/huruf`, 4 sudut kamera otomatis, Word Builder HUD.
- **Auto Route 1-Klik & Sistem Plugin Adegan Terpadu (`src/scenes/<id>/`, `src/sim/sceneDirector/`, `src/sim/tourMoments/`):**
  - **Context-Aware Auto-Director (`src/sim/sceneDirector/`):** menggantikan pola modulus kaku dengan 8 manifest plugin (`scripts/sync-scenes.mjs → src/scenes/registry.generated.ts`), skor konteks medan (`water_gap`, `slope`, `long_straight`, `wide_flat`, `mid_tour`, `late_tour`), jarak acak (*jitter*), *shuffle bag*, riwayat anti-duplikat pembuka (`localStorage`), *scene chains* (`mud_pit → car_wash`, `animal_crossing/rail_crossing → sound_mystery`), **4 preset mood episode**, dan cadangan jarak **reklame** (`adExclusionRadiusM` → `brandingZones`).
  - **Auto A→Z (26 huruf), Custom Multi-Kata (`JERUK,BUNGA,KOPI`), & Shape Tour (10 bentuk 3D):** otomatis menyisipkan **8 plugin Batch 1** lengkap dengan prop 3D (`tourMoments3d.ts` + `batch1StageProps.ts` + `batch1QuizProps.ts`), audio/SFX asli (`tourMomentsBatch1Audio.ts`), dukungan **Bank Soal Kustom** (`IndexedDB`), HUD live (`TourMomentHUD.tsx`), serta **overlay rekaman zero-lag** (`latestTourMomentOverlayHud` → `tourMomentOverlay.ts` & `tourMomentBatch1Overlay.ts`) untuk headline besar + countdown `3-2-1` di `16:9` & `9:16`.
  - **8 Plugin Batch 1 Aktif:** `car_wash` (Cuci Mobil), `bridge_count` (Bangun Jembatan 1–5), `pattern_train` (Susun Pola `ABAB`/`AABB`), `color_splash` (Cat Warna Kilat pada kendaraan), `garage_match` (Pilih 3 Garasi), `shadow_stop` (Tebak Bayangan + halo siluet + kustom), `sound_mystery` (Tebak Suara + audio kustom), dan `traffic_light` (Lampu Merah `3-2-1` → Hijau melesat).
- **E1 — Tebak Suara! (`edu_guess_sound`):** panggung garasi misteri di peta asli dengan reklame di jalur/perhentian, audio asli kendaraan/sirine/hewan & suara misteri blackbox, countdown 3-2-1, reveal model 3D/gambar kustom, **Bank Soal Kustom** (jawaban, petunjuk, gambar, suara di IndexedDB), pilihan **LIKE / SHARE / COMMENT**, pujian spesifik (`guessSoundFlow.test.ts`, `customQuiz.test.ts`).
- **E2 — Belajar Warna (`edu_colors`):** terowongan cat 3D tersebar di semua kuadran peta dengan lintasan lengkung Hermite, billboard reklame double-sided di atas setiap terowongan, perubahan cat bodi penuh + semprotan partikel, suara warna + kendaraan ID/EN (`colorMode.test.ts`).
- **E3 — Parkir Sesuai Bentuk / Warna / Fungsi (`edu_garage_match`):** 3 bay/garasi tematik dengan subtitle tengah 3 detik awal sesi (mis. *"Di manakah garasi Ambulans?"*), ikon vector **LIKE / COMMENT / SHARE** ikut terekam di video Shorts `9:16` & `16:9`, pantulan + klakson saat salah, parkir + konfeti + pujian spesifik saat benar (`garageMatch.test.ts`).
- **E4 — Konvoi / Kereta Rakit Angka & Huruf (`edu_convoy_order`):** jelajah bebas (free-roam) menyusun `1–10`, `1–20`, `A–Z`, atau **Kustom Kata multi-ronde** dipisah koma (`jeruk,angur,durian`), judul tengah 3 detik awal sesi yang ikut terekam, jeda antar-sesi agar suara tidak tumpang tindih, dan gerbang **Reklame** tembus di checkpoint (`convoyOrder.test.ts`).
- **E7 — Tebak Bayangan 3D (`edu_shadow_quiz`):** tur keliling peta asli melewati billboard **Reklame** menuju panggung sorot terbuka di setiap perhentian (menghindari bangunan/properti), menampilkan siluet hitam solid 3D atau gambar PNG kustom bermasker siluet otomatis di atas halo terang sementara kendaraan host parkir di samping panggung, hitung mundur 3-2-1, reveal warna penuh + suara asli/kustom + konfeti + overlay rekam `LIKE / COMMENT / SHARE`, lalu lanjut berkendara ke titik berikutnya (`shadowQuiz.test.ts`, `customQuiz.test.ts`).
- **Balok Angka `1–20`**, **16 Hewan** (suara & animasi), **Kombinasi Warna + Kendaraan**.
- **Mini-Game Kuis *"Find It!"* (`QuizHUD`),** **Auto-Director Edukasi (`eduAutoDirector.ts`, `eduPhaseMachine.ts`).**
- **Word Playlists (5 bawaan + kustom `localStorage`)** & **Kids-Safe Word Filter (`EN`/`ID`).**

---

## 7. Pro Studio & Otomasi Kreator (`ProStudioModal.tsx`, `studioPro.ts`, `themePackZip.ts`, `highlightReel.ts`)

- 6 tab terintegrasi: **`Edukasi`**, **`Cerita & Pesta`**, **`Shorts & Script`**, **`Live Chat`**, **`Branding`**, **`Pack & Plugin`**.
- **Multi-Bahasa (6 bahasa):** `en`, `id`, `es`, `de`, `fr`, `pt`.
- **Phonics Mode (`A–Z`)**, **Expressive Cartoon Eyes + Squash & Stretch**, **Color Sorting Garage**, **Counting Physics Drop (`1 → 20`)**, **Mini-Story 3 Babak (*Rescue Mode*)**.
- **Theme & Weather Trigger (5 efek):** `none`, `neon_party`, `snow`, `rainbow_rain`, `storm`.
- **Mode Video Ulang Tahun (`edu_birthday`)**, **Batch Shorts Factory**, **Director Script Replay (`.json`)**.
- **Auto Branding Intro/Outro**, **Live Chat Queue (quick-paste manual)**, **Theme Pack `.zip` (4 tema: `dinosaur`, `space`, `emergency`, `construction`)**, **Drop-In Runtime Plugins (`public/plugins/`)**.
- **Auto-Cut & Highlight Reel (`HighlightReelModal.tsx`)**, **Auto-Title/Deskripsi/Hashtag Pack**, dan **VS Split Thumbnail (`ThumbnailStudioModal.tsx`)**.

---

## 8. Sistem Reklame Komersil (Single Source of Truth)

### Prinsip & Arsitektur 3 Lapisan
1. **Inventory ≠ Campaign ≠ Policy** — titik pasang fisik (`adSlots.json` / `AdAnchor`), materi iklan advertiser, dan tabel aturan penempatan (`AD_MODE_POLICY_TABLE`) dipisah total.
2. **Satu Otak Tunggal (`src/sim/adPlatform.ts`, `src/sim/adBillboards.ts`, `src/engine/adBillboards3d.ts`, `src/engine/adMediaStore.ts`):** semua mode memanggil resolver yang sama, termasuk dukungan **150 slot terkalibrasi** dari `src/maps/<id>/adSlots.json` untuk **Tempur, Jalur, dan Bebas (manual & auto)**.
3. **Standar *Side-Anchor* & *Opposite-Side Flip*:** menghadap ke arah datang kamera/kendaraan, bebas zona branding (`floworkos.com` & `FLOW KIDS TV`), dan pindah ke sisi seberang bila sisi utama terblokir.

| Mode | Pola Slot | Ritme / Kelipatan | Jarak Minimum & Batas | Sisi & Orientasi |
|---|---|---|---|---|
| **Warna (`colors`)** | `wash_station` | 1 billboard tiap terowongan | Ikuti tiap booth | Side-anchor (`±0.28 rad`) |
| **Eja Kata (`spell`)** | `edu_target` | 1 billboard tiap huruf | Sesuai jarak antar huruf | Selang-seling kanan → kiri |
| **A→Z (`az`)** | `edu_target` | Tiap objek ke-5 | Sesuai urutan A→Z | Side-anchor serong |
| **Shape (`shapes`)** | `edu_target` | Tiap objek ke-5 | Sesuai urutan bentuk | Side-anchor serong |
| **Find It! (`quiz`)** | `edu_target` | 1 ya, 2–3 tidak | Target ≥ `36m`, billboard ≥ `78m` (floor `62m`), maks `12` | Side-anchor serong |
| **Tempur / Jalur / Bebas** | `mapAdSlots` (`16:9` + `9:16`) → fallback `wash_station` / `roadside` / `perimeter` | Terkalibrasi per map (6 slot/map) | Di dalam `safeHalfM`, anti-spam | Side-anchor + overhead gate Shorts |

### Status Implementasi Reklame
- [x] **Tahap 1 — Fondasi SSOT Placement:** `adPlatform.ts`, `AD_MODE_POLICY_TABLE`, `resolveSideAnchorPlacement`, `adPlatform.test.ts` & `adBillboards.test.ts`.
- [x] **Tahap 2 — Auto-Inventory, Slot Presisi 25 Map & Validator:** `extractMapAdAnchors`, `validateAdPlacements`, `150` slot di `src/maps/*/adSlots.json`, serta perbaikan tampilnya reklame di **Tempur, Jalur, dan Bebas (manual & auto)**.
- [x] **Tahap 3 — Manajemen Kampanye & Proteksi:** jadwal tayang, status, target mode, Share of Voice, Protected Sponsor Slot, peringatan rasio/ukuran, impor/ekspor `.json`.
- [x] **Tahap 4 — Proof of Play & Analitik (`adProofOfPlay.ts`):** pelacak viewable impression IAB/MRC berbasis kamera, metrik per sesi/video, ekspor CSV.
- [ ] **Preview Slot Kosong di Editor Manual:** wireframe/penanda slot belum tampil di mode editor.
- [ ] **Skala Cloud Kampanye:** sinkronisasi kampanye/media dari server, multi-klien & batas kuota global otomatis.

---

## 9. Audio Hybrid, Perekam Video, YouTube Studio, Backup & PWA

- **Mesin Audio (`src/engine/audio.ts`):** SFX prosedural lengkap + **51 MP3 entitas** (`public/entities/`) + **105 MP3 senjata** (`public/weapons/`) + **235 file `public/sfx/`** (222 MP3 Neural TTS `en-US-AnaNeural` & `id-ID-GadisNeural` + 13 WAV aksi) + **4 track `public/music/`**. *(Pemetaan lengkap di `AUDIO_MAP.md`, `LISTVOICE.md`, `TTS_VOICE_LIST.md`.)*
- **Mixer Persen Independen Musik vs Game:** `musicBus` & `masterGain` terpisah, sama-sama bermuara ke `limiter → recordDest` sehingga ikut terekam di video `9:16` dan `16:9`.
- **Pengecualian TTS & Rekam Aman (No-TTS):** kata utuh selesai dieja & nama ulang tahun kustom tetap hybrid/TTS (`eduVoiceCatalog.ts`), dengan toggle **Rekam Aman (No-TTS)**.
- **Perekam Video (`recordOverlays.ts`):** `1080p` / `2K` / `4K`, rasio `16:9` & `9:16` (`computeCoverCrop`), format `mp4` (bila didukung browser) / `webm`, overlay HUD terbakar ke video, Galeri Klip.
- **Thumbnail Studio (`ThumbnailStudioModal.tsx`, `youtubeStudio.ts`):** 4 tema (`rainbow`, `gold`, `neon`, `berry`), `VS Split`, metadata YouTube otomatis.
- **Live Studio (`LiveStudioModal.tsx`):** Auto-Camera Director, siklus Siang–Malam, Auto-Reset, Anti-Stuck, Edu Card, 4 preset Kids Live.
- **Import 3D & Koleksi (`ImportWizardModal.tsx`, `assetLibrary.ts`):** `.GLB`, `.glTF`, `.OBJ`, `.FBX`, `.ZIP`, deteksi socket otomatis, IndexedDB.
- **Backup, PWA & Desktop Launcher:** Autosave `localStorage`, slot peta, JSON backup, `PWAControls.tsx`, `ecoMode`, `start-linux.sh`, `start-windows.bat`, `scripts/desktop-server.mjs`, `DESKTOP_GUIDE.md`.

---

## 10. Daftar Roadmap Belum Dieksekusi

*Dipindahkan dari `/doc/roadmap.md`.*

### A. Area Pengembangan Berikutnya (Umum & Infrastruktur)
1. **Ekstraksi 4 Grup Prop Hardcoded Tersisa ke `src/props/`:** `ad_billboard`, `branding_sign`, `mystery_garage`, dan `perimeter_tree` masih dibangun di luar registry `src/props/`.
2. **Deployment Static ke Cloudflare Pages:** konfigurasi deploy (`_redirects`, `_headers`, CI/CD) untuk publikasi `dist/`.
3. **Integrasi AI Server-Side (`@google/genai` + `server.ts`):** dependensi sudah terpasang, belum ada route API Express maupun fitur AI.
4. **Relay YouTube Live Chat Real-Time:** saat ini baru *quick-paste* manual & `#operator` berbasis `BroadcastChannel`.
5. **Cloud Sync / Database / Akun (Firebase / SQL):** seluruh data masih tersimpan lokal di browser.
6. **Visual Timeline Editor untuk `DirectorScript`:** UI drag-and-drop kamera/cuaca/event belum tersedia.
7. **Isi Paket Runtime `public/plugins/`:** auto-indexer aktif, tetapi folder belum berisi paket bawaan.
8. **Refactor Modular Lanjutan:** memecah `SimulatorViewport.tsx` dan `App.tsx` ke sub-modul yang lebih ringkas.
9. **Ekspor `.MP4` Universal Lintas Browser:** belum ada transcoder fallback (mis. FFmpeg.wasm) saat browser tidak mendukung H.264 `MediaRecorder`.
10. **Persistensi Upload Musik Lokal ke IndexedDB:** file upload manual masih memakai `URL.createObjectURL` di memori tab.
11. **Preview Wireframe Slot Reklame Kosong & Cloud Kampanye.**
12. **(Opsional) Bahasa SFX Tambahan:** `es`, `de`, `fr`, `pt` pada `public/sfx/edu/`.
13. **(QA Manual) Uji Rekam `9:16` & `16:9`:** keseimbangan volume & jeda *audio stitching* di studio.

### B. Status VClip Studio (`VC-0` s/d `VC-16`)
Seluruh fitur VClip Studio (`VC-0` s/d `VC-16`, termasuk `VC-15` Multi-Shorts & Sutradara Lirik offline) telah selesai dibangun, diuji, dan didokumentasikan pada Bagian 11E dan Bagian 12. Integrasi `@google/genai` server-side tetap tercatat opsional pada daftar di atas (#3).

---

## 11. Fitur Baru Selesai Dipindahkan dari Roadmap Lama

### A. Sistem Plugin Adegan Tur (`src/scenes/<id>/`) — **30/30 Selesai**
Seluruh 30 adegan plugin di 3 batch telah aktif, terindeks via `scripts/sync-scenes.mjs`, terintegrasi dengan Context-Aware Auto-Director (`src/sim/sceneDirector/`), serta lolos uji lintas 25 peta:
- **Batch 1 (8):** `car_wash`, `bridge_count`, `pattern_train`, `color_splash`, `garage_match`, `shadow_stop`, `sound_mystery`, `traffic_light`.
- **Batch 2 (8):** `mud_pit`, `animal_crossing`, `rail_crossing`, `jump_ramp_ring`, `toll_gate_count`, `crane_drop`, `pit_stop_refuel`, `tunnel_surprise`.
- **Batch 3 (14):** `mystery_box_smash`, `spot_the_impostor`, `drive_thru_order`, `hide_and_seek_peek`, `size_gate`, `ball_pit_drop`, `drawbridge_boat`, `speed_bump_bounce`, `ice_slide_drift`, `magnet_collect`, `falling_boulder_dodge`, `rocket_countdown`, `delivery_dropoff`, `billboard_flythrough`.

### B. Offline Video Generator MP4 (Cloudflare Pages Friendly) — **VG-1 s/d VG-4 Selesai**
- **100% Client-Side (`0 server`):** pipeline fixed-step WebGL (`dt = 1/fps`) + `OfflineAudioContext` (auto-loop musik, *ducking*, dan aset lokal `.mp3`/`.wav`) + WebCodecs H.264/AAC + `mp4-muxer` → auto-download `.mp4`.
- **Desktop Output dari HP:** memilih rasio `16:9` tetap merender kanvas offscreen `1280×720` atau `1920×1080` meski dibuka dari browser HP.
- **Semua Mode Otomatis + Pemilih Aktor (`src/sim/videoGen/`, `src/engine/videoGen/`, `src/components/videoGen/`):** mendukung 12 mode otomatis (`az`, `custom_az`, `shapes`, `spell`, `quiz`, `guess_sound`, `shadow_quiz`, `colors`, `garage_match`, `convoy_order`, `battle`, `track`), pemilih **Karakter / Kendaraan / Pesawat & Heli** (33 aset + Acak), input kata kustom dinamis, serta pemilih 25 peta dan 4 mood episode.
- **Catatan Batasan:** Web Speech TTS live tidak dapat ditangkap oleh `OfflineAudioContext` sehingga narasi offline memakai aset lokal `.mp3`/`.wav`.

### C. Stunt Crash Race (`challenge_crash_race`) — **CR-1 s/d CR-4 Selesai**
- **Pure Sim (`src/sim/crashRace/`):** `types.ts`, `planner.ts`, `damageAndHud.ts`, `hazardPhysics.ts`, `engine.ts` + unit test (`13/13` test lulus bersama `videoGen` & `modes`).
  - Default **3 pembalap ngebut (`44–50+ m/s`)** di 3 gaya trek lintas 25 peta (`mega_ramp`, `circuit_chaos`, `convoy_hazard`), pemilih kendaraan hero + acak, lompatan balistik deterministik di setiap crest ramp/jembatan (`findCrossedCrashRamp` — tidak langsung jatuh/tembus), *slow-mo* `0.35×` halus, tahapan kerusakan `intact → smoking → burning → exploded`, ban terlepas, serta cameo penyelamat `fire_truck`.
- **Stage 3D, Jalan Aspal Penuh, Reklame Tepi Jalan & Rintangan Plugin (`src/engine/crashRace*.ts`):**
  - Jalan aspal penuh **3 lajur** dengan bahu merah-putih, pagar pembatas, dan tiang beton viaduk di atas kontur bukit/air (`computeSafeCrashTrackBaseY`).
  - Orientasi kendaraan `-Z` tepat (`Math.PI + yaw`), putaran roda maju, dan *clearance* `Box3` dinamis agar roda & atap tidak tembus aspal saat terbalik.
  - **Banner iklan/reklame** dipasang **eksklusif di luar pagar kiri & kanan jalan** (tanpa plang di tengah jalan), memakai kampanye aktif dari pengaturan Reklame atau fallback slot sponsor bawaan.
  - **Rintangan & properti plugin asli:** `ramp`, `bridge_jump`, `trampoline`, `ring_gate`, `domino_block` (klaster 3), `traffic_cone` (klaster 3), `barrier`, `crate`, `rock_cluster`, `physics_ball`, `mud_puddle`, `swing_gate`, `color_tunnel`, `shape_block`, `number_block`, `letter_block`, barrel peledak, plus pemandangan tepi jalan (`street_lamp`, `oak_tree`, `pine_tree`, `house`, `barn`, `counting_tower`, `hot_air_balloon`).
- **Audio Real-Time (`src/engine/crashRaceAudio.ts`) & Mode Plugin ke-28 (`src/modes/challenge_crash_race/`):**
  - Suara mesin `engine.mp3` asli kendaraan hero yang *pitch*-nya mengikuti kecepatan & *slow-mo*, hitung mundur 3–2–1, letusan start, desing lompatan/boing trampolin, dentuman tabrakan, ledakan, sirene `fire_truck`, sorak finis, serta tombol **Suara / Bisu** di modal `CrashRaceLiveModal.tsx`.
  - Terintegrasi ke menu **Automatic → Crash Race** (`RunPanel`) dan sebagai **mode ke-13 (`crash_race`)** di **Generator Video MP4 Offline** (`src/engine/videoGen/crashRaceDriver.ts`).

### D. Ekspansi Konten YouTube & Shorts (CT-1 s/d CT-8) + Streaming MP4 2K/4K/8K (VG-5) — **Selesai**
Seluruh 9 item roadmap konten & infrastruktur MP4 telah selesai, diuji unit test + build + verifikasi browser live:
- **CT-1 — Escape Run (Dikejar Bola / Batu Raksasa):** `src/sim/escapeRun/`, 3 kendaraan kabur dari boulder/bola raksasa dengan billboard sponsor, intro tebak 3 pilihan (Like/Subscribe/Komen), dan CTA penutup ter-bake di `recordOverlays`/MP4.
- **CT-2 — Adu Kuat & Tarik Tambang (VS / Turnamen):** `src/sim/tugOfWar/`, duel 1v1 & turnamen gugur di jembatan tinggi (mode `push` menjatuhkan pihak kalah ke jurang), intro tebak 2 pilihan (Komen Kiri / Like Kanan), billboard menghadap kamera, dan Auto-Loop acak map berbeda.
- **CT-3 — Domino Chain Reaction Ekstrem:** `src/sim/dominoChain/`, 36–84 domino raksasa langsung mengikuti kontur `sampleTerrainHeight` peta asli (tanpa arena melayang), 1 banner iklan tengah bersih dengan kaki di luar jalur, dan Auto-Loop random map.
- **CT-4 — Tantangan "Bisa Lewat Nggak?" (Ukuran & Celah Sempit):** deteksi `Box3` nyata per kendaraan pada `size_gate`/`swing_gate`/`barrier`, overlay checklist ✅/❌, intro tebak tengah bersih dengan mobil terlihat sejak awal, dan gambar mobil pada pemilih kendaraan.
- **CT-5 — Jembatan Makin Rapuh / Uji Air & Lumpur Ekstrem:** segmen jembatan retak/jatuh setelah dilewati (terintegrasi juga ke mode A–Z dan Shape bersama *Bisa Lewat* dan *Domino*), arah lintasan maju terverifikasi, berakhir ke `foam_car_wash` bila lolos.
- **CT-6 — Seri "Tim Penyelamat" (Storytelling 3–6 Menit):** alur cerita 3 babak otomatis (`Crash Race → Rescue fire_truck/ambulance/police_car → foam_car_wash`) lengkap dengan sirene asli, VFX air/busa/asap, dan iklan aktif.
- **CT-7 — Crash Race Edukasi (`crash_edu_race`):** varian Crash Race 3 gerbang jawaban (`letter_block` A–Z, `number_block` 1–20, `shape_block`, `color_tunnel`), Neural TTS `public/sfx/edu/` (`id` & `en`), turbo boost untuk jawaban benar, barrel/crash untuk jawaban salah, dan framing vertikal intro bersih tanpa tumpang tindih banner sponsor.
- **CT-8 — Factory Konten Otomatis (Hook 2 dtk + Batch Preset):** `src/sim/videoGen/seriesFactory.ts`, `src/engine/recordOverlays/hookBannerOverlay.ts`, `src/engine/videoGen/hookWrapper.ts`, dan `VideoGenSeriesFactorySection.tsx` — menyisipkan zoom punch-in & hook pembuka 2 detik + closing CTA ke seluruh **20 mode otomatis MP4**, badge `Iklan Fallback Aktif`, serta generator 3/5/7/10 episode unik beda map/kendaraan/seed.
- **VG-5 — Batch Queue, Disk Streaming & Export MP4 2K/4K/8K:** `src/sim/videoGen/batchQueue.ts`, `src/engine/videoGen/codecCandidates.ts`, `src/engine/videoGen/streamTarget.ts`, upgrade `muxer.ts`/`capabilities.ts`/`worldScene.ts`/`runner.ts`/`useVideoGenController.ts`:
  - Mendukung export **720p, 1080p, 2K (2560×1440), 4K (3840×2160), dan 8K (7680×4320)** untuk rasio `16:9` maupun `9:16`.
  - Pemilihan codec otomatis berbasis GPU/WebCodecs: **H.264 / AV1 / VP9 / HEVC** (+ guard `MAX_RENDERBUFFER_SIZE`).
  - Penulisan **streaming langsung ke file/folder disk** (`FileSystemWritableFileStreamTarget`, `fastStart: 'fragmented'`) untuk menjaga RAM tetap datar pada video panjang 1080p–8K, dengan fallback unduh Blob otomatis jika browser belum mendukung File System Access API.
  - Antrean batch menegakkan `hasHook`, `hasAdFallback`, dan `hasEndCta` permanen di setiap frame MP4.

### E. VClip Studio (Pabrik Video Klip 3D Sinematik) — **VC-1 s/d VC-8 Selesai (MVP)**
Dipindahkan dari `ROADMAP.md` lama; seluruh pipeline terisolasi di `src/sim/vclip/`, `src/engine/vclip/`, dan `src/components/vclip/` (terpisah dari mode game/edukasi/anak) serta memakai ulang export MP4 `1080p–8K` + Disk Streaming (`VG-5`):
- **VC-1 — Jalur Terpisah `VClip Studio` & Panggung MV:** tombol/overlay VClip mandiri dengan 10 pilihan map estetik (`lembah_sakura`, `teluk_aurora`, `festival_lampion`, `kota_cyberpunk`, `pesisir`, `salju`, `hutan_kunang`, `kota_terbengkalai`, `darat`, `gunung`) dan prop panggung khusus (bangku taman, halte bus, lampu jalan, mobil cruising).
- **VC-2 — Karakter MV Cewek & Cowok:** rig prosedural proporsional (`mv_girl`, `mv_boy`) dengan mode cast `girl` / `boy` / `duo` serta kustomisasi warna rambut, kulit, outfit, dan aksen.
- **VC-3 — Library 11 Aksi Emosi & Kendaraan:** `walk_normal`, `walk_sad`, `sit_bench`, `sit_think`, `look_sky`, `run_dramatic`, `sway_sing`, `drive_cruise`, `car_window_view`, `duo_walk`, `duo_apart`.
- **VC-4 — Analisis Audio Offline (`audioAnalysis.ts`):** decode `.mp3`/`.wav`/`.m4a` langsung di browser (`AudioContext.decodeAudioData`), estimasi BPM, timestamp beat/bass peak, kurva energi 1Hz, dan deteksi otomatis jendela puncak chorus (`peakChorusStartSec`–`peakChorusEndSec`).
- **VC-5 — Atmosfer, Cuaca & Color Grading:** 6 cuaca (`none`, `rain_soft`, `sakura_petals`, `snow_drift`, `dust_golden`, `lantern_rise`), 5 color grade (`sad_rain_blue`, `warm_sunset`, `cyber_neon`, `monochrome_film`, `clean_daylight`), 6 gaya kamera (`wide_establishing`, `side_track`, `over_shoulder`, `low_hero`, `orbit_chorus`, `car_side_rig`), letterbox `21:9`, serta dip-to-black crossfade antar segmen.
- **VC-6 — Lirik Sinematik Baked ke MP4:** impor `.LRC`/`.SRT`/paste manual (auto-bagi merata), 3 posisi (`bottom_center`, `left_editorial`, `center_lyric_video`), serta *opening title card* judul lagu & artis.
- **VC-7 — Storyboard Editor per Segmen:** daftar segmen hasil deteksi energi (`Intro → Verse → Pre-Chorus → Chorus → Bridge → Outro`), edit map/aksi/cuaca/color grade/kamera per segmen, dan 4 preset mood (`galau_hujan`, `senja_nostalgia`, `night_drive_neon`, `ceria_musim_semi`).
- **VC-8 — Export MP4 Full `16:9` (`1080p–8K`) & Auto-Clip Chorus `9:16` Shorts:** re-use pipeline `VG-5` dengan disk streaming, muxing audio lagu asli, dan pilihan clip penuh atau potongan puncak chorus vertikal `9:16`.
- **Catatan Gap VClip Saat Ini (Siap Dikembangkan):** belum tersambung ke sistem Reklame SSOT yang sudah ada (`adBillboards`/`adProofOfPlay`/`adMediaStore`), baru memakai rig panggung/backdrop generik & 1 mobil (belum memakai 25 map/51 entitas asli & `mv_hair`/variasi outfit), belum punya riwayat anti-duplikat antar lagu, belum ada animasi *beat-reactive* lirik/karaoke per kata, belum mendukung lip-sync/ekspresi wajah, dan belum terhubung ke `batchQueue` (`VG-5`).

---

## 12. VClip Studio — Fase 2 (Fitur Selesai Dieksekusi)

Seluruh item Fase 2 (`VC-0` s/d `VC-16`) sudah selesai dibangun dan terverifikasi:

> **Arsitektur:** Seluruh fitur di bawah dibangun sebagai plugin nano-modular dengan pemisahan `src/sim/vclip/` (murni + unit test `node:test`) ↔ `src/vclip/` ↔ `src/engine/vclip/` ↔ `src/components/vclip/`.

### VC-0 — Arsitektur "Everything is a Plugin" untuk VClip (**Selesai — 57 Plugin Tervalidasi**)
Pecah blok `switch`/`if-else` di `src/engine/vclip/` mengikuti pola baku repo (`manifest.json` deny-by-default + `registry.generated.ts` otomatis, serupa `src/scenes/` + `scripts/sync-scenes.mjs`):
- **Kontrak & Registry (`scripts/sync-vclip.mjs`):** validasi schema `manifest.json` seluruh plugin VClip di `src/vclip/<kategori>/<id>/` dan generate `registry.generated.ts` agar UI dropdown & stage *zero hardcode*. Setiap plugin wajib **deterministik terhadap `timeSec`** (*scrubbing* = MP4 1:1) dan wajib memiliki `dispose()` agar RAM datar saat batch 4K/8K.
- **7 Kategori Plugin Terpisah:**
  1. **Character Plugin (`characters/<id>/`)** — pecah `mv_girl` & `mv_boy` (+ adapter ke `src/entities/`) dengan **Bone/Socket Contract** baku (`hips`, `spine`, `head`, `handL`, `handR`, `feet`, `hair`, `back`).
  2. **Action / Pose Plugin (`actions/<id>/`)** — pecah `switch (action)` di `characterPose.ts` menjadi 1 file per aksi (`(rig, timeSec, beatPulse, bands) => void`).
  3. **Prop & Vehicle Plugin (`props/<id>/`)** — pecah `mvProps.ts` (bangku, halte, lampu, mobil) + attachment socket (payung, gitar, headphone, syal) & adapter ke 21 kendaraan/pesawat/hewan asli `src/entities/`.
  4. **Stage / Map Plugin (`stages/<id>/`)** — pecah `mvBackdrop.ts` (10 map) + adapter ke **25 map asli (`lanes.json` + `adSlots.json`)** & interior setpiece baru; wajib ekspor **Stage Anchors** (`actorOrigin`, `seatAnchor`, `roadLine`, `cameraBounds`, `adSurfaces`).
  5. **Weather / Atmosphere Plugin (`weather/<id>/`)** — pisahkan total dari `mvAtmosphere.ts` (1 plugin = 1 cuaca).
  6. **Camera Rig Plugin (`cameras/<id>/`)** — pisahkan total dari `mvAtmosphere.ts` (1 plugin = 1 gaya kamera berbasis `StageAnchors` + `beatPulse`).
  7. **Overlay Plugin (`overlays/<id>/`)** — pecah `vclipOverlay.ts` (*title card*, *lyric renderer*, *color wash*, *transition*, *sponsor lower-third/end-slate*).
- **`vclipStage.ts` Jadi "Dumb Host" (~100–130 baris):** hanya *mount/dispose* plugin aktif dari registry dan mengoper konteks frame.
- **Urutan Refactor Aman:** (1) Kontrak & `sync-vclip.mjs` + unit test → (2) Character + Action Plugin → (3) Weather + Camera + Prop Plugin → (4) Stage / Map Plugin (+ `StageAnchors` untuk `VC-9`) → (5) Overlay & pecah `VClipStudioView.tsx` agar membaca registry langsung.

### VC-9 — Integrasi Reklame SSOT & Proof-of-Play ke VClip (**Selesai**)
- Tambah key mode `'vclip'` ke whitelist `src/sim/adProofOfPlay.ts`, `src/sim/adPlatform/policies.ts`, `src/sim/adBillboards/normalize.ts`, dan ganti hardcode `mode: 'track'` pada `vclipExporter.ts`.
- Baca kampanye aktif dari `adMediaStore` langsung ke `vclipStage.ts` via plugin terpisah `src/vclip/ads/` (fallback default `ADVERTISE HERE` tetap aktif bila kosong).
- **1 Banner Horizontal Dinamis per Sesi (Rasio SSOT `AD_STYLE_DIMS`):** menampilkan tepat **1 banner memanjang ke samping** yang otomatis mengikuti rasio resmi pengaturan Reklame (**Billboard `2.22:1` / `1280×576 px`** `3.4 × 1.53 m` atau **Videotron LED `2:1` / `1280×640 px`** `3.4 × 1.70 m`; item portrait `totem` dipetakan ke horizontal `billboard`), otomatis berganti kampanye di setiap sesi/segmen (`pickVClipBannerForSession`), serta menyembunyikan tiang saat di interior setpiece.
- **Auto Frame-Grab Sponsor Deck:** selama render offline `vclipExporter.ts`, tangkap otomatis 2–3 PNG *best frame* saat visibilitas MRC iklan tertinggi, lalu paketkan bersama CSV `adProofOfPlay.ts` untuk bukti laporan invoice endorse.
- **Sponsor Exclusivity Lock & Slate Halus:** opsi kunci 1 lagu penuh untuk 1 brand eksklusif + *lower-third* / *end-slate* tipis yang ter-bake di `src/vclip/overlays/sponsorOverlay.ts` & MP4.

### VC-10 — Peta Asli, Entitas Asli & Setpiece MV (**Selesai**)
- Hubungkan VClip ke **25 map asli + `lanes.json` + 150 `adSlots.json`** (menggantikan panggung jalan datar prosedural `mvBackdrop.ts` agar tiap lagu tidak kembar).
- Ganti mobil generik `mvProps.ts` dengan **21 kendaraan, pesawat, atau hewan asli** dari `src/entities/` sebagai properti utama maupun cameo latar.
- Tambah **Hero Setpieces / Interior MV:** gerbong kereta senja, rooftop hujan, kafe malam, jendela kamar, dermaga, dan panggung akustik kecil.

### VC-11 — Riwayat Persistensi Fingerprint & Pre-Export QC (**Selesai**)
- **Pure Sim (`src/sim/vclip/fingerprintHistory.ts`):** normalisasi, deduplikasi, batas 30 riwayat terakhir, evaluasi level `pass` / `warn` / `risk` (`evaluatePreExportQc`), dan *smart seed roller* (`rollUniqueDirectorForQc`).
- **Penyimpanan Lokal (`src/engine/vclip/fingerprintStore.ts`):** simpan riwayat fingerprint otomatis ke `localStorage` (`flow_animation_vclip_fingerprints_v1`) setiap kali export MP4 berhasil.
- **UI Pre-Export QC (`VClipDirectorTab.tsx`, `VClipLyricsExportTab.tsx`):** tampilkan skor unik berbasis riwayat nyata, jumlah export tersimpan, peringatan `Mirip`/`Duplikat`, tombol **Acak Unik Baru** 1-klik, dan tombol **Reset Riwayat**.

### VC-12 — Pabrik Batch VClip & Persistensi Lokal (**Selesai**)
- **Batch Pairing & Queue Adapter (`src/sim/vclip/batchAdapter.ts`, `src/engine/vclip/batchRunner.ts`, `useVClipBatch.ts`):** impor banyak pasangan `.mp3`/`.wav` + `.lrc`/`.srt`/`.txt` sekaligus, otomatis mencocokkan lirik berdasarkan nama dasar file, memberi `#seed` Direktur unik per lagu, mendukung preset output (`16:9 Full + Shorts 9:16` / `16:9 Full saja` / `Shorts 9:16 saja`), merekam fingerprint setiap export, dan mengunduh CSV Proof-of-Play per lagu.
- **Persistensi Lokal IndexedDB (`src/engine/vclip/projectStore.ts`, `useVClipPersistence.ts`):** auto-save debounced (`850 ms`) & auto-restore konfigurasi proyek, storyboard, lirik, dan `Blob` audio unggahan agar tidak hilang saat refresh browser (`flow_vclip_studio_v1`), lengkap dengan indikator `Tersimpan lokal` dan tombol `Reset` di tab **Lagu & Mood**.
- **UI Tab `Batch` (`VClipBatchTab.tsx`):** pemilih multi-file, preset output, daftar antrean dengan status lirik & `#seed`, tombol `Mulai Batch` / `Batal` / `Kosongkan`.

### VC-13 — Multi-Band Audio Reactivity & Kinetic Lyric (**Selesai**)
- **Analisis 3 Pita Frekuensi (`src/sim/vclip/audioBands.ts` + `audioAnalysis.ts`):** memisahkan sampel PCM mono menjadi kurva energi **`bass`** (~20–220 Hz), **`mid`** (~220–2200 Hz vokal), dan **`treble`** (>2200 Hz) pada 4Hz (`multiBand`), dengan *fallback* sintetis terkunci BPM/ketukan saat belum ada file audio unggahan.
- **Reaktivitas Adegan 3D (`vclipStage.ts`, `cameras/index.ts`, `weather/index.ts`, `actions/sway_sing/index.ts`):** *bass* menggerakkan *micro-zoom* FOV kamera & denyut cahaya lampu jalan/key light; *treble* menggerakkan kilau/ukuran/opasitas partikel cuaca & rim light; *mid-vokal* menguatkan gestur bernyanyi (ayunan bahu, kepala, pinggul).
- **Kinetic Lyric Karaoke & Visualizer Audio (`overlays/kineticLyrics.ts`, `overlays/audioVisualizer.ts`, `VClipLyricsExportTab.tsx`):** sorot kata-per-kata halus (*sweep* emas kiri ke kanan dengan outline kontras tinggi), visualizer **`Bars`** minimalis simetris maupun **`Ring`** radial mengikuti batas *letterbox* `16:9` & `9:16`, serta toggle **Lirik Karaoke**, **Reaktif 3-Band**, dan pilihan visualizer di tab **Lirik & Export**.

### VC-14 — Story Arc Templates & Detail Akting Karakter (**Selesai**)
- **Story Arc Templates & Speed Ramp (`src/sim/vclip/storyArc.ts` + `VClipDirectorTab.tsx`):** 3 templat alur cerita penuh (`Ballad Melankolis`, `Perjalanan Malam`, `Klimaks Sinematik` + `Bebas`) yang menyusun transisi `Intro` sepi → `Verse` → `Chorus` → `Bridge Memori` → `Final Chorus` → `Outro Resolusi` lintas peta asli & setpiece, lengkap dengan *speed ramp* sinematik (*slow-mo* `0.68×` di puncak chorus, `0.74×` di outro).
- **Split-Screen Memori Editorial (`src/vclip/overlays/splitScreenMemory.ts`):** panel memori hangat di sisi kanan dengan garis pemisah emas, *scan strip* tipis, label `MEMORI · CHORUS`/`BRIDGE`, dan tag `SLOW-MO`/`BURST` otomatis pada puncak segmen.
- **Akting Karakter (`buildCharacterCore.ts`, `characters/index.ts`, `vclipStage.ts`):** kedip mata alami berkala (~3,85 dtk), ekspresi alis & mulut (`neutral`, `happy`, `sad`, `singing`), *lip-sync* sederhana mengikuti `audioMid01` + keberadaan lirik aktif, serta ayunan angin dinamis pada poni (`bangs`), rambut panjang (`hairTail`), dan ekor mantel (`coatTail`).

### VC-15 — Smart Multi-Shorts Musik & Sutradara Lirik Offline (**Selesai**)
- **Multi-Window Auto-Shorts (`src/sim/vclip/multiShorts.ts`, `overlays/shortsHookOutro.ts`, `VClipMultiShortsSection.tsx`):** otomatis menyiapkan 3 potongan vertikal `9:16` unik per lagu (`Hook Teaser`, `Peak Chorus`, `Bridge & Outro`) dengan `#seed` berbeda, pembuka *lyric teaser* 1,6 dtk, dan *outro CTA bridge* 2,2 dtk yang ter-bake langsung ke MP4.
- **Sutradara Lirik Offline (`analyzeLyricsToStoryboard`):** menyusun emosi, lokasi peta asli, cuaca, *color grade*, aksi, dan gerak kamera otomatis dari kata kunci lirik Indonesia/Inggris (100% *client-side*, tanpa perlu API key).
- **Perbaikan Realisme & Anti-Flicker:** memperbaiki bug *resize buffer reallocation* pada layar `devicePixelRatio > 1` di `useVClipPreviewLoop.ts`, menambah **10 gerak kamera sinematik bervariasi** (`dolly_push`, `crane_reveal`, `cockpit_hood`, `diagonal_flyby`, dll.), membangun ulang **4 mobil *open-cabin* realistis** dengan lantai bawah tertutup & kaca jernih sehingga tubuh atas/kepala karakter terlihat jelas (kaki rapi di dalam kabin), serta mengubah interval cut dinamis menjadi kelipatan acak **`4 / 8 / 12 / 16 / 20 / 24` detik**.

### VC-16 — Director Unik (7 Pilar Orisinalitas MV) (**Selesai**)
Seluruh 7 mekanisme pembeda visual agar tiap video klip benar-benar unik dan aman dari kesan konten repetitif:
- **Seeded World Layout & Variasi Waktu Nyata** (`src/sim/vclip/director.ts` + `vclipStage.ts`): PRNG deterministik per lagu, rotasi sudut matahari (*time progression*), serta plat identitas kendaraan unik (`XX-0000`).
- **6 Signature Visual Style / Shader Pack Baked** (`src/vclip/overlays/visualStyleOverlay.ts`): `cinematic_clean`, `film_35mm`, `vhs_90s`, `anime_soft`, `watercolor_pastel`, dan `noir_film`.
- **4 Tipografi Editorial & 4 Transisi Antar Adegan** (`typography.ts` & `transitions.ts`): `cinema_serif`, `editorial_mag`, `jp_vertical`, `bold_chorus` + `dip_black`, `light_leak`, `shutter_flash`, `whip_blur`.
- **Micro-Storyteller Dinamis** (`src/vclip/vehicles/microEventsHost.ts` + `director.ts`): kawanan burung melintas sekali per lagu, kedip lampu jalan tipis, dan *warm lens flare sweep*.
- **Dual-Timeline Flashback (Memori Visual):** potongan singkat ke *setpiece* berbeda dengan veil sepia & bingkai `MEMORI`.
- **Multi-Camera Cut Rhythm:** pemecahan segmen menjadi beberapa sudut kamera bergantian otomatis.
- **Procedural Wardrobe Signature** (`src/vclip/characters/wardrobeTexture.ts`): 5 motif kain prosedural (`solid`, `pinstripe`, `gradient`, `colorblock`, `plaid`) + tab **Direktur** dengan tombol **Acak Unik Baru** & indikator **Skor Unik**.

---

## 13. VClip Studio — Scene Director, 81 Plugin Adegan & Ekspresi (Selesai dari `roadmap.md`)

Seluruh item `[x]` dari **Fase 1 s/d Fase 5** di `doc/roadmap.md` telah selesai dibangun, lolos `npm run vclip:sync` (**`127` plugin / `81` aksi**), unit test (`26/26` lulus), build, dan verifikasi visual browser (`16:9` & `9:16`):

### A. Fondasi Plugin, Scene Director & Ekspresi Wajah
- **Skema Manifest Plugin Adegan (`src/sim/vclip/pluginTypes.ts`, `scripts/sync-vclip.mjs`):** metadata `role` (`anchor | memory_solo | memory_duo | emotion_burst`), `emotions`, `energy` (`1–5`), `idealDur` (`short | medium | long`), `maxPerSong`, `allowedMaps`, `setpiece`, dan `followUp` tervalidasi otomatis ke `src/vclip/registry.generated.ts`.
- **12 Ekspresi Wajah (`src/sim/vclip/expressions.ts`, `buildCharacterCore.ts`):** `neutral`, `happy`, `sad`, `singing`, `angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, dan `relieved` (alis, mata, mulut, kedip natural).
- **Scene Director 4 Faktor (`src/sim/vclip/sceneSelector.ts`, `chaosDirector.ts`):** menghapus paksa *slot ganjil = mobil*, mempertahankan rumus durasi **`4 / 8 / 12 / 16 / 20 / 24` detik** (`resolveChaosCutWindow`) dan seluruh 25+ peta, menegakkan aturan selingan wajib **`memory_duo` (1–2× per lagu, tidak pernah berurutan, *flashback veil* saat solo)**, `followUp`, `maxPerSong`, serta unit test `sceneSelector.test.ts`.
- **Anti-Duplikat, UI Direktur & Adapter 3D:** fingerprint urutan `role`/pembuka/selingan (`fingerprintHistory.ts`), info emosi & urutan adegan (`VClipDirectorTab.tsx`), dukungan `localSec` `[SEKALI]` (*no-loop*), `handRSocket`, warna dinamis `propColor`/`carColor`, dan penyembunyian prop pribadi duplikat (`vclipStage.ts`).

### B. Katalog Memori 1 Orang — **39/39 Selesai** (`src/vclip/actions/`)
- **Melankolis, Rindu & Merenung (11):** `write_letter`, `read_letter`, `look_photo` `[SEKALI]`, `tear_letter` `[SEKALI]`, `window_rain`, `hug_knees`, `look_sky`, `stand_pier`, `throw_stone` `[SEKALI]`, `release_lantern` `[SEKALI]`, `check_watch`.
- **Emosi Meledak & Konflik Batin (9):** `smash_guitar` `[SEKALI]`, `sweep_desk` `[SEKALI]`, `pound_table` `[SEKALI]`, `shout_sky`, `rip_diary` `[SEKALI]`, `drop_umbrella` `[SEKALI]`, `run_dramatic`, `look_mirror`, `cover_face`.
- **Tenang, Lembut & Nostalgia (11):** `pick_flower` `[SEKALI]`, `water_plant`, `sip_coffee`, `play_guitar_solo`, `listen_headphones`, `take_photo` `[SEKALI]`, `paint_canvas`, `sit_swing`, `walk_tracks`, `paper_plane` `[SEKALI]`, `kick_sand`.
- **Bangkit, Harapan & Perjalanan Baru (8):** `pack_suitcase` `[SEKALI]`, `close_door` `[SEKALI]`, `open_curtain` `[SEKALI]`, `place_ring` `[SEKALI]`, `hold_sparkler`, `stretch_sunrise`, `drive_cruise`, `smile_ahead`.

### C. Katalog Memori 2 Orang (Selingan Wajib) — **34/34 Selesai** (`src/vclip/actions/`)
- **Romantis & Manis (10):** `duo_umbrella`, `duo_hold_hands`, `duo_stargaze`, `duo_watch_sunset`, `duo_slow_dance`, `duo_share_scarf` `[SEKALI]`, `duo_give_flower` `[SEKALI]`, `duo_selfie` `[SEKALI]`, `duo_picnic`, `duo_birthday` `[SEKALI]`.
- **Aktivitas & Jalan-Jalan Bareng (11):** `duo_cinema`, `duo_horse_ride`, `duo_motor_ride`, `duo_road_trip`, `duo_train_ride`, `duo_rowboat`, `duo_amusement_park` (bianglala latar), `duo_campfire`, `duo_play_rain`, `duo_cafe_date`, `duo_duet_music`.
- **Konflik & Drama (7):** `duo_argue`, `duo_back_to_back`, `duo_walk_away` `[SEKALI]`, `duo_jealous`, `duo_return_box` `[SEKALI]`, `duo_awkward_meet` `[SEKALI]`, `duo_make_up` `[SEKALI]`.
- **Dukungan & Perpisahan (6):** `duo_hug`, `duo_comfort`, `duo_quiet_bench`, `duo_chase_stay` `[SEKALI]`, `duo_wave_goodbye`, `duo_happy_wave`.

### D. Aturan Baku & Paket 3D Wajib yang Sudah Aktif
Seluruh 50 paket adegan berproperti (`pick_flower`, `smash_guitar`, `drop_umbrella`, `write_letter`, `read_letter`, `sip_coffee`, `pack_suitcase`, `release_lantern`, `throw_stone`, `play_guitar_solo`, `paper_plane`, `duo_umbrella`, `duo_cinema`, `duo_horse_ride`, `duo_motor_ride`, `duo_walk_away`, `duo_campfire`, `duo_give_flower`, `duo_stargaze`, `look_photo`, `tear_letter`, `water_plant`, `listen_headphones`, `hold_sparkler`, `duo_share_scarf`, `duo_picnic`, `duo_birthday`, `take_photo`, `paint_canvas`, `sit_swing`, `check_watch`, `duo_selfie`, `duo_cafe_date`, `duo_duet_music`, `duo_play_rain`, `sweep_desk`, `pound_table`, `look_mirror`, `close_door`, `place_ring`, `duo_rowboat`, `duo_return_box`, `stand_pier`, `rip_diary`, `walk_tracks`, `kick_sand`, `open_curtain`, `duo_road_trip`, `duo_train_ride`, `duo_amusement_park`) sudah terpasang lengkap di `soloBatch*Props.ts` / `duoBatch*Props.ts`, mematuhi warna dinamis pengguna (`propColor` / `carColor`), menyembunyikan prop pribadi duplikat, dan memisahkan mode **`[SEKALI]`** (via `localSec`, dilarang looping) vs **`[LOOP]`**.

---

## 14. VClip Studio — Fase 6 s/d Fase 14 (Dipindahkan dari `roadmap.md`)

Seluruh item `[x]` dari **Fase 6 s/d Fase 14** telah selesai dibangun, disinkronkan (`npm run vclip:sync` → **`248` plugin**: **`168` aksi**, **`22` kamera**, **`31` ekspresi**, **`14` setpiece**, **`11` cuaca**, **`10` color grade**, **`11` kendaraan**, **`10` baju**, **`8` sepatu**, **`8` mood**, **`7` alur cerita**, **`10` kain**, **`8` tipografi**, **`8` transisi**; `npm run maps:sync` → **`31` peta**), dan terverifikasi unit test & visual browser (`16:9` & `9:16`):

### Fase 6 — Pemerataan Acak Direktur (Target 81/81 Adegan Aktif) — **Selesai**
> **Hasil Terverifikasi (60 lagu / 960 slot / 4 mood):** **81/81 adegan aktif (`0` mati)**, `anchor: 32.0%`, `memory_solo: 35.3%`, `memory_duo: 18.6%`, `emotion_burst: 14.1%`, `sceneSelector.ts` `229` baris, `27/27` unit test lulus, `VCLIP_TSC_OK`.

1. [x] **Ganti *Argmax* ke *Weighted Random Roulette* (`src/sim/vclip/sceneSelector.ts`):** memakai *2-stage hierarchical weighted roulette* deterministik berbasis `seed` (tahap 1 pilih `role`, tahap 2 pilih adegan di dalam `role`) sehingga proporsi peran tetap stabil meski jumlah plugin tiap kategori berbeda.
2. [x] **Seimbangkan Dominasi 5 *Anchor* (`src/sim/vclip/sceneSelector.ts`):** bobot `anchor: 0.36`, `memory_solo: 0.33`, `memory_duo: 0.19`, `emotion_burst: 0.12` (chorus boost `1.6×` burst / `0.8×` anchor), nol dominasi (>10%).
3. [x] **Perkuat Variasi & *Anti-Repeat* Tanpa `maxPerSong` (`src/sim/vclip/sceneSelector.ts`):** `USAGE_DECAY_PER_PICK = 1.65`, `SAME_ROLE_PENALTY = 0.28`, dan `ROULETTE_SHARPNESS = 1.0`.
4. [x] **Audit Tag Emosi & Durasi 21 Adegan Terlewat (`src/vclip/actions/*/manifest.json`):** seluruh manifest ternyata sudah memiliki tag emosi yang sehat — akar masalah murni *strict argmax* + dominasi jumlah pool.
5. [x] **Unit Test Distribusi 81/81 Adegan (`src/sim/vclip/sceneSelector.test.ts`):** test simulasi 60 lagu lintas 4 mood lulus (`27/27`), `0` adegan mati, deterministik per `seed`, aturan `memory_duo` & durasi `4/8/12/16/20/24` dtk utuh.

### Fase 7 — Full Random (Alur, Gaya, Teks, Transisi, Memori, Kain, Sepatu, Baju, Mobil) & Perkayaan Aset — **Selesai**
> **Hasil Terverifikasi:** `npm run vclip:sync` → **`144` plugin** (+6 baju, +4 sepatu, +7 mobil), **`10` setpiece**, **`10` kain**, **`8` tipografi**, **`8` transisi**, **`7` alur cerita**, **`28/28` unit test lulus**, `VCLIP_TSC_OK`, `compile_applet` sukses, seluruh file `<= 250` baris.

6. [x] **Masukkan Alur (`storyArcId`), Baju (`outfitId`), & Sepatu (`shoeId`) ke Random (`randomRoll.ts`, `VClipStudioView.tsx`, `batchAdapter.ts`):** ikutkan *Alur*, *Baju*, *Sepatu*, *Topi*, dan *Prop* saat **Acak Unik** & *Batch*, sambil menjaga durasi `4/8/12/16/20/24` dtk.
7. [x] **Opsi Kunci Pilihan Pengguna (*Lock*, Nol Hardcode):** saklar *lock* per kategori (`Alur`, `Baju`, `Sepatu`, `Topi`, `Prop`, `Mobil`) di `VClipDirectorTab.tsx` agar acak tidak menimpa item/warna favorit pengguna.
8. [x] **Perkaya Aset Baju (`src/vclip/outfits/` · 4 → 10 model):** `sweater`, `flannel`, `blazer`, `cardigan`, `varsity`, dan `trench`.
9. [x] **Perkaya Aset Sepatu (`src/vclip/shoes/` · 4 → 8 model):** `oxford_high`, `sandals`, `hightop`, dan `ankle_boots`.
10. [x] **Perkaya Aset Kain (`wardrobePatternsExtra.ts`, `directorOptions.ts` · 5 → 10 pola):** `polkadot`, `sakura_floral`, `tiedye_sunset`, `batik_geo`, dan `herringbone`.
11. [x] **Perkaya Aset Teks (`typographyExtra.ts`, `directorOptions.ts` · 4 → 8 gaya):** `film_yellow`, `neon_outline`, `typewriter`, dan `karaoke_minimal`.
12. [x] **Perkaya Aset Transisi (`transitions.ts`, `directorOptions.ts`, `chaosDirector.ts` · 4 → 8 gaya):** `cross_dissolve`, `zoom_blur`, `film_burn`, dan `glitch_soft`.
13. [x] **Perkaya Template Alur (`storyArcTemplates.ts` · 3 → 7 alur):** `old_reunion`, `heartbreak_rise`, `summer_holiday`, dan `sunset_confession`.
14. [x] **Perkaya Setpiece Memori / Flashback (`setpieceCatalog.ts`, `src/vclip/setpieces/` · 6 → 10 setpiece):** `bus_stop_rain`, `night_park`, `sunset_pier`, dan `apartment_balcony`.
15. [x] **Ikutkan `vehicleId` & `carColor` ke Random Lagu / Batch (`randomRoll.ts`, `batchAdapter.ts`):** mode non-chaos & *Batch* ikut merotasi mobil + warna (patuh *lock*).
16. [x] **Perkaya Aset Mobil Bawaan (`src/vclip/vehicles/` · 4 → 11 model):** `convertible` (atap terbuka `openTop`), `hatchback`, `pickup_retro`, `muscle_classic`, `wagon`, `campervan`, dan `kei_car`.
17. [x] **Opsi Toggle *Campur Kendaraan Dunia* (`entityVehicleId`, `chaosDirector.ts`, `VClipDirectorTab.tsx` · 21 unit):** default *off* (menjaga test `vclip.test.ts` tetap hijau), saat *on* ikut mencampur 21 kendaraan dunia nyata.
18. [x] **Verifikasi Visual Browser Fase 7 (`16:9` & `9:16`):** lulus — VClip Studio tampil normal dengan seluruh aset Fase 7 (11 kendaraan, 10 baju, 8 sepatu, 5 topi, 5 prop, & grading aktif), **`0` console error** (`willReadFrequently` warning minor di `seamlessSky.ts`).

### Fase 8 — Uji Aksi Intro, Random Mood, & Perkayaan Peta / Set / Aksi / Cuaca / Warna / Kamera — **Selesai**
> **Hasil Terverifikasi:** `npm run maps:sync` → **`31` peta** (`27` standar + `4` kids, `186` ad slot, `31` lane); `npm run vclip:sync` → **`163` plugin** (`8` mood, `14` setpiece + `none` = 15 opsi, `89` aksi, `11` cuaca, `10` color grade, `16` kamera); **`37/37` unit test lulus**; nol error TS di VClip/`src/maps/`; `compile_applet` sukses; cek browser **`16:9` & `9:16`** **`0` console error**.

19. [x] **Panel *Uji Aksi Intro* (`VClipIntroTestPanel.tsx`, `introTest.ts`, `VClipDirectorTab.tsx`):** kunci & putar 1 aksi dari seluruh `89` aksi (+ `16` kamera & `15` opsi setpiece) di slot `Intro` dengan *bypass* *Acak Dinamis*, filter `Semua` / `[SEKALI]` / `[LOOP]` / `Solo` / `Duo`, serta tombol `Putar di Intro` & `Lepas Kunci`.
20. [x] **Perkaya Koreografi & Ekspresi `Intro` (`storyboard.ts`, `storyArc.ts`):** lepas kunci ekspresi `'sad'` pada `intro` — adaptasi ke `moodId` lagu; buka pool kamera intro (`wide_establishing`, `crane_reveal`, `dolly_push`, `over_shoulder`, `car_side_rig`, dll.).
21. [x] **Masukkan Mood ke Random Lagu / Batch (`randomRoll.ts`, `batchAdapter.ts`, `VClipDirectorTab.tsx`):** acak lintas seluruh `8` mood + saklar *lock* `Mood` (`Kunci Acak` kini `7` tombol: `Mood`, `Alur`, `Baju`, `Sepatu`, `Topi`, `Prop`, `Mobil`).
22. [x] **Perkaya Preset Mood (`presetsExtra.ts`, `presets.ts`, `sceneSelector.ts` · 4 → 8 mood):** `fajar_damai` (*Fajar Damai*), `midnight_ballad` (*Midnight Ballad*), `summer_roadtrip` (*Summer Roadtrip*), dan `city_pop_90s` (*City Pop 90an*).
23. [x] **Perkaya Aset Peta (`src/maps/` · 25 → 31 peta):** `perempatan_shibuya`, `jembatan_senja`, `stasiun_pedesaan`, `gang_chinatown`, `danau_kabut`, dan `tebing_laut` (`186` ad slot, `31` lane).
24. [x] **Perkaya Set / Setpiece (`setpieceCatalog.ts`, `src/vclip/setpieces/` · 10 → 14 setpiece + `none`):** tambah `neon_konbini`, `warm_library`, `beach_campfire`, dan `string_light_park` (melengkapi `bus_stop_rain` & `apartment_balcony` dari Fase 7).
25. [x] **Perkaya Aksi Intro & Transisi (`src/vclip/actions/` · 81 → 89 aksi):** `open_gate`, `wipe_fog_window`, `stand_rain_busstop`, `tie_shoelaces`, `turn_on_desk_lamp`, `exit_tunnel_light`, `roll_car_window`, dan `duo_rail_lean` (lengkap dengan `soloBatch8Props.ts` & `duoBatch8Props.ts`).
26. [x] **Perkaya Aset Cuaca (`src/vclip/weather/` · 6 → 11 cuaca):** `heavy_storm` (dengan kilat `PointLight`), `morning_mist`, `autumn_leaves`, `fireflies_night`, dan `sunshower` (hujan + debu emas).
27. [x] **Perkaya Color Grade (`presetsExtra.ts`, `chaosDirector.ts`, `sponsor.ts` · 5 → 10 grading):** `teal_orange`, `golden_honey`, `pastel_mint`, `emerald_mist`, dan `sepia_warm`.
28. [x] **Perkaya Gaya Kamera (`src/vclip/cameras/extraCameras.ts` · 10 → 16 gaya):** `dolly_zoom`, `pedestal_rise`, `silhouette_backtrack`, `rack_focus_closeup`, `topdown_drone`, dan `low_wheel_chase` (termasuk override FOV dinamis).
29. [x] **Unit Test & Verifikasi Visual Fase 8 (`fase8.test.ts`, `vclip.test.ts`, `maps.test.ts`):** `37/37` test lulus, nol error TS VClip/`src/maps/`, `compile_applet` sukses, dan uji visual browser `16:9` & `9:16` (termasuk kunci `open_gate` + `dolly_zoom` + `neon_konbini` di mode potret) tampil bersih dengan `0` console error.

### Fase 9 — Multi-Spot & Arah Hadap Dinamis per Map (1 Map = Puluhan–Ratusan Lokasi) — **Selesai**
> **Hasil Terverifikasi:** generator multi-zona `mapSpots.ts` (`164` baris) + `mapSpotsMath.ts` (`150` baris), builder rotasi 8 kompas & kedalaman `9–120m` `realMapBuilder.ts` (`209` baris) + `realMapHost.ts` (`185` baris), **`41/41` unit test lulus**, `VCLIP_MAPS_TSC_OK`, `compile_applet` sukses, dan cek browser **`16:9` & `9:16`** **`0` console error** (spot acak bergeser lokasi/arah hadap, tanpa pita jalan di adegan non-mobil, pita jalan muncul saat filter `Jalur` aktif).

30. [x] **Generator *Spot Anchor* Multi-Zona (`src/sim/vclip/mapSpots.ts`, `mapSpotsMath.ts`):** pindai `terrain.size`, `waterLevel`, kemiringan, objek *scenic*, dan jalur untuk puluhan titik aman (*tengah, tepi utara/selatan/timur/barat, sudut, tepi air, dekat pohon/gedung, & jalur*).
31. [x] **Arah Hadap Kamera & Latar Acak (`headingRotY` / 8 Kompas):** putar patch terrain, air, prop *midground*, prop *distant*, dan siluet cakrawala terhadap `yaw` teracak (`U/TL/T/TG/S/BD/B/BL`) di `realMapBuilder.ts`.
32. [x] **Pisahkan Tipe Spot & Pita Jalan Berdasarkan Adegan:** adegan **mobil** / filter `Jalur` → spot jalur (+ pita jalan); adegan **alam/duduk/pantai/emosional** → spot lapang/tepi air/sudut (**tanpa** pita jalan abu-abu).
33. [x] **Random `(mapId, spotId, yawIndex, localOffset)` Anti-Ulang:** ganti `% 11` dengan `hashMapSpotKey(seed, slotIndex, mapId)` + `pickSpotShuffleIndex` deterministik lintas slot dan `spotOffset`.
34. [x] **Perluas Kedalaman Latar (`9–120m`):** patch `240×240m`, *sky dome* `168m`, `camera.far = 240`, *midground* (`9–58m`, maks `22`), *distant* (`58–120m`, maks `14`), plus siluet cakrawala `86–118m` saat prop jauh tipis.
35. [x] **Opsi Pilih/Kunci *Spot* Manual di Storyboard (`VClipStoryboardTab.tsx`):** dropdown *Auto Acak*, *Tepi Air*, *Tengah*, *Sudut*, *Tepi*, *Dekat Pohon/Gedung*, *Jalur* + tombol **Acak Spot Berikutnya** (`Geser Spot #N`).
36. [x] **Unit Test & Verifikasi Visual Fase 9 (`fase9.test.ts`):** `41/41` test lulus, deterministik & anti-ulang teruji, nol error TS VClip/`src/maps/`, cek browser `16:9` (perbandingan sebelum/sesudah klik *Acak Spot Berikutnya*) & `9:16` (filter `Jalur`) **`0` console error**.

### Fase 10 — Custom Wallpaper Langit / Panorama 360° Seamless — **Selesai**
> **Aset Terpasang:** `11` wallpaper `1280×720` (`1.png`–`11.png`) diekstrak dari `flowork-os/buang` ke **`public/vclip-wallpapers/`** dan ter-index otomatis ke `src/vclip/wallpapers.generated.ts` + `public/vclip-wallpapers/index.json` via `scripts/sync-wallpapers.mjs` (plus live Vite watcher: tambah/hapus file langsung ikut berubah!).

37. [x] **Folder Khusus Wallpaper + Auto-Index (`public/vclip-wallpapers/`, `scripts/sync-wallpapers.mjs`, `vite.config.ts`):** tambah/hapus gambar otomatis memperbarui index & pool acak (`predev`/`prebuild`, `npm run wallpapers:sync`, & watcher saat dev).
38. [x] **Auto-Seamless Wrap (360° Equirectangular & Foto 16:9) (`src/vclip/skies/seamlessSky.ts`):** rasio `1.9–2.15` (`~2:1`) → `SphereGeometry`; foto `16:9` / biasa → silinder *mirror-tiled* (`[gambar | flip-horizontal]`) + *feather seam blend* agar nol patahan saat pan kiri–kanan.
39. [x] ***Horizon Fog Skirt* (Lumer Tanah ↔ Wallpaper) (`src/vclip/skies/skyHost.ts`):** gradasi `fogHex` di pita bawah cakrawala agar terrain menyatu natural.
40. [x] ***Auto-Tint* Cahaya + Paralaks Lembut (`src/vclip/skies/skyHost.ts`, `vclipStage.ts`):** sampel warna langit gambar ke `hemiLight` (tetap menghormati `colorGrade`), sky dome mengikuti `camera.position.x/z`.
41. [x] **Upload Custom Wallpaper, *Lock*, & Slider Penyesuaian (`VClipWallpaperPanel.tsx`):** upload PNG/JPG/WebP + dropdown auto-index + tombol *Kunci* + slider *Rotasi*, *Elevasi*, dan *Kabut*.
42. [x] **Random Deterministik *Sky Wallpaper* (`src/sim/vclip/wallpapers.ts`):** *shuffle-bag* deterministik berbasis `seed` & `slotIndex` yang otomatis mengikuti daftar terbaru di `public/vclip-wallpapers/` (mode `Auto Acak` / `Gradasi Klasik` / pilih manual / upload custom).
43. [x] **Verifikasi Visual Browser Fase 10 (`16:9` & `9:16`):** terverifikasi langsung seamless wrap `360°` (`rotasi 180°` nol patahan) & kontras pencahayaan wallpaper (`wp_1`, `wp_3`) pada map 3D di VClip Studio (`0` console error, `0` warning `willReadFrequently`).

### Fase 11 — Ekspansi 19 Emosi Wajah Tersisa (`src/sim/vclip/expressions.ts` · 12 → 31 Ekspresi) — **Selesai**
> *12 ekspresi inti (`neutral`, `happy`, `sad`, `singing`, `angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, `relieved`) ada di Bagian 13. Item `#44`–`#62` berisi **19** emosi baru (`1 + 6 + 6 + 6 = 19`), total **31** ekspresi di `VCLIP_EXPRESSION_LIST` & `VCLIP_EXPRESSION_SPECS`:*

- **Emosi Dasar (Inti) — Sisa 1:**
  44. [x] **Jijik / Tidak Suka (`disgust`)** — kerut alis dalam, mata menyipit asimetris, mulut miring turun.
- **Emosi Romantis & Hangat — Sisa 6:**
  45. [x] **Cinta (`love`)** — senyum lembut, alis santai, tatapan hangat.
  46. [x] **Kagum / Takjub (`awe`)** — mata melebar berbinar, alis terangkat tinggi, mulut sedikit terbuka.
  47. [x] **Penuh Harap (`hopeful`)** — alis terangkat lembut, senyum tipis optimis, mata fokus ke atas/depan.
  48. [x] **Bangga (`proud`)** — dagu terangkat ringan, alis mantap, senyum miring yakin.
  49. [x] **Syukur (`grateful`)** — mata hampir terpejam lembut, senyum teduh.
  50. [x] **Semangat / Euforia (`excited`)** — mata besar cerah, senyum lebar terbuka.
- **Emosi Melankolis & Galau — Sisa 6:**
  51. [x] **Patah Hati (`heartbroken`)** — alis dalam naik tajam, mata sayu turun, bibir bergetar terbuka tipis.
  52. [x] **Kecewa (`disappointed`)** — kelopak mata berat setengah tertutup, mulut datar turun.
  53. [x] **Kesepian (`lonely`)** — tatapan kosong jauh, alis miring lembut sedih.
  54. [x] **Menyesal (`regretful`)** — alis melengkung cemas ke dalam, pandangan merunduk.
  55. [x] **Hampa / Lelah Batin (`empty`)** — mata datar redup, tanpa senyum, kedip lambat.
  56. [x] **Melamun / Nostalgia (`nostalgic`)** — senyum tipis sendu, pandangan melayang.
- **Emosi Konflik & Tegang — Sisa 6:**
  57. [x] **Cemas / *Overthinking* (`anxious`)** — alis tegang rapat naik di tengah, mulut rapat tegang, kedip cepat.
  58. [x] **Cemburu (`jealous`)** — alis menyipit miring tajam, mulut menipis ke samping.
  59. [x] **Curiga (`suspicious`)** — satu alis turun lebih dalam, mata menyipit fokus menyamping.
  60. [x] **Bingung (`confused`)** — alis asimetris (satu naik satu datar), mulut sedikit miring.
  61. [x] **Frustrasi (`frustrated`)** — alis turun rapat, mata tegang terpejam sebagian, mulut terbuka menahan emosi.
  62. [x] **Tertekan (`overwhelmed`)** — alis tinggi rapat, mata melebar lelah, napas berat.
- 63. [x] **Sambungkan 19 Ekspresi Baru ke `storyArc.ts` & `sceneSelector.ts` + Unit Test:** dipetakan lewat `src/sim/vclip/actionExpressions.ts` (seluruh 89 aksi + 8 mood, override `intro` tidak lagi dipaksa `'sad'`), `fase11.test.ts` lulus (`46/46` test hijau), bug oklusi `hairCap`/`bangs` menutupi mata & alis diperbaiki di `buildCharacterCore.ts` dan diverifikasi close-up (`rack_focus_closeup`) pada `duo_jealous` & `look_sky`.

### Fase 12 — Ekspansi Besar Katalog Adegan Baru (Semua Kategori) — **Selesai**
> **SELESAI:** `59` plugin baru (`34` duo + `25` solo) + `3` adegan yang sudah ada sebelumnya (`tie_shoelaces` #56, `roll_car_window` #60, `exit_tunnel_light` #62) = **`148` total aksi** (`222` total plugin VClip). Seluruh item mematuhi `[PAKET: ...]`, menyembunyikan prop duplikat, membedakan **`[SEKALI]`** vs **`[LOOP]`**, dan terhubung ke ekspresi Fase 11 + `sceneSelector`.

- **A. Memori (2 Orang) — Wahana & Aktivitas Seru Baru (13):**
  1. [x] **Naik kincir angin / bianglala raksasa bareng (`duo_ferris_ride`)** — `[PAKET: kabin gondola kaca + rangka bianglala berputar + lampu warna]` · **`[LOOP]`** *(duduk di dalam gondola naik-turun melihat pemandangan, beda dari `duo_amusement_park` yang berdiri di bawah; rangka ikut `propColor`)*
  2. [x] **Naik *roller coaster* bareng (`duo_roller_coaster`)** — `[PAKET: rel lengkung naik-turun + gerbong kursi berdua + palang pengaman + ekspresi excited/fear]` · **`[LOOP]`** *(gerbong meluncur di jalur berliku dengan kemiringan & tangan terangkat; bodi ikut `carColor`)*
  3. [x] **Naik komidi putar / *carousel* bareng (`duo_carousel`)** — `[PAKET: atap kanopi lampu + tiang emas + 2 kuda/kursi naik-turun berputar]` · **`[LOOP]`** *(kanopi ikut `propColor`)*
  4. [x] **Naik balon udara bareng (`duo_hot_air_balloon`)** — `[PAKET: keranjang anyam + 4 tali + balon besar + burner api lembut]` · **`[LOOP]`** *(kain balon ikut `propColor`)*
  5. [x] **Naik sepeda tandem bareng (`duo_tandem_bike`)** — `[PAKET: sepeda 2 sadel + roda berputar + keranjang depan]` · **`[LOOP]`** *(rangka ikut `propColor`)*
  6. [x] **Naik kapal feri / *cruise* di dek luar (`duo_ferry_deck`)** — `[PAKET: pagar dek besi + haluan kapal + angin/buih air]` · **`[LOOP]`** *(dua karakter bersandar menatap laut)*
  7. [x] **Main layang-layang bareng (`duo_fly_kite`)** — `[PAKET: layang-layang di udara + gulungan benang + tali terhubung]` · **`[LOOP]`** *(layang-layang ikut `propColor`)*
  8. [x] **Main salju / seluncur es / lempar bola salju (`duo_snow_play`)** — `[PAKET: gundukan salju + manusia salju kecil]` · **`[LOOP]`** *(dua karakter tertawa saling melempar salju lembut)*
  9. [x] **BBQ / masak mie malam bareng (`duo_night_bbq`)** — `[PAKET: panggangan portabel + bara api + asap + 2 kursi lipat]` · **`[LOOP]`**
  10. [x] **Main *arcade* / mesin capit boneka (`duo_claw_machine`)** — `[PAKET: kabinet mesin capit bercahaya + joystick + cakar bergerak]` · **`[SEKALI]` — DILARANG LOOPING** *(tarik tuas sekali → boneka terangkat & sorak)*
  11. [x] **Belanja / jalan di pasar malam lampion (`duo_night_market`)** — `[PAKET: gerobak/tenda kain + untaian lampu + 2 kantong belanja]` · **`[LOOP]`**
  12. [x] **Karaoke bareng di panggung kecil (`duo_karaoke`)** — `[PAKET: 2 mikrofon + layar lirik kecil + lampu sorot]` · **`[LOOP]`**
  13. [x] **Naik skuter listrik / *skateboard* berdua (`duo_skating_pair`)** — `[PAKET: 2 skateboard/skuter + roda berputar]` · **`[LOOP]`**
- **B. Memori (2 Orang) — Romantis & Manis Baru (9):**
  14. [x] **Saling tukar satu sisi *earphone* (`duo_share_earphone`)** — `[PAKET: kabel + 2 earphone + sembunyikan headphone pribadi]` · **`[SEKALI]` — DILARANG LOOPING** *(dipasang sekali → mendengarkan musik berdampingan)*
  15. [x] **Menulis / menggantung gembok cinta di pagar (`duo_love_lock`)** — `[PAKET: pagar besi + gembok emas]` · **`[SEKALI]` — DILARANG LOOPING** *(kunci dikaitkan sekali lalu tersenyum)*
  16. [x] **Mengikat pita harapan di pohon (`duo_wish_ribbon`)** — `[PAKET: cabang pohon + 2 pita warna propColor]` · **`[SEKALI]` — DILARANG LOOPING**
  17. [x] **Berdansa di bawah untaian lampu *string* (`duo_string_dance`)** — `[PAKET: 2 tiang kayu + lengkung lampu string hangat]` · **`[LOOP]`**
  18. [x] **Menonton hujan meteor / bintang jatuh (`duo_meteor_shower`)** — `[PAKET: selimut tikar + garis meteor melintas langit]` · **`[LOOP]`**
  19. [x] **Menyeka rintik hujan / rambut pasangan (`duo_wipe_rain`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(sentuh lembut sekali lalu tersenyum malu)*
  20. [x] **Berbagi jaket saat kedinginan (`duo_share_jacket`)** — `[PAKET: jaket luar ikut accentColor]` · **`[SEKALI]` — DILARANG LOOPING** *(disampirkan sekali ke bahu pasangan)*
  21. [x] **Menulis nama di pasir pantai bareng (`duo_draw_sand`)** — `[PAKET: bidang pasir + ranting kayu + simbol hati]` · **`[SEKALI]` — DILARANG LOOPING**
  22. [x] **Melepas lampion berdua (`duo_release_lantern`)** — `[PAKET: 1 lampion besar hangat dipegang berdua → melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**
- **C. Memori (2 Orang) — Konflik & Drama Baru (6):**
  23. [x] **Menahan tangan sebelum salah satu pergi (`duo_grab_hand`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(satu melangkah → tangan tertahan → berhenti saling menatap)*
  24. [x] **Melempar cincin / gelang kenangan ke meja (`duo_throw_ring`)** — `[PAKET: meja kayu + cincin emas memantul tipis]` · **`[SEKALI]` — DILARANG LOOPING** *(dilempar sekali lalu berbalik)*
  25. [x] **Menutup pintu memisahkan dua sisi (`duo_door_apart`)** — `[PAKET: kusen pintu + daun pintu menutup pelan ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING**
  26. [x] **Berpapasan & bahu bersenggolan lalu terdiam (`duo_brush_past`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(lewat sekali → berhenti → menoleh samar)*
  27. [x] **Bertengkar di bawah hujan lalu membisu (`duo_rain_argue`)** — `[PAKET: payung jatuh miring di tengah hujan ikut propColor]` · **`[LOOP]`**
  28. [x] **Mematikan lampu ruangan lalu pergi (`duo_turn_off_light`)** — `[PAKET: lampu lantai + saklar]` · **`[SEKALI]` — DILARANG LOOPING** *(cahaya redup sekali → karakter keluar frame)*
- **D. Memori (2 Orang) — Dukungan & Perpisahan Baru (6):**
  29. [x] **Janji kelingking (*pinky promise*) (`duo_pinky_promise`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(kait tangan sekali lalu tersenyum mantap)*
  30. [x] **Menarik pasangan ke dalam kereta sebelum pintu tutup (`duo_pull_train`)** — `[PAKET: pintu gerbong kereta geser]` · **`[SEKALI]` — DILARANG LOOPING**
  31. [x] **Mengantar sampai pagar rumah (`duo_walk_gate`)** — `[PAKET: pagar/gerbang rumah ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang → lambaian tenang)*
  32. [x] **Duduk di tangga darurat saat lelah (`duo_stairs_rest`)** — `[PAKET: 3 anak tangga beton + lampu temaram]` · **`[LOOP]`**
  33. [x] **Melepas balon / surat bersama (`duo_release_balloon`)** — `[PAKET: 2 balon warna propColor melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**
  34. [x] **Tos / bersandar punggung kompak (`duo_back_lean`)** — `[POSE]` · **`[LOOP]`**
- **E. Memori (1 Orang) — Melankolis, Rindu & Merenung Baru (7):**
  35. [x] **Duduk di halte hujan melihat bus lewat (`wait_bus_rain`)** — `[PAKET: bangku halte + atap halte + siluet bus melintas]` · **`[LOOP]`**
  36. [x] **Menulis nama di kaca jendela berembun (`foggy_window_write`)** — `[PAKET: jendela kaca buram + goresan jari]` · **`[SEKALI]` — DILARANG LOOPING**
  37. [x] **Menatap laut dari ujung tebing berangin (`cliff_watch`)** — `[PAKET: batu tebing + pagar kayu tipis + ombak jauh]` · **`[LOOP]`**
  38. [x] **Menunggu panggilan ponsel di sofa (`wait_phone_call`)** — `[PAKET: sofa + ponsel menyala di tangan]` · **`[LOOP]`**
  39. [x] **Memegang gelas dingin di meja kosong (`cold_glass_bar`)** — `[PAKET: meja bar/kayu + gelas kaca berisi es]` · **`[LOOP]`**
  40. [x] **Melihat kalender dengan tanggal dilingkari (`look_calendar`)** — `[PAKET: papan kalender meja + lingkaran merah]` · **`[SEKALI]` — DILARANG LOOPING**
  41. [x] **Berdiri di tengah jembatan malam berembun (`bridge_night_stand`)** — `[PAKET: pagar jembatan besi + 2 lampu jalan]` · **`[LOOP]`**
- **F. Memori (1 Orang) — Emosi Meledak & Konflik Batin Baru (6):**
  42. [x] **Melempar ponsel ke kasur / sofa (`toss_phone_bed`)** — `[PAKET: kasur/sofa + ponsel terlempar & diam]` · **`[SEKALI]` — DILARANG LOOPING**
  43. [x] **Mendorong kursi sampai jatuh (`push_chair`)** — `[PAKET: kursi kayu yang terguling sekali lalu diam]` · **`[SEKALI]` — DILARANG LOOPING**
  44. [x] **Meremas kertas lirik lalu membuangnya (`crumple_paper`)** — `[PAKET: lembar kertas → bola kertas jatuh ke lantai]` · **`[SEKALI]` — DILARANG LOOPING**
  45. [x] **Menjatuhkan bingkai foto ke lantai (`drop_photo_frame`)** — `[PAKET: bingkai foto jatuh miring + 4 serpihan kaca tipis]` · **`[SEKALI]` — DILARANG LOOPING**
  46. [x] **Berlutut kehabisan tenaga di hujan (`kneel_exhausted`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(turun berlutut sekali → menunduk bernapas berat)*
  47. [x] **Menggenggam erat pagar besi di angin kencang (`grip_fence_rain`)** — `[PAKET: pagar kawat/besi]` · **`[LOOP]`**
- **G. Memori (1 Orang) — Tenang, Lembut & Nostalgia Baru (7):**
  48. [x] **Memutar piringan hitam / *vinyl* (`play_vinyl`)** — `[PAKET: meja + turntable vinyl berputar + lengan jarum]` · **`[SEKALI]` — DILARANG LOOPING** *(turunkan jarum sekali → nikmati musik)*
  49. [x] **Menyeduh kopi *pour-over* (`brew_pourover`)** — `[PAKET: meja + dripper + teko leher angsa + uap]` · **`[LOOP]`**
  50. [x] **Menyalakan lilin aromaterapi (`light_candle`)** — `[PAKET: meja + lilin kaca + korek + nyala hangat]` · **`[SEKALI]` — DILARANG LOOPING**
  51. [x] **Membaca buku di *hammock* / ayunan gantung (`read_hammock`)** — `[PAKET: 2 tiang + kain hammock ayun + buku terbuka]` · **`[LOOP]`**
  52. [x] **Menerbangkan layang-layang sendirian (`fly_kite_solo`)** — `[PAKET: layang-layang ikut propColor + benang]` · **`[LOOP]`**
  53. [x] **Memberi makan kucing / burung di taman (`feed_stray_cat`)** — `[PAKET: mangkuk makan + hewan cameo duduk makan]` · **`[SEKALI]` — DILARANG LOOPING**
  54. [x] **Mencelupkan kaki di tepi sungai / pantai (`dip_feet_water`)** — `[PAKET: tepi batu/dermaga rendah + riak air meluas]` · **`[LOOP]`**
- **H. Memori (1 Orang) — Bangkit, Harapan & Perjalanan Baru (8):**
  55. [x] **Membuka pagar / gerbang keluar rumah (`open_gate_out`)** — `[PAKET: pagar + gerbang berengsel ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang sekali → melangkah keluar)*
  56. [x] **Mengikat tali sepatu siap berlari (`tie_shoelaces`)** *(sudah ada)* — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(jongkok ikat sekali → berdiri tegap)*
  57. [x] **Naik tangga menuju cahaya atap (`climb_rooftop_stairs`)** — `[PAKET: tangga beton 5 trap + pintu cahaya atas]` · **`[SEKALI]` — DILARANG LOOPING**
  58. [x] **Menempel stiker tiket baru di koper (`tag_suitcase`)** — `[PAKET: koper ikut propColor + tag warna]` · **`[SEKALI]` — DILARANG LOOPING**
  59. [x] **Berdiri di haluan kapal menghadap horizon (`stand_boat_bow`)** — `[PAKET: haluan kapal + pagar + buih ombak]` · **`[LOOP]`**
  60. [x] **Menurunkan kaca mobil menghirup angin (`roll_car_window`)** *(sudah ada)* — `[PAKET: pintu/kaca mobil ikut carColor]` · **`[SEKALI]` — DILARANG LOOPING** *(kaca turun sekali → wajah tersenyum kena angin)*
  61. [x] **Menyalakan lampu meja kerja baru (`turn_on_lamp`)** — `[PAKET: meja + lampu belajar + cahaya hangat menyala]` · **`[SEKALI]` — DILARANG LOOPING**
  62. [x] **Keluar dari terowongan menuju cahaya pagi (`exit_tunnel_light`)** *(sudah ada)* — `[PAKET: lengkung terowongan gelap + cahaya terang depan]` · **`[SEKALI]` — DILARANG LOOPING**

### Fase 13 — Adegan Reaktif Musik: Panggung, Club, Konser & *Audio Spectrum / EQ* 3D — **Selesai**
> **SELESAI:** Ekspansi **`spectrum8` / `spectrum16` deterministik** (`src/sim/vclip/audioSpectrum.ts`, *scrub* === *MP4*), hook penuh `audioBands` + `beatPulse01` ke `actionPropsHost.ts` & `duoPropsHost.ts`, serta **`20` plugin adegan musik baru** (`4` duo + `16` solo; `2` `[SEKALI]` + `18` `[LOOP]`) = **`168` total aksi** (`242` total plugin VClip).

- **A. Fondasi & Setpiece Reaktif Musik:**
  1. [x] **Ekspansi Spektrum Multi-Bar Deterministik (`src/sim/vclip/audioBands.ts`):** tambah kurva `spectrum8` / `spectrum16` (pure PCM, nol DOM) agar semua adegan panggung/club/EQ bisa membaca tinggi bar per frekuensi secara identik saat *preview* & *export MP4*.
  2. [x] **Hook `audioBands` + `beatPulse01` ke Paket Properti Aksi (`actionPropsHost.ts`, `duoPropsHost.ts`):** oper pita frekuensi ke seluruh plugin adegan musik sehingga bukan cuma kamera/cahaya global yang berdenyut, tetapi *mesh* 3D ikut memompa.
- **B. Adegan Club, DJ & Lantai Dansa (6 Plugin):**
  3. [x] **Di Dalam Club / Lantai Dansa LED (`club_dance_floor`)** — `[PAKET: grid lantai LED warna-warni + pilar EQ neon + bola disko berputar]` · **`[LOOP]`** · *Trigger: `bass` memompa ubin lantai & pilar bawah; `treble` memicu kilau bola disko; `beatPulse` memicu sapuan lampu.*
  4. [x] **DJ Booth & *Turntable* Club (`dj_booth_drop`)** — `[PAKET: meja DJ + 2 deck piringan + mixer VU meter LED + backdrop speaker]` · **`[LOOP]`** · *Trigger: `bass` menggetarkan cone speaker; `mid` menggerakkan jarum/bar VU meter; tangan mengayun sesuai BPM; trim ikut `propColor`.*
  5. [x] **Duo Joget di Tengah Club (`duo_club_dance`)** — `[PAKET: lantai dansa neon + 2 sorot lampu bergerak + partikel bokeh]` · **`[LOOP]`** · *Trigger: gerak bahu/kepala sinkron `beatPulse`; warna sorot ikut `propColor`.*
  6. [x] **Menatap Dinding *Equalizer* 3D Raksasa (`eq_wall_stage`)** — `[PAKET: dinding 16 tiang Audio Spectrum 3D melengkung + refleksi lantai]` · **`[LOOP]`** · *Trigger: tiap tiang mengikuti tinggi `spectrum16` (bass kiri, mid tengah, treble kanan).*
  7. [x] **Lorong Neon Berdenyut (`neon_eq_tunnel`)** — `[PAKET: 10 cincin gerbang neon berjajar ke dalam]` · **`[LOOP]`** · *Trigger: `bass` memperbesar radius cincin bergelombang dari belakang ke depan; karakter berjalan mengikuti tempo.*
  8. [x] **Bagasi Mobil Audio *Subwoofer* (`car_bass_trunk`)** — `[PAKET: mobil ikut `carColor` + 2 speaker subwoofer raksasa bergetar + bar LED EQ]` · **`[LOOP]`** · *Trigger: `bass` memompa membran subwoofer & gelombang cincin udara tipis; lampu neon ikut irama.*
- **C. Adegan Panggung & Konser Live (7 Plugin):**
  9. [x] **Bernyanyi di Atas Panggung Besar (`stage_lead_vocal`)** — `[PAKET: stand mikrofon + layar EQ panggung + 4 lampu sorot + monitor lantai]` · **`[LOOP]`** · *Trigger: `mid` menggerakkan *lip-sync*/gestur & grafik vokal; `bass` memicu strobo tipis; `beatPulse` menaikkan flare sorot.*
  10. [x] **Nonton Konser dari Barisan Penonton (`concert_crowd_solo`)** — `[PAKET: barisan siluet penonton + panggung jauh bercahaya + puluhan *lightstick*]` · **`[LOOP]`** · *Trigger: seluruh penonton & *lightstick* melompat/melambai sinkron `beatPulse`; layar panggung menampilkan EQ.*
  11. [x] **Nonton Konser Bareng di Festival (`duo_concert_crowd`)** — `[PAKET: pagar barikade + panggung festival + *lightstick* + konfeti]` · **`[LOOP]`** · *Trigger: kedua karakter mengangkat tangan ikut `beatPulse`; `treble` menyalakan kilau kembang api panggung.*
  12. [x] **Duo Duet di Panggung Sorot Akustik/Rock (`duo_stage_spotlight`)** — `[PAKET: panggung kayu + 2 lampu sorot silang + mic + speaker amp + backdrop EQ]` · **`[LOOP]`** · *Trigger: `mid` mengatur intensitas sorot ke penyanyi; `bass` menggetarkan amp.*
  13. [x] **Drop Klimaks *Confetti & Pyrotechnic* (`stage_drop_burst`)** — `[PAKET: panggung + 4 semburan percik emas/api tepi + hujan konfeti]` · **`[SEKALI]` — DILARANG LOOPING** · *Trigger: meledak sekali di puncak awal slot (`localSec`) saat energi tinggi lalu karakter merentangkan tangan.*
  14. [x] **Ruang *Backstage* Sebelum Naik Panggung (`backstage_ready`)** — `[PAKET: tirai panggung tebal + cahaya sorot bocor dari celah + mic di tangan]` · **`[SEKALI]` — DILARANG LOOPING** · *Trigger: melangkah keluar dari balik tirai sekali menuju sorot cahaya.*
  15. [x] **Panggung Atap *Rooftop* DJ Malam (`rooftop_dj_session`)** — `[PAKET: meja DJ + 2 speaker + untaian lampu + EQ ring di belakang]` · **`[LOOP]`** · *Trigger: `bass` membesarkan *EQ ring* dan menggetarkan lampu string.*
- **D. Adegan Instrumen Band & Visualizer Artistik (7 Plugin):**
  16. [x] **Main Gitar Listrik + *Amp* Bergetar (`play_electric_guitar`)** — `[PAKET: gitar listrik ikut `propColor` + sembunyikan gitar pribadi + *amplifier* & VU meter]` · **`[LOOP]`** · *Trigger: `mid`/`treble` menggerakkan senar/led *amp* & ayunan strumming cepat; `bass` memompa speaker.*
  17. [x] **Main Drum Set Reaktif (`play_drum_set`)** — `[PAKET: kick drum + snare + 2 tom + 2 cymbal + stik di tangan]` · **`[LOOP]`** · *Trigger: `bass` memompa *kick drum*; `mid` memicu pukul *snare*; `treble` menggetarkan *cymbal*.*
  18. [x] **Main Keyboard / Synth LED (`play_synth_keys`)** — `[PAKET: stand keyboard + tuts menyala LED + panel VU bar di belakang]` · **`[LOOP]`** · *Trigger: tuts menyala acak deterministik mengikuti `mid`/`treble`.*
  19. [x] **Duet Gitaris & Drummer / Band Mini (`duo_band_jam`)** — `[PAKET: amp + gitar listrik + drum mini + lampu panggung]` · **`[LOOP]`** · *Trigger: bass/snare/cymbal selaras `audioBands`, gerak tubuh sinkron BPM.*
  20. [x] **Berdiri di Tengah *Circular Audio Spectrum* (`circular_eq_ring`)** — `[PAKET: 24 batang EQ melingkar 360° mengelilingi karakter + lantai refleksi]` · **`[LOOP]`** · *Trigger: setiap batang naik-turun mengikuti `spectrum16` (bagus banget buat shot `9:16` Shorts & `16:9` MV!).*
  21. [x] **Melayang / Berdiri di Depan *Waveform* 3D (`waveform_horizon`)** — `[PAKET: pita gelombang suara 3D raksasa membentang di cakrawala]` · **`[LOOP]`** · *Trigger: bentuk gelombang melengkung real-time mengikuti `mid`/`bass`/`treble`.*
  22. [x] **Studio Rekaman & *VU Meter* Analog (`studio_mic_booth`)** — `[PAKET: mic kondensor + *pop filter* + kaca ruang kontrol + panel 2 *VU meter* jarum]` · **`[LOOP]`** · *Trigger: jarum *VU meter* melompat akurat mengikuti `mid` vokal saat karakter bernyanyi.*

### Fase 14 — Gerak Nyata (Mobil/Jalan/Lari Maju) & Variasi *Angle* Benda Sekeliling — **Selesai**
> **Hasil Terverifikasi:** `src/sim/vclip/motion.ts`, tekstur permukaan UV-scroll (`surfaceTextures.ts`), paralaks berlapis (`realMapMotion.ts`, `realMapBuilder.ts`, `realMapHost.ts`), *outdoor billboard scroll* (`ads/index.ts`), `6` kamera reveal/tracking baru (`fase14Cameras.ts` → **`22` kamera / `248` plugin**), *snap* deterministik saat *scrub*, **`24/24` unit test lulus**, `VCLIP_MAPS_TSC_OK`, `compile_applet` sukses, dan verifikasi visual `16:9` & `9:16` (`0` error / `0` warning).

1. [x] **Gerak Maju Nyata Saat Mengemudi (`drive_cruise`, `car_window_view` di `vclipStage.ts`, `realMapHost.ts`):** geser/scroll patch lingkungan, marka jalan, lampu, dan prop sekitar secara nyata berlawanan arah laju mobil (`-Z`) dengan paralaks berlapis (`mid`, `far`, `mound` & panggung *fallback* kota/pohon/lampion) sementara kamera *tracking* tetap fokus mengunci mobil & penumpang utama.
2. [x] **Gerak Maju Nyata Saat Berjalan & Berlari (`isMovingVClipAction` di `vclipStage.ts`, `realMapHost.ts`):** karakter benar-benar melangkah/berlari maju melintasi map & prop sekeliling (kecepatan selaras stride kaki agar nol *foot-sliding*), bukan diam di tempat sambil mengayun kaki.
3. [x] ***Foreground / Object Reveal Camera* (`src/vclip/cameras/`):** tambahkan gaya kamera baru `foreground_prop_reveal` yang mengambil *angle* dari sisi benda sekeliling terlebih dahulu lalu melakukan *pan / dolly* halus menuju objek/tokoh utama.
4. [x] **Perluas Variasi *Move View* & *Framing* Saat Bergerak (`src/vclip/cameras/`):** tambahkan `low_chase_side_pan`, `through_object_peek`, `pullback_env_reveal`, `diagonal_leading_track`, dan `over_shoulder_follow` (total **22 kamera / 248 plugin**, masuk rotasi `director.ts` & `chaosDirector.ts`).
5. [x] **Unit Test & Verifikasi Visual Fase 14:** lolos `fase14.test.ts` (3/3), suite VClip (24/24 subset terkait, 52/52 sebelumnya), `VCLIP_MAPS_TSC_OK`, `compile_applet`, *snap* deterministik kamera saat *scrub* waktu (`preview === export MP4`), serta verifikasi visual `16:9` (`0:00` → `0:08`) dan `9:16` (`0` error / `0` warning).

---

## 15. VClip Studio — Fase 15 (15A–15H) & Perbaikan Audit (Dipindahkan dari `roadmap.md`)

Seluruh item `[x]` dari **Fase 15A–15H** serta perbaikan audit & rasio layar telah selesai diimplementasikan, lolos `65/65` tes `src/sim/vclip/*.test.ts`, `compile_applet`, nol error TypeScript non-test, dan verifikasi visual browser (`0` console error):

### 15A. Filter Universal & Blacklist Aset (`src/sim/vclip/worldCatalog.ts`, `mapPool.ts`)
- [x] Blacklist edukasi/anak & properti mainan (`letter_block`, `number_block`, `shape_block`, `counting_tower`, `domino_block`, `birthday_cake`, `color_garage`, `color_tunnel`, `foam_car_wash`, `mystery_garage`, `ad_billboard`, `branding_sign`, `physics_ball`, `ring_gate`, `trampoline`, `swing_gate`, `wobble_bridge`, `ramp`, dll.), kunci `barn` ke tema pedesaan, serta batasi `mud_puddle`/`traffic_cone` per tema.
- [x] Pengeluaran 4 map `kind: "kids"` (`parade_warna`, `tanjakan_bola`, `kebun_traktor`, `pantai_pesawat`) serta `taman_dino`/`mega_ramp` dari pool acak VClip (tanpa menghapus map dari repo game utama).
- [x] Pemisahan kendaraan **Universal** vs **Tema Khusus** (tank, traktor, dump truck, monster truck), blokir total karakter fantasi/non-manusia, dan aturan hewan universal vs liar/eksotis.

### 15B. Wallpaper Langit Plug-and-Play (Gambar & Video Looping) (`scripts/sync-wallpapers.mjs`, `vite.config.ts`, `src/vclip/skies/skyHost.ts`)
- [x] Auto-indexer mendukung gambar (`.png/.jpg/.jpeg/.webp`) & video looping (`.mp4/.webm/.mov`) memakai `statSync` (tanpa membaca seluruh video ke RAM), event `add/change/unlink` dengan debounce `250 ms`, dan fallback otomatis jika file yang di-lock dihapus.
- [x] `skyHost.ts` mendukung `THREE.VideoTexture` dengan UV mirror seamless shader, sinkronisasi `currentTime` (*scrub === export MP4*), auto-tint cahaya horizon (`sampleVideoHorizonRgb`), dan LRU cache (`6` gambar + `2` video).
- [x] **`65` wallpaper ter-index** (`52` PNG + `13` MP4 looping) di `public/vclip-wallpapers/` & UI `VClipWallpaperPanel.tsx`.

### 15B.5. Ratusan Angle & Spot Nyata per Map (`src/sim/vclip/mapSpots.ts`, `angleProfiles.ts`, `src/vclip/cameras/index.ts`)
- [x] Generator spot multi-zona dengan azimuth kontinu `0°–360°` (anti-repeat `>= 35°`), jarak scenic `6/12/22/36m`, dan multi-posisi lane `t = 0.05..0.95`.
- [x] Matriks 7 kelas framing (`ultra_wide_vista`, `elevated_aerial`, `low_hero_wormeye`, `side_long_lens`, `medium_story`, `closeup_emotion`, `foreground_frame`) + rule-of-thirds + UI override di Storyboard.
- [x] *(Audit fix)* Menghapus batasan keras jarak/ketinggian/azimuth pada `updateVClipCamera` dan meneruskan `mapId` ke `generateMapSpotAnchors` agar eksklusi per-map selalu aktif.

### 15C. Pemisahan 3 Lapisan & Scatter Pemanis (`src/sim/vclip/groundPool.ts`, `sceneryScatter.ts`, `src/vclip/stages/sceneryScatterHost.ts`)
- [x] Pemisahan ground/terrain acak dari karakter & setpiece, opsi lock tanah, serta fallback stage bersih.
- [x] Scatter pemanis deterministik dengan hard cap, exclusion radius `>= 4.2m`, dan dukungan scroll `-Z`.

### 15D. Jendela Rumah & Ruangan Tembus (`src/props/buildings/house/model.ts`, `src/vclip/setpieces/*.ts`)
- [x] Lubang jendela asli + kaca transparan tipis pada `bedroomWindow`, `nightCafe`, `warmLibrary`, `trainSunset`, dan `neonKonbini` dengan `skyWallpaperHost` tetap aktif saat interior.

### 15E. Objek Bernyawa & Kendaraan Langit Bergerak (`src/vclip/ambient/`)
- [x] `Multi-Living Ambient Host` memisahkan layer langit (`hot_air_balloon`, `prop_plane`, `light_jet`, `helicopter`, `songbird`/`owl`/`crow` dengan kepak sayap) dan layer darat (hewan patrol/roam dengan animasi & kompensasi `scrollZ`, kendaraan pemanis bergerak).

### 15F. Mesin Acak Independen & Random Warna per Sesi (`src/sim/vclip/randomRoll.ts`, `chaosDirector.ts`, `batchAdapter.ts`)
- [x] Shuffle-bag independen per lapisan (`4/8/12/16/20/24` dtk), aturan anti-ulang berurutan, fingerprint pembuka `0:00`, evolusi mid-cut (`16/20/24` dtk), variasi rotasi/flip/video `startOffset`, *auto color-bridge*, serta random wajib warna baju/aksesoris/kendaraan per sesi (patuh *lock*).

### 15G. Storyboard Per-Sesi (`src/components/vclip/tabs/VClipStoryboardTab.tsx`, `src/sim/vclip/storyboard.ts`)
- [x] Skema `segment.overrides?` opsional per kartu, dropdown peta universal, chip filter kategori aksi, dan tombol cepat (`Reset`, `Acak Angle`, `Acak Spot`, `Ambient On/Off`, `Kunci`, `Terapkan Semua`).

### 15H. Perbaikan 5 Bug Kritis & Audit Lanjutan
- [x] **BUG #1** — Clearance tinggi atap vs `seatY` untuk 11 model kendaraan (`buildVehicle.ts`).
- [x] **BUG #2** — Jendela kereta & interior tembus wallpaper; *(audit fix)* mengganti `winMat` oranye solid pada `duoBatch7Props.ts` (`duo_train_ride`) menjadi kaca transparan tipis `MeshPhysicalMaterial` (`opacity: 0.16`, `depthWrite: false`).
- [x] **BUG #3** — Batas maksimal 2 adegan berdiri berturut-turut di `sceneSelector.ts` (teruji di 60 lagu seeded).
- [x] **BUG #4** — Sinkronisasi `[SEKALI]` `climb_rooftop_stairs` ke `rStairs` (`soloBatch10Props.ts`); *(audit fix)* menghilangkan double-offset `rig.hips.position.z = forwardZ * 0.25` dan double-count tinggi trotoar `+ 0.08`.
- [x] **BUG #5** — Remake `duo_horse_ride` memakai rig hewan asli `assetId: 'horse'`, pelana kulit, & tali kekang.
- [x] *(Audit fix tambahan)* Menyembunyikan marker tanah (`walkGroup`) saat adegan diam + mengganti kerucut hijau neon dengan semak rendah halus (`realMapMotion.ts`); memperbaiki pose duduk & posisi tikar `duo_meteor_shower` (`duo_meteor_shower/index.ts`, `duoFase12Staging.ts`); memperbaiki 2 error TS non-test (`propsAndTerrain.ts` `'down' -> 'fallen'`, dan 4 ID senjata tank pada `WeaponArchetype`).
- [x] **Rasio Presisi `16:9`, `9:16` & `21:9` Aktif Penuh:** `VClipStudioView.tsx`, `VClipStudioHeader.tsx`, `src/sim/videoGen/types.ts`, `planner.ts`, dan `vclipExporter.ts` kini merender & mengekspor rasio presisi `16:9`, `9:16`, dan **`21:9`** penuh sampai atas tepat di bawah header tanpa gepeng dan tanpa bar letterbox hitam bawaan.

