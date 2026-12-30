# Daftar Lengkap Fitur Aktual — FLOW-ANIMATION (`filtur.md`)

> Dokumen ini disusun dari **audit langsung kode sumber** (bukan hanya `ARCHITECT.md` atau `ROADMAP.md`), sebagai acuan tunggal agar ide pengembangan berikutnya **tidak duplikat** dan **tidak mengarang fitur yang sebenarnya belum/sudah ada**.

---

## 1. Ringkasan Audit & Tech Stack

- **Total ukuran kode `src/`:** ~35.736 baris (`src/App.tsx`, `src/components/`, `src/engine/`, `src/sim/`)
- **Plugin Modular:** **56** objek (`src/objects/*.ts`) + **21** peta (`17` standar + `4` preset YouTube Kids Live di `src/maps/*.ts`)
- **Unit Test:** **24** file `*.test.ts` (`node:test` + `tsx`)
- **Framework:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `lucide-react`
- **3D & Asset:** Three.js (`^0.188.0`), `GLTFLoader`, `OBJLoader`, `FBXLoader`, `JSZip`, procedural `CanvasTexture`, `RealisticVfxSystem`, `WeaponVisualSystem`
- **Audio:** Web Audio API multi-layer (`sub + noise + drive + echo`) + **235 file audio (`13` WAV aksi + `222` MP3 edukasi Neural TTS di `public/sfx/edu/` dengan *audio stitching*)** + Web Speech API (`speechSynthesis`, khusus pengecualian dinamis seperti eja kata utuh & nama ulang tahun kustom) + *auto-ducking* non-crushing + mode **Rekam Aman (No-TTS)**
- **PWA:** `vite-plugin-pwa` (Workbox *autoUpdate*, ikon maskable, Apple Touch Icon, banner offline)
- **Penyimpanan Lokal:** `localStorage` & `IndexedDB` (belum ada database cloud / backend)
- **Komunikasi Antar Tab:** `BroadcastChannel` untuk `#operator` (belum ada WebSocket lintas perangkat)
- **Catatan Penting `package.json`:** `@google/genai`, `express`, dan `dotenv` terpasang di dependensi, **tetapi belum dipakai** di `src/` dan belum ada `server.ts`.

---

## 2. Mode Aplikasi, Navigasi & Kontrol

### A. Mode Utama & Panel
- **Mode KONSTRUKSI (Editor 3D):** Orbit bebas, pilih/geser/putar/skala objek, pasang jalur waypoint, pahat & cat tanah, kelola aset.
- **Mode SIMULASI (Play):** Kemudi kendaraan/pesawat/karakter/kapal, rem, klakson, lampu, sein, trailer, tembak senjata, kontrol sentuh layar.
- **5 Mode Kamera:** `orbit`, `follow`, `cinematic`, `top`, `cockpit` (bingkai kabin transparan dengan bodi kendaraan disembunyikan otomatis).
- **UI Clean (`H`):** Sembunyikan/tampilkan seluruh antarmuka untuk siaran/rekaman bersih.
- **Panel Fleksibel:** Panel `RUN` bisa dilipat & diatur transparansinya; tombol **Susun Ulang Panel** & **Atur Tampilan Panel** (`visibility`).
- **Dock Editor Bawah (12 Tab):** `BACKUP`, `PETA`, `KOLEKSI`, `KENDARAAN`, `PESAWAT`, `TRACTOR`, `KARAKTER`, `ANIMAL`, `DEKORASI`, `OBJEK`, `LANSKAP`, `SKETCH`.
- **Inspector Objek (`InspectorPanel.tsx`):** Ubah nama, warna, skala, kategori/interaksi (`static`, `surface`, `dynamic`, `destructible`, `decor`, `vehicle`, `trailer`, `aircraft`, `character`, `animal`), pilihan huruf `A–Z`, angka `1–20`, bentuk 3D, **jenis senjata per objek**, hapus, dan *hot-swap* model.
- **Remote Operator (`#operator`):** Halaman terpisah berbasis `BroadcastChannel` (`RemoteOperatorView.tsx`) dengan perintah: `toggle_live`, `load_preset`, `update_settings`, `reset_destructibles`, `repair_vehicles`, `ping_state`.

### B. Pintasan Keyboard
- **Global (`App.tsx`):** `H` (UI Clean), `L` (Mode Live), `O` (Panel Operator), `1`–`4` (Ganti preset Kids Live instan).
- **Simulasi (`SimulatorViewport.tsx`):** `W/A/S/D` & Panah (gerak/kemudi), `Space` (rem / naik pesawat), `Shift`/`Ctrl`/`C`/`Q` (turun pesawat), `V` (mode melayang/hover), `B` (klakson), `K` (lampu), `C` (sambung/lepas trailer), `F` (masuk/keluar kendaraan), `R` (perbaiki kendaraan penyok), `E` / `Z` / `U` / `M` (aksi & fitur simulasi/senjata). *(Hotkey senjata utama terpusat lewat konstanta `WEAPON_HOTKEY` di `src/sim/weapons.ts`.)*

---

## 3. Daftar Lengkap 13 Peta (`src/maps/`)

### Peta Standar (9)
1. `padang` — Padang Rumput
2. `pesisir` — Pesisir Pantai
3. `ladang` — Ladang Pertanian
4. `sirkuit` — Sirkuit Aspal
5. `darat` — Darat & Simpang Kota
6. `gunung` — Gunung & Lembah Kawah
7. `laut` — Laut & Kepulauan
8. `salju` — Salju & Danau Es
9. `udara` — Udara & Pulau Awan

### Preset YouTube Kids Live (4)
1. `parade_warna` — Truk Merah
2. `tanjakan_bola` — Truk Kuning
3. `kebun_traktor` — Traktor Hijau
4. `pantai_pesawat` — Pesawat Biru

---

## 4. Daftar Lengkap 53 Objek Plugin (`src/objects/`)

### Kendaraan & Laut (11)
- `dump_truck` (Truk Dump), `cargo_truck` (Truk Kargo), `city_bus` (Bus Kota), `suv_offroad` (Mobil Off-Road), `sport_car` (Mobil Sport), `cargo_trailer` (Trailer Kontainer), `ambulance` (Ambulans), `fire_truck` (Truk Pemadam), `police_car` (Mobil Polisi), `gank_motor` (Motor Gank), `kapal_laut` (Kapal Laut).

### Traktor (3)
- `farm_tractor` (Traktor Pertanian), `heavy_tractor` (Traktor Berat), `farm_trailer` (Trailer Bak).

### Pesawat (3)
- `prop_plane` (Pesawat Propeller), `light_jet` (Jet Ringan), `helicopter` (Helikopter).

### Karakter (4)
- `citizen` (Karakter Warga), `roblox_avatar` (Karakter Roblox), `robot_unit` (Robot Studio), `monster_titan` (Monster Raksasa).

### Hewan (4)
- `cow` (Sapi), `dog` (Anjing), `horse` (Kuda), `sheep` (Domba).

### Dekorasi, Playground, Edukasi & Lingkungan (28)
- **Edukasi:** `letter_block` (Balok Huruf A–Z), `number_block` (Balok Angka 1–20), `shape_block` (10 Bentuk 3D), `color_tunnel` (Terowongan Warna), `color_garage` (Garasi Warna), `counting_tower` (Menara Hitung 1→20), `birthday_cake` (Kue Ulang Tahun).
- **Playground & Car Wash:** `foam_car_wash` (Cuci Mobil Berbusa), `mud_puddle` (Jalan Becek), `domino_block` (Domino Balok), `swing_gate` (Pintu Ayun), `trampoline` (Trampolin Lompat), `wobble_bridge` (Jembatan Goyang).
- **Dinamis & Destructible:** `physics_ball` (Bola Fisika), `crate` (Peti Kayu), `traffic_cone` (Cone Lalu Lintas), `ring_gate` (Ring Udara).
- **Alam & Bangunan:** `oak_tree` (Pohon Rindang), `pine_tree` (Pohon Pinus), `rock_cluster` (Batu Alam), `house` (Rumah Minimalis), `barn` (Gudang / Barn), `barrier` (Barrier Beton), `bridge` (Jembatan), `ramp` (Tanjakan / Ramp), `road_strip` (Jalan Aspal), `street_lamp` (Lampu Jalan), `hot_air_balloon` (Balon Udara).

---

## 5. Sistem Lanskap, Fisika, Realisme & Interaksi Dunia

### A. Lanskap & Pahat Tanah (`physics.ts`, `EditorDock.tsx`)
- Ubah ukuran dunia (`resizeTerrain` mempertahankan kontur bukit) & pilih warna dasar tanah.
- Brush *Raise*, *Lower*, *Smooth*, dan *Paint* **5 tekstur permukaan** (`Rumput`, `Tanah`, `Pasir`, `Aspal`, `Kerikil`) + Hapus cat.

### B. Fisika Inti & Multi-Layer Replay (`physics.ts`)
- Kinematika kendaraan darat/laut, pesawat (`stepAircraftKinematics`), trailer hitch (`stepTrailerHitch`), normal lereng terrain, kolisi lingkaran (`computeCirclePush`).
- **Multi-Layer Recording:** Rekam pergerakan 1 kendaraan lalu putar ulang sebagai *ghost layer* sambil mengemudikan kendaraan lain (plus tombol Hapus layer).
- **Anti-Stuck & Auto-Respawn:** Deteksi objek keluar batas peta / `NaN` / tersangkut.
- **Car Dent & Pohon Tumbang (`pluggable.ts`):** Deformasi penyok bodi saat tabrakan keras, perbaikan (`R`), pohon tumbang saat ditabrak lalu tumbuh kembali otomatis.
- **Biome Visual Config (`traffic.ts`):** Konfigurasi visual otomatis mengikuti bioma peta.

### C. Sistem Realisme & Layanan Darurat (`realism.ts`, `realisticFx.ts`)
- **Peran Darurat & Sirene:** Deteksi `fire_truck`, `police_car`, `ambulance` + lampu sirene berkedip (`computeSirenState`).
- **Pemadaman Api Otomatis:** Cari target terbakar terdekat & semprot air (`findNearestBurningTarget`, `stepFireExtinguish`, VFX `waterStream`).
- **Auto Vehicle Lights:** Lampu depan & rem otomatis sesuai waktu siang/malam (`computeAutoVehicleLights`).
- **Efek Permukaan Ban (`TireSurfaceEffect`):** Jejak skid mark, debu/lumpur/percikan sesuai permukaan.
- **Slow-Motion Tabrakan Besar:** Toggle slow-mo otomatis (`triggerSlowMo`, `stepSlowMoState`).
- **Cuaca Badai Petir & Hujan Lebat:** `stepLightningState`, streak hujan, suara petir (`playThunder`).
- **VFX Partikel Lembut (`realisticFx.ts`):** Api, asap, semprotan air, percikan, bekas hangus (*scorch*), *skid mark*, *rain streak*, *shockwave*.

### D. Lalu Lintas Otonom & Kerusakan Kendaraan (`traffic.ts`)
- **AI Lalu Lintas (`stepAutonomousTrafficPose`):** Kendaraan lain bisa disetel jalan otomatis atau berhenti, lengkap dengan navigasi sektor, *separation* anti-tabrakan antar AI, dan *camera shake* saat tabrakan.
- **Tahap Kerusakan Bertingkat:** Normal → Berasap (`SMOKE_THRESHOLD`) → Terbakar (`BURN_THRESHOLD`) → Meledak (`EXPLODE_THRESHOLD`) → Respawn bangkai (`VEHICLE_WRECK_RESPAWN_SEC`).

### E. Car Wash & Kotoran Lumpur (`carwash.ts`)
- Akumulasi lumpur saat melewati `mud_puddle` (`stepVehicleDirt`, `applyDirtToColorHex`).
- Siklus cuci mobil otomatis di `foam_car_wash`: Busa Sabun (`SOAP_DURATION_SEC`) → Bilas (`RINSE_DURATION_SEC`) → Bersih berkilau + SFX gelembung busa.

### F. Playground Fisika (`playground.ts`)
- `wobble_bridge` (jembatan goyang realistis)
- `swing_gate` (pintu ayun pegas)
- `trampoline` (pantulan tinggi + SFX boing)
- `domino_block` (reaksi domino berantai dengan durasi & sudut jatuh terukur + SFX clack)
- `buildPlaygroundShowcase` (penataan showcase otomatis)

---

## 6. Sistem Senjata (20 Senjata Unik — `weapons.ts`, `weaponFx.ts`)

| Aset Default | `weaponId` |
|---|---|
| `dump_truck` | `boulder_cannon` |
| `cargo_truck` | `crate_mortar` |
| `city_bus` | `sonic_pulse` |
| `suv_offroad` | `harpoon_rail` |
| `sport_car` | `twin_plasma` |
| `fire_truck` | `water_cannon` |
| `police_car` | `emp_burst` |
| `ambulance` | `heal_wave` |
| `farm_tractor` | `hay_launcher` |
| `heavy_tractor` | `seismic_slam` |
| `prop_plane` | `dual_mg` |
| `light_jet` | `heat_missile` |
| `helicopter` | `air_rocket` |
| `robot_unit` | `laser_beam` |
| `kapal_laut` | `naval_cannon` |
| `roblox_avatar` | `bazoka_blok` |
| `monster_titan` | `lava_breath` |
| `gank_motor` | `biker_smg` |
| Fallback umum | `energy_bolt` |
| Senjata Sniper khusus | `sniper_rail` |

- Dilengkapi *aim assist* dalam kerucut (`findWeaponTargetInCone`), *cooldown*, proyektil aktif & gelombang kejut (`WeaponVisualSystem`), serta pemilihan/ganti senjata per objek di HUD maupun Inspector.

---

## 7. Mode Tempur / Battle v1–v4 & Game HUD (`battle.ts`, `battleV4.ts`, `battleHud.ts`, `BattlePanel.tsx`, `BattleGameHud.tsx`)

### A. Mode & Arena Tempur
- **6 Mode Duel:** `ffa` (Free-for-All), `team` (Team War Hero + sekutu tanpa *friendly fire* vs Monster & Gank), `boss` (1 vs Boss Monster raksasa), `chase` (Boss Chase kejar-kejaran lintas map), `derby` (**Demolition Derby** — ring listrik mengecil + damage luar ring + tabrakan *knockback*), `koth` (**Capture Zone / King of the Hill** — rebut zona cahaya untuk poin, heal, & rotasi titik).
- **Zona Arena Acak (10 titik):** `random`, `center`, `corner_nw`, `corner_ne`, `corner_sw`, `corner_se`, `edge_n`, `edge_s`, `edge_w`, `edge_e`.
- **Spawn Pasukan Cepat:** Tambah 1 Rival Roblox, 1 Monster Raksasa, 1 Motor Gank, atau sebarkan pasukan ke seluruh luas map.
- **Gelombang Musuh (*Wave Escalation*):** Wave 1 (Rival Roblox) → Wave 2 (+ Gank Motor & Monster) → Wave 3 (Boss Monster Raksasa) → loop makin kuat.
- **Barikade Cover Hancur (*Destructible Cover*) & Tong Merah Peledak:** Cover memiliki HP (`intact → cracked → critical → destroyed`), berubah warna saat retak, lalu hancur meledak dengan partikel & skor bonus; tong merah meledak berantai (`findChainExplosionTargets`).

### B. Mekanik Battle v4 (`src/sim/battleV4.ts`)
- **Boss Telegraph Attack Patterns:** Indikator bahaya di tanah (`ground_slam` lingkaran melebar & `sweep_lane` jalur serangan lurus) dengan peringatan HUD **`BOSS ATTACK!`** sebelum meledak.
- **Combo Multiplier & Weapon Evolution:** KO beruntun membangun combo (`1× → 5×`), skor poin, serta evolusi senjata otomatis 4 tier (`LV.1 ROOKIE → LV.2 STRIKER → LV.3 VANGUARD → LV.4 APEX`) yang meningkatkan *damage*, mempercepat *cooldown*, menambah *burst* proyektil (1 → 2 → 3), dan membesarkan aura hero.
- **Toggle Kontrol Battle v4:** `Telegraph`, `Cover HP`, dan `Evolve` di panel Mode Tempur; terintegrasi juga dengan `1-Klik Rekam Short` & `Batch 5× Short`.

### C. Aksi Sinematik Shorts & Otomasi Battle
- **Auto-Director Kamera Shorts:** Bergantian acak antara `focus` (5–12 dtk) dan `discover` (2–4 dtk), sudut `wide` / `follow` / `sniper` / `closeup` (saat KO) sambil mengunci hero di tengah crop `9:16`.
- **Slow-Mo Kill-Cam Mini** saat KO dramatis.
- **Hook Ledakan Detik ke-0** saat mulai tempur / `1-Klik Short`.
- **Air Drop Parasut:** Peti suplai turun dari langit (sembuhkan HP, shockwave, upgrade senjata acak).
- **Hujan Meteor / Airstrike Acak:** Indikator peringatan + ledakan berantai.
- **Ragdoll Launch saat KO:** Pantulan fisika terpental berputar + jejak asap/api.
- **5 Skin & Aura Hero:** `neon`, `gold`, `fire`, `shadow`, `cyber`.
- **Username Hero Kustom & Durasi Rekam YT Shorts (default 59 dtk + countdown).**
- **1-Klik Rekam Short & Batch Generator 5 Shorts Sekaligus** (otomatis variasi zona, cuaca, skin, mode, dan senjata).

### D. Battle Game HUD (`BattleGameHud.tsx`, `battleHud.ts`, `BattlePanel.tsx`)
- **Tactical Radar / Mini-map** dengan blip & arah kompas (`CompassHeading`).
- **Kill Feed** real-time (dengan auto-prune).
- **Active Weapon HUD** dengan ikon SVG & persentase cooldown.
- **Streak Badge** & Callsign.
- **Sniper Scope Overlay** & **Hit-Marker SVG** saat tembakan mengenai target.
- **Battle Top HUD** & kontrol ringkas (`BattleMiniControls`).

---

## 8. Edukasi Global, Mode Eja Kata & RUN Lintasan (`spelling.ts`, `edu.ts`, `SpellingPanel.tsx`, `RunPanel.tsx`)

- **RUN Waypoint Otomatis:** Klik objek/tanah untuk waypoint bernomor, *auto-snap*, `Undo`, `Hapus`, `Jeda`, `Awal`, slider kecepatan, dan `Loop` otomatis (termasuk 2 titik mulus).
- **Mode Eja Kata & Multi-Nama (`ARKA,CAVA,...`):**
  - **6 Arketipe Rute Acak Non-Aspal:** `slalom`, `grand_arc`, `spiral`, `cross_quadrant`, `figure_eight`, `wild_rally` + tombol Acak Jalur.
  - Kurva `Centripetal Catmull-Rom` C1-smooth, jalur energi menyala, koridor bersih otomatis.
  - Kalibrasi jarak tepat waktu (`3–8 dtk/huruf`), zoom sinematik per kata selesai + pelangi 7 warna + gelembung sabun + hujan konfeti + baca kata utuh.
  - **4 Sudut Kamera Ejaan:** otomatis bergantian.
  - **Word Builder HUD** di atas layar.
- **Auto Route 1-Klik:** `Auto A→Z` (26 huruf berurutan) & `Shape Tour` (10 bentuk 3D).
- **Balok Angka `1–20`**, **Suara & Nama Hewan** (`Cow`, `Dog`, `Horse`, `Sheep`), **Kombinasi Warna + Jenis Kendaraan** pada Focus Card & suara.
- **Mini-Game Kuis *"Find It!"* (`QuizHUD`):** Beacon cahaya 3D, tantangan suara, skor & fanfare.
- **Word Playlists (5 bawaan + kustom `localStorage`):** `Nama Anak`, `Hewan`, `Buah`, `Warna`, `Benda`.
- **Kids-Safe Word Filter (`EN`/`ID`)** untuk validasi kata ramah anak.

---

## 9. Pro Studio (`ProStudioModal.tsx`, `studioPro.ts`, `themePackZip.ts`)

Berisi 6 tab terintegrasi: **`Edukasi`**, **`Cerita & Pesta`**, **`Shorts & Script`**, **`Live Chat`**, **`Branding`**, **`Pack & Plugin`**.

- **Multi-Bahasa Global (6 bahasa):** `en` (English), `id` (Indonesia), `es` (Español), `de` (Deutsch), `fr` (Français), `pt` (Português).
- **Phonics Mode (`A–Z`):** `"A is for Apple — /æ/!"` + ikon benda.
- **Expressive Cartoon Eyes + Squash & Stretch** pada kendaraan.
- **Color Sorting Garage (`"Red goes to Red!"`):** Cocokkan warna bola/peti ke garasi warna.
- **Counting Physics Drop (`1 → 20` Menara Hitung):** Hitung keras sambil jatuh/memantul.
- **Mini-Story 3 Babak Otomatis (*Rescue Mode*):** `act1_stuck` → `act2_dispatch` → `act3_celebrate` + subtitle.
- **Theme & Weather Trigger Instan (5 efek):** `none`, `neon_party`, `snow`, `rainbow_rain`, `storm`.
- **Mode Video Ulang Tahun (*Personalized Gift Generator*):** Kue 3D, kembang api, banner `"Happy Birthday [NAMA]!"`.
- **Batch Shorts Factory:** Antrean otomatis perekaman banyak klip `9:16` dari daftar kata.
- **Director Script Replay (`.json`):** Rekam keyframe & kamera ke JSON ringan, validasi, impor, dan putar ulang.
- **Auto Branding Intro/Outro:** Upload logo channel, tema warna, animasi lonceng / CTA Subscribe (disimpan di `localStorage`).
- **Live Chat Queue (Manual / Quick-Paste):** Parse perintah seperti `!nama ARKA` & tampilkan badge request penonton *(belum otomatis membaca API chat YouTube live)*.
- **Theme Pack `.zip` Pluggable (4 tema bawaan):** `dinosaur` (Dinosaur Park), `space` (Space Galaxy), `emergency` (Emergency Rescue), `construction` (Construction Zone) — mendukung ekspor & impor `.zip` (`themePackZip.ts`).
- **Drop-In Runtime Plugins (`public/plugins/`):** Auto-loader `.glb`/`.zip` dan `.json` dari `/plugins/index.json` (`runtimePlugins.ts`). *(Saat ini folder `public/plugins/` masih kosong.)*

---

## 10. Audio, Perekam Video, Overlays & YouTube Studio

### A. Mesin Audio (`src/engine/audio.ts`)
- **SFX Prosedural Lengkap:** mesin dinamis (sedan, truck, tractor, aircraft, heli), klakson, impact, gate ding, pop, boing, trampolin, domino clack, swing gate whoosh, busa cuci mobil, crash, teriakan kartun, firework burst, explosion, fire crackle, siren pulse, water spray, thunder, weapon fire, UI click, turn signal tick.
- **TTS Edukasi Global:** `playLetterVoice`, `playWordVoice`, `playShapeVoice`, `playNumberVoice`, `playAnimalVoice`, `playPhraseVoice`, `playGlobalSpeech`, `playPhonicsVoice`, `playTunnelWashChime`, `playQuizSuccessFanfare`, `playGarageSuccessChime`, `playCountPopChime`, `playBirthdaySongChime`.
- **3 Preset Audio:** `fokus_ejaan` (Fokus Ejaan), `musik_ceria` (Musik Ceria), `balap_realistis` (Balap Realistis) — semuanya dengan *auto-ducking*.
- **Folder Musik Latar Otomatis (`public/music/`, `scripts/sync-music.mjs`, `musicLibrary.ts`) + Upload Lokal:** Taruh `.mp3`/`.ogg`/`.wav`/`.m4a`/`.aac`/`.flac`/`.webm` ke `public/music/` agar otomatis terdeteksi di daftar lagu (termasuk tombol **Scan Ulang** live tanpa restart server saat dev & auto-index saat build). Mendukung Play/Pause, Next/Prev, Shuffle, **Loop Otomatis (1 Lagu / Semua)**, Crossfade (`0–4 dtk`), serta badge `FOLDER` vs `UPLOAD`.
- **Mixer Persen Independen Musik vs Game (`musicBus` & `masterGain`):** Slider **Volume Musik (%)** dan **Volume Game Total (%)** terpisah penuh (ditambah sub-slider `Mesin`, `Efek & Klakson`, `Suasana Angin`). Keduanya bermuara ke `limiter → recordDest` sehingga **musik & suara game selalu ikut masuk rekaman video (`MP4`/`WebM`) sesuai rasio persennya** baik untuk **Mode Shorts (`9:16`)** maupun **YouTube Normal (`16:9`)** (dilengkapi toggle **Auto-putar saat rekam**). *(Berbeda dengan `speechSynthesis` TTS yang melewati OS dan tetap tidak masuk `MediaRecorder`.)*
- **Suara Folder Auto-Detect & Random (`public/sfx/`, `scripts/sync-sfx.mjs`, `src/sim/sfxLibrary.ts`, `LISTVOICE.md`):** Struktur **1 jenis = 1 folder** (aksi, tembakan, kendaraan/truk, dunia, edukasi `huruf_id/A..Z`, `huruf_en/A..Z`, `phonics_en/A..Z`, `angka_id/1..20`, `angka_en/1..20`, `bentuk`, `warna`, `hewan`, `pujian`, `ultah`) telah aktif dengan deteksi otomatis rekursif (`/sfx/manifest.json` v2 + tombol **Scan Ulang SFX** live di dev & desktop server), pemutaran **random anti-ulang**, migrasi 13 WAV Gemini AI ke `aksi/*`, dan **auto-bypass TTS browser** (`speechSynthesis`) saat folder terkait sudah berisi file audio — 100% masuk rekaman Short/YT. *(Pemetaan event lengkap tersedia di `AUDIO_MAP.md`.)*

### B. Perekam Video & Compositor Overlay (`audio.ts`, `recordOverlays.ts`, `pluggable.ts`)
- **Resolusi:** `1080p`, `2k`, `4k`.
- **Rasio:** `16:9` dan `9:16` dengan `computeCoverCrop` (tidak gepeng) + bingkai panduan crop `9:16`.
- **Format MIME:** **Mendukung `mp4` (H.264/avc1) & `webm` (VP9/VP8)** sesuai dukungan MediaRecorder browser.
- **Overlay Canvas Rekaman (`drawStudioOverlaysOnCanvas`):** HUD Edukasi, branding, subtitle, maupun Battle HUD ikut terbakar rapi ke dalam video rekaman.
- **Galeri Klip (`VideoClipsModal`)** untuk memutar/mengunduh klip hasil rekaman.

### C. Auto-Thumbnail & Metadata YouTube (`ThumbnailStudioModal.tsx`, `youtubeStudio.ts`)
- **4 Tema Thumbnail:** `rainbow`, `gold`, `neon`, `berry`.
- Render thumbnail kanvas + ekspor gambar.
- **Generator Metadata YouTube Otomatis** (judul, deskripsi, tag) + ekspor file teks (`formatMetadataTextFile`).

### D. Live Studio (`LiveStudioModal.tsx`)
- **Auto-Camera Director**, siklus **Siang → Sore → Senja → Malam**, **Auto-Reset Destructibles**, **Anti-Stuck**, **Kartu Edukasi** (`Bilingual` / `ID` / `EN`), hapus logo, dan pintasan 4 preset dunia Kids Live.

---

## 11. Import 3D, Koleksi Aset, Backup & PWA

- **Import Wizard (`ImportWizardModal.tsx`):** `.GLB`, `.glTF`, `.OBJ`, `.FBX`, `.ZIP` (dengan validasi `manifest.json` untuk `"object"` & `"map"`).
- **Deteksi Socket Otomatis:** roda, baling-baling, lampu depan, lampu rem, bohlam jalan.
- **Library Aset (`assetLibrary.ts`):** Penyimpanan biner **IndexedDB**, cari, filter kategori, edit metadata, ekspor `.ZIP`, hapus.
- **Backup & Slot Peta (`storage.ts`):** Autosave `localStorage`, simpan/muat/ganti nama/duplikat/hapus slot peta, export/import backup JSON, estimasi penggunaan storage, reset peta/pabrik.
- **PWA (`PWAControls.tsx`):** Deteksi install prompt, tombol **Install Aplikasi**, panduan iOS Safari, dan indikator offline.
- **Desktop Launcher Kit (Linux & Windows):** `start-linux.sh`, `launchers/install-linux-desktop.sh` (`FLOW-ANIMATION.desktop`), `start-windows.bat`, `launchers/create-windows-shortcut.bat`, `scripts/desktop-server.mjs` (server lokal ringan + live scan `public/music/` & `public/plugins/` + Range audio streaming + mode jendela `--app=`), dan panduan `DESKTOP_GUIDE.md`.
- **Mode Eco GPU (`ecoMode`):** Turunkan *pixel ratio*, matikan bayangan, batasi partikel untuk stabilitas siaran panjang.

---

## 12. Daftar 24 File Unit Test
- `src/engine/audio.test.ts`
- `src/engine/recordOverlays.test.ts`
- `src/sim/battle.test.ts`
- `src/sim/battleHud.test.ts`
- `src/sim/battleV4.test.ts`
- `src/sim/battleVoices.test.ts`
- `src/sim/carwash.test.ts`
- `src/sim/challengeModes.test.ts`
- `src/sim/edu.test.ts`
- `src/sim/highlightReel.test.ts`
- `src/sim/meleeDuel.test.ts`
- `src/sim/musicLibrary.test.ts`
- `src/sim/physics.test.ts`
- `src/sim/playground.test.ts`
- `src/sim/pluggable.test.ts`
- `src/sim/plugins.test.ts`
- `src/sim/realism.test.ts`
- `src/sim/sfxLibrary.test.ts`
- `src/sim/spelling.test.ts`
- `src/sim/storage.test.ts`
- `src/sim/studioPro.test.ts`
- `src/sim/traffic.test.ts`
- `src/sim/weapons.test.ts`
- `src/sim/youtubeStudio.test.ts`

---

## 13. Yang BELUM Ada (Area Pengembangan Asli & Bebas Duplikat)

Ini fitur/kapabilitas yang **terverifikasi belum ada** di kode saat ini:
1. **Integrasi AI Server-Side (`@google/genai` + `server.ts`):** Dependensi sudah terpasang, tetapi belum ada route API Express maupun fitur AI (mis. generator skenario Rescue/cerita, generator daftar kata bertema, optimasi judul/hook YouTube AI, atau generator `DirectorScript`).
2. **Pengisian Klip Audio untuk Folder Kosong (`LISTVOICE.md`):** Infrastruktur folder, scanner otomatis rekursif, random anti-ulang, dan bypass TTS sudah aktif (13 WAV Gemini AI terpasang di 5 folder `aksi/*`). Sisa folder (tembakan, kendaraan/truk, dunia, edukasi `A–Z`, `1–20`, bentuk, warna, hewan, pujian) tinggal diisi file `.wav`/`.mp3`/`.ogg` agar seluruh TTS tergantikan audio rekaman.
3. **Relay YouTube Live Chat Real-Time:** Saat ini `Live Chat Queue` baru berbasis *quick-paste* manual moderator (`parseLiveChatCommands`) dan `#operator` memakai `BroadcastChannel` (hanya 1 browser). Belum ada backend polling/WebSocket untuk baca chat YouTube otomatis maupun kontrol operator dari HP/perangkat lain.
4. **Cloud Sync / Database / Akun (Firebase/SQL):** Semua slot peta, playlist, branding, aset IndexedDB, dan rekor masih tersimpan lokal di browser. Belum ada sinkronisasi lintas perangkat atau leaderboard publik.
5. **Visual Timeline Editor untuk `DirectorScript`:** `DirectorScript (.json)` sudah bisa direkam & diputar ulang, tetapi belum ada UI editor timeline visual (drag-and-drop urutan kamera, cuaca, event, teks, durasi).
6. **Isi Paket Runtime `public/plugins/`:** Infrastruktur auto-indexer sudah jalan (`public/plugins/index.json`), tetapi belum ada contoh/paket `.glb`/`.zip`/`.json` bawaan di dalamnya.
7. **Deployment Cloudflare Pages (Item #21 `ROADMAP.md`):** Belum ada file konfigurasi deploy statis (mis. `_redirects`, `_headers`, workflow CI/CD).
8. **Refactor Modular Berkelanjutan:** `SimulatorViewport.tsx` dan `App.tsx` sudah sangat besar — refactoring bertahap ke sub-modul bisa sangat mempercepat pengembangan dan mencegah regresi.
9. **Ekspor `.MP4` Universal Lintas Browser:** Format `mp4` sudah didukung jika browser mendukung `MediaRecorder` H.264, **tetapi** di browser yang tidak mendukung (mis. sebagian Firefox/Linux) hasil tetap jatuh ke `.webm`; belum ada konverter/transcoder fallback (mis. FFmpeg.wasm atau server-side).
10. **Persistensi Upload Musik Lokal ke IndexedDB:** File yang ditaruh di folder `public/music/` sudah otomatis terdeteksi & permanen, **tetapi** file yang di-upload manual via tombol *Tambah Lagu* masih tersimpan di memori tab (`URL.createObjectURL`) dan hilang saat refresh.

---

## 14. Fitur Roadmap yang Sudah Dieksekusi (Dipindahkan dari `ROADMAP.md`)

### A. 8 Peta Baru (Total Sekarang 17 Standar + 4 Kids Live = 21 Peta)
- **Pelabuhan Kontainer** (`pelabuhan_kontainer`) — Tumpukan kontainer warna-warni membentuk labirin perang Roblox, crane tinggi, dermaga laut, plus jalur truk trailer angkut barang.
- **Gunung Berapi / Kawah Lava** (`gunung_berapi`) — Jembatan batu di atas sungai lava, bebatuan tajam untuk cover tembak, dan arena Boss Raksasa dengan kontras merah-oranye kuat.
- **Kota Cyberpunk / Neon Malam** (`kota_cyberpunk`) — Jalanan aspal basah, gedung tinggi bercahaya neon, jembatan layang, serta gang sempit untuk kejar-kejaran gank motor dan duel malam.
- **Gurun Ngarai / Tambang Batu** (`gurun_ngarai`) — Tebing merah tinggi ala Grand Canyon, terowongan tambang, dan jembatan kayu sempit untuk konvoi truk dump, excavator, dan tabrakan beruntun.
- **Kota Terbengkalai / Apocalypse** (`kota_terbengkalai`) — Mobil rongsokan berjejer, barricade beton, dan jalan tol retak untuk mode Wave/Survival melawan monster dan rival.
- **Kota Mini / Kompleks Sekolah** (`kota_mini`) — Jalanan rapi lengkap dengan zebra cross, rambu lalu lintas, sekolah, rumah sakit, pemadam, dan car wash.
- **Taman Dino / Hutan Prasejarah** (`taman_dino`) — Pohon raksasa, air terjun, fosil/batu besar, serta hewan/dino besar untuk kuis *"Find It!"* dan kejar-kejaran off-road.
- **Arena Bola Raksasa / Perosotan Pelangi** (`mega_ramp`) — Jalur lompat ekstrem panjang, gawang/rintangan warna, dan bola raksasa untuk konten Shorts *satisfying*.

### B. Karakter, Kendaraan Tempur & Mode Perang
- **5 Karakter Utama + Senjata & Kekuatan Unik:** Semua 5 karakter di tab `KARAKTER` bisa langsung menjadi `★ Utama` / `◆ Ke-2` di `Mode Tempur`: **Ninja Katana** (`ninja_unit`, koreografi lompat-bacok combo 3 jurus + tebasan X-cross cyan + postur tegak), **RoboCop Cyber** (`robot_unit`, armor polisi cyber + **Meriam Laser Plasma**), **Superhero Petir** (`citizen`, jubah merah + **Palu Petir Super** emas), **Karakter Roblox** (`roblox_avatar`, **Bazoka Blok**), dan **Monster Raksasa** (`monster_titan`, **Palu Magma Titan & Semburan Lava**).
- **Mode *Vehicle Battle* (Perang Mobil, Truk & Tank):** `Mode Tempur` terbuka untuk semua kendaraan/truk/karakter dengan **Demolition Derby** (ring listrik mengecil + bonus *ramming damage* kendaraan berat) dan tombol 1 klik **`Convoy Escape`** (konvoi kawalan polisi/tank dikejar Boss Monster & Gank Motor).
- **Boss Dengan *Skill* Khusus:** Serangan *telegraph* **ground slam & sweep lane**, ayunan **Palu Magma Titan**, lemparan bola lava terarah, plus skill **panggil 2 pasukan mini** otomatis saat HP turun ≤ 50%.
- **Mode *Ninja vs Roblox* / *Melee Duel*:** Tombol 1 klik **`Melee Duel (Ninja vs Roblox)`** memunculkan arena duel 1v1 lengkap dengan *parry clash* (percikan emas, gelombang kejut, *thin slow-mo*, dan *dash knockback*).
- **Kendaraan Tempur Baru:** **Tank Mini** (`tank_mini`, meriam lapis baja `tank_cannon`) dan **Truk Monster** (`monster_truck`, roda raksasa + gelombang kejut `monster_crush`) aktif di tab `KENDARAAN` & `Mode Tempur` (total **56 plugin objek**).

### C. Format Shorts Viral (1 Klik di `RUN Lintasan`)
- **`100 Rintangan`:** Menyusun jalur lurus 100 rintangan (cone funnel, gerbang pelangi, domino 2 baris, dinding peti + tong meledak, bola raksasa, dan palang finis) tepat di depan mobil utama.
- **`Police Chase`:** Memunculkan 4 mobil polisi bersirine di belakang mobil/karakter utama dan mengaktifkan mode kejar-kejaran (`chase`) otomatis lengkap dengan Auto-Director kamera.
- **`Elimination`:** Memunculkan 6 mobil/kendaraan di grid start + gerbang balap dengan HUD countdown; tiap 10 detik posisi paling belakang otomatis tereliminasi sampai tersisa 1 juara.

### D. Otomasi Kreator
- **Auto-Cut & Highlight Reel (`HighlightReelModal.tsx`, `highlightReel.ts`):** Merekam event aksi live (KO, ledakan, boss summon, parry, tabrakan keras), otomatis memilih 3 momen paling seru tanpa tumpang tindih, dan mengekspor chapter YouTube siap upload.
- **Auto-Title, Deskripsi & Hashtag Pack:** Setiap selesai rekam & auto-download Shorts/YT, otomatis ikut mengunduh file `*-youtube-pack.txt` berisi judul viral, deskripsi, tag, dan hashtag sesuai mode (`Battle`, `Police Chase`, `Kids`, `Birthday`, atau `Playground`).
- **Mode *VS Thumbnail* 1 Klik (`ThumbnailStudioModal.tsx`):** Tombol **`VS Split`** (layout diagonal biru vs merah + sambaran petir emas + emblem **`VS`** + tangkap frame kiri/kanan terpisah + nama kubu & judul otomatis).

### E. Dipindahkan dari `ROADMAP.md` Lama (Belum Dieksekusi)
- [ ] **Deploy Static ke Cloudflare Pages**: Publikasi langsung dari repo GitHub (`npm run build` → `dist/`) dengan HTTPS gratis, domain kustom, dan auto-deploy lintas OS tanpa server backend.

### F. Migrasi Audio Hybrid Pengganti TTS (Dipindahkan dari `ROADMAP.md`)
Tujuan: mengganti suara edukasi statis yang sebelumnya memakai TTS browser (`window.speechSynthesis`) menjadi **file audio asli** di `public/sfx/edu/` agar **100% ikut terekam** ke video Shorts (`9:16`) dan YouTube (`16:9`) lewat Web Audio `MediaRecorder`, **tanpa** menghilangkan fleksibilitas TTS untuk teks dinamis. *(Daftar lengkap titik TTS ada di `TTS_VOICE_LIST.md`.)*

- **Arsitektur Hybrid Audio (Modular + Stitching + Pengecualian TTS):**
  - Semua suara statis diputar dari `public/sfx/edu/` (`AudioBufferSourceNode` → `limiter` → `recordDest`).
  - Kombinasi kalimat dirangkai berurutan (*audio stitching*, jeda ±80–120 ms) agar hemat file dan mudah diperluas.
  - TTS khusus input bebas pengguna yang tidak mungkin di-cache statis (kata utuh selesai dieja & nama ulang tahun kustom).
- **Fase 1 — Fondasi Katalog & Audio Stitching:**
  - [x] Katalog sumber data tunggal `src/sim/eduVoiceCatalog.ts` (`clip` | `hybrid` | `tts-only`).
  - [x] Perluasan folder standar di `src/sim/sfxLibrary.ts` (`ALL_SFX_FOLDERS`) & `scripts/sync-sfx.mjs`: `edu/kendaraan_{en,id}/<assetId>`, `edu/frasa_{en,id}/<key>`, `edu/ultah_generik_{en,id}`, serta pemanfaatan penuh `huruf_*`, `phonics_en`, `angka_*`, `bentuk_*`, `warna_*`, `hewan`, `pujian_*`, `cta_short_*`, `ultah_*`.
  - [x] Helper terpusat di `src/engine/audio.ts`: `playEduCue()` dan `playEduSequence({ gapMs })`.
- **Fase 2 — Sambungan Titik Suara & Rangkaian Klip:**
  - [x] Angka `1–20` (`number_block` & Counting Physics Drop) → `playNumberVoice()`.
  - [x] Bentuk (`Shape`) → `playShapeVoice()` dengan bahasa aktif (`en`/`id`).
  - [x] Color Tunnel & Live Focus Card (*stitching* `[warna]` + `[kendaraan]`).
  - [x] Color Sorting Garage (*stitching* `[warna]` + frasa garasi).
  - [x] Kuis *"Find It!"* (*stitching* frasa pembuka + target, jawaban benar → `edu/pujian_{en,id}`).
  - [x] Mini-Story 3 Babak (*Rescue Mode*) → `edu/frasa_{en,id}/rescue_1..3`.
  - [x] CTA akhir pesta ulang tahun → `edu/cta_short_{en,id}`.
- **Fase 3 — Aturan Pengecualian TTS & Rekam Aman:**
  - [x] Kata utuh selesai dieja (input bebas) tetap pakai TTS; huruf per huruf prioritas file audio.
  - [x] Ucapan ulang tahun kustom mode *Hybrid* (`edu/ultah_generik_*` + fallback TTS untuk nama).
  - [x] Toggle **Rekam Aman (No-TTS)** (`Modals.tsx`, `audio.ts`).
- **Fase 4 — Generator Audio Otomatis:**
  - [x] `scripts/generate-sfx-ai.mjs` membaca langsung dari `eduVoiceCatalog` (`--mode`, `--group`, `--lang`, `--dry-run`, idempotent & auto-sync).
  - [x] Seluruh **222 file MP3 edukasi Neural TTS** selesai dibuat via `scripts/generate-sfx-free.mjs` (`en-US-AnaNeural` & `id-ID-GadisNeural`, di-trim & dinormalisasi dengan `ffmpeg`) → total **235 file / 223 folder** di `public/sfx/` tersinkron di `public/sfx/manifest.json`.
  - [ ] *(Opsional)* Bahasa tambahan: `es`, `de`, `fr`, `pt`.
- **Fase 5 — Verifikasi & Kontrol Kualitas:**
  - [x] Unit test `node:test` (`src/sim/eduVoiceCatalog.test.ts`).
  - [x] Pembaruan `TTS_VOICE_LIST.md` & `filtur.md`.
  - [ ] Uji rekam video Shorts (`9:16`) dan YouTube (`16:9`) secara manual di studio untuk keseimbangan volume & jeda *stitching*.

### G. 4 Tank Tempur Utama Realistis (MBT)
- [x] Kit geometri & material bersama `src/engine/realisticTankParts.ts` (tekstur armor bump/roughness, rantai track *closed-loop*, road wheel ganda, sprocket bergigi, smoke launcher, rak bustle, meriam ber-*bore evacuator* & thermal bands, RWS CROWS, optik komandan, lampu pelindung).
- [x] 4 plugin kendaraan baru (total sekarang **67 plugin objek**, **33 aktor utama & senjata unik**, `Tank Mini` tetap utuh):
  - **M1A2 Abrams** (`tank_abrams`) — senjata `abrams_apfsds` (`Meriam 120mm APFSDS`).
  - **Leopard 2A7+** (`tank_leopard`) — senjata `leopard_l55` (`Meriam L/55 Precision`).
  - **T-90M Proryv** (`tank_t90`) — senjata `t90_atgm` (`Meriam 125mm & ATGM`).
  - **Merkava Mk.4M** (`tank_merkava`) — senjata `merkava_he` (`Meriam 120mm HEAT-MP`).


---

## 9. Arsip Roadmap Sebelumnya — Sistem Reklame Komersil (Single Source of Truth)

> Dipindahkan dari `ROADMAP.md` lama agar histori arsitektur reklame tetap tersimpan rapi di dokumentasi fitur.

### Visi & Prinsip Utama

1. **Inventory ≠ Campaign ≠ Policy** — pisahkan total antara titik pasang fisik di peta, materi iklan advertiser, dan tabel aturan penempatan.
2. **Satu Otak Tunggal (Single Resolver)** — tidak boleh ada logika penempatan reklame yang tercecer di masing-masing mode; semua mode memanggil resolver murni yang sama.
3. **Standar *Side-Anchor* Ala Mode Warna** — setiap billboard berdiri rapi di samping objek/jalur, menghadap sedikit ke arah datang kamera/kendaraan, sehingga objek belajar dan iklan sama-sama jelas terbaca.
4. **Aman untuk Advertiser & Nyaman untuk Penonton** — bebas spam, rasio media terkunci, tidak menutupi objek, dan tidak masuk zona branding khusus (`floworkos.com` & `FLOW KIDS TV`).

### Arsitektur 3 Lapisan (Standar Industri *In-Game Ads*)

- **1. Lapisan *Ad Inventory* (`AdAnchor` di Setiap Map):** `anchorId`, `kind` (`wash_station`, `edu_target`, `checkpoint`, `roadside`, `perimeter`), `position` & `headingRotY`, `objectHalfW` & `localZOffset`, `allowedFormats` (`landscape_2_1`, `landscape_16_9`, `portrait_2_3`), `priority`, `brandingExclusionZones`. Otomatis membaca tag objek map baru (`color_tunnel`, `foam_car_wash`, `letter_block`, `shape_block`, `number_block`, hewan, atau titik rute).
- **2. Lapisan *Ad Campaign* (Data Advertiser):** `campaignId`, `advertiserName`, `media`, `aspectContract`, `shareOfVoice` / `copies`, `schedule` (`startAt`/`endAt`, status `draft`/`active`/`paused`/`expired`), `targetModes`, `fallbackHouseAd` (`ADVERTISE HERE — contact ads@floworkos.com`).
- **3. Lapisan *Ad Policy* (1 Tabel Aturan Global):**

| Mode | Pola Slot | Ritme / Kelipatan | Jarak Minimum & Batas | Sisi & Orientasi |
|---|---|---|---|---|
| **Warna (`colors`)** | `wash_station` | 1 billboard tiap terowongan | Ikuti tiap booth | Side-anchor, serong ke arah datang (`±0.28 rad`) |
| **Eja Kata (`spell`)** | `edu_target` | 1 billboard tiap huruf | Sesuai jarak antar huruf | Selang-seling kanan → kiri looping |
| **A→Z (`az`)** | `edu_target` | Tiap objek ke-5 (`(i + 1) % 5 === 0`) | Sesuai urutan A→Z | Side-anchor, serong ke arah datang |
| **Shape (`shapes`)** | `edu_target` | Tiap objek ke-5 (`(i + 1) % 5 === 0`) | Sesuai urutan bentuk | Side-anchor, serong ke arah datang |
| **Find It! (`quiz`)** | `edu_target` | 1 ya, 2–3 tidak (loop) | Target ≥ `36m`, billboard ≥ `78m` (floor `62m`), maks `12` | Side-anchor, serong ke arah datang |
| **Manual / Free** | `wash_station` → `roadside` → `perimeter` | Sesuai prioritas slot | Rumus anti-spam psikologis (`90m+`) | Side-anchor menghadap jalur/tengah |

- **Aturan *Opposite-Side Flip* Global:** jika sisi utama masuk zona branding atau keluar batas aman peta, resolver otomatis memindahkannya ke sisi seberang; slot hanya dilewati jika kedua sisi terblokir.

### Standar *Viewability* & Proteksi Komersil

- **Viewable Impression (IAB/MRC):** ≥ 50% bidang billboard terlihat selama ≥ 1 detik tanpa terhalang objek lain.
- **Anti-*Banner Blindness* & 1 Plang = 1 Iklan Tetap.**
- **Kontrak Ukuran Media Baku:** `Billboard 2.2:1`, `Videotron LED 2:1 / 16:9`, `Totem 2:3 / 9:16`.
- **Protected Mode:** opsi agar plang tidak roboh saat ditabrak di mode edukasi / sponsor.
- **Audio Fokus Edukasi:** bebas suara perang, tembakan, ledakan, sirene, dan teriakan.

### Status Eksekusi Sistem Reklame

- [x] **Tahap 1 — Fondasi SSOT Placement:** `src/sim/adPlatform.ts`, `AD_MODE_POLICY_TABLE`, `resolveSideAnchorPlacement`, unit test `adPlatform.test.ts` & `adBillboards.test.ts`.
- [x] **Tahap 2 — Auto-Inventory & Validator:** `extractMapAdAnchors` & `validateAdPlacements`.
- [ ] **Tahap 2 (Sisa) — Preview Slot Kosong:** wireframe/penanda slot di editor manual.
- [x] **Tahap 3 — Manajemen Kampanye & Proteksi:** jadwal tayang, status, target mode, Share of Voice, Protected Sponsor Slot, peringatan rasio/ukuran, impor/ekspor `.json`.
- [x] **Tahap 4 — Proof of Play & Analitik:** pelacak viewable impression berbasis kamera, metrik per sesi/video, ekspor CSV.
- [ ] **Tahap 5 — Siap Skala Cloud:** sinkronisasi kampanye/media dari server/cloud, manajemen multi-klien & batas kuota slot global otomatis.
