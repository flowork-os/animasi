# ROADMAP — Arsitektur Master Standar Industri (5 Pilar Nano-Modular)

> **Status:** Draft master untuk diskusi & pematangan pondasi (**belum ada eksekusi/migrasi kode**).
> Fokus 100% menata **5 pilar plug-and-play, presisi reklame, & anti-bocor** sebelum lanjut bikin fitur baru:
> 1. **Pilar 1 — Objek Bergerak (`src/entities/`):** *1 Folder = 1 Objek* (3D + suara + `manifest.json`)
> 2. **Pilar 2 — Objek Mati (`src/props/`):** *1 Folder = 1 Objek* (bentuk/huruf/angka/pohon/bangunan/banner/reklame + `manifest.json`) → **`PROPS.md`**
> 3. **Pilar 3 — Mode Permainan (`src/modes/`):** *1 Folder = 1 Mode* + **1 Mode Aktif Tunggal** → **`MODES.md`**
> 4. **Pilar 4 — Senjata & Efek Ledakan (`src/weapons/`):** *1 Folder = 1 Senjata* (stat + visual + ledakan + MP3 tembak/ledakan) → **`WEAPONS.md`**
> 5. **Pilar 5 — Maps & Presisi Reklame (`src/maps/`):** *1 Folder = 1 Map* + **`adSlots.json` terkalibrasi** & **`lanes.json` kering/aman** → **`MAPS.md`**
>
> Aturan sandbox & audio wajib ada di **`goldenrules.md`**.

---

## Ringkasan 5 Pilar Arsitektur

```text
src/
  entities/   ← 51 objek bergerak (kendaraan, pesawat, kapal, tank, traktor, hewan/burung, karakter)
  props/      ← 28 plugin objek mati (+ 56 varian A-Z/1-20/bentuk) + 4 kelompok banner/hardcode
  modes/      ← 24 mode (20 aktif + 4 rencana), 100% plug-and-play
  weapons/    ← 35 senjata lengkap dengan preset efek ledakan & MP3 tembak/ledakan sendiri
  maps/       ← 25 map (21 standar + 4 Kids Live) dengan adSlots.json & lanes.json presisi
```

Prinsip bersama kelima pilar:
- **Single Source of Truth (`manifest.json`):** tidak ada lagi mapping manual yang tersebar di `audio.ts`, `SimulatorViewport.tsx`, `App.tsx`, `pluggable.ts`, `weapons.ts`, atau tebak-tebakan posisi reklame.
- **Auto-Sync & Validator:** script otomatis men-scan folder, mengecek ID duplikat, file MP3 valid, **presisi slot reklame** (tanah kering, rata, bebas pohon/rumah/branding), dan membuat 1 registry bersih per pilar.
- **Edit A ≠ Merusak B/C/D:** tiap objek, properti, mode, senjata, dan map terkurung rapi di foldernya sendiri.
- **Anti-Bocor & Zero Overlap:** hanya **1 mode** boleh aktif di satu waktu (`activeModeId`), objek hanya memutar suara dari `manifest.json` miliknya, dan senjata otomatis terkunci mati bila mode aktif menonaktifkannya.

---

## Pilar 1 — Objek Bergerak (`src/entities/` — Opsi A)

- **Cakupan:** 51 plugin (`21` kendaraan/tank/traktor/kapal + `2` trailer + `3` pesawat + `9` karakter + `16` hewan & burung).
- **Isi folder:** `model.ts` + `manifest.json` (nama, kategori, `defaultWeapon`, slot suara) + `sfx/*.mp3`.
- **Auto-Sync:** `scripts/sync-entities.mjs` validasi manifest + mirror MP3 ke `public/entities/<id>/`.
- **Isolasi suara:** slot `null` = diam (zero cross-fallback); tiap objek memegang handle audio sendiri.

---

## Pilar 2 — Objek Mati, Edukasi & Banner (`src/props/` — Detail di `PROPS.md`)

- **Cakupan:**
  - **Edukasi (56 varian):** `10` bentuk, `26` huruf (`A–Z`), `20` angka (`1–20`).
  - **Bangunan & Alam (7):** `house`, `barn`, `oak_tree`, `pine_tree`, `rock_cluster`, `street_lamp`, `barrier`.
  - **Permukaan & Lintasan (4):** `road_strip`, `bridge`, `wobble_bridge`, `ramp`.
  - **Interaktif/Hancur (3):** `crate`, `traffic_cone`, `physics_ball`.
  - **Fasilitas & Playground (11):** `color_tunnel`, `color_garage`, `foam_car_wash`, `counting_tower`, `birthday_cake`, `domino_block`, `hot_air_balloon`, `mud_puddle`, `ring_gate`, `swing_gate`, `trampoline`.
  - **Banner & Hardcoded (4 kelompok):** `ad_billboard`, `branding_sign` (`floworkos.com`, `SUBSCRIBE`, `FLOW KIDS TV`), `mystery_garage`, `perimeter_tree`.
- **Struktur hybrid:** huruf `A–Z` & angka `1–20` punya 1 folder `manifest.json` masing-masing tapi berbagi `_base/model.ts`.
- **Auto-Sync:** `scripts/sync-props.mjs` → `src/props/registry.generated.ts`.

---

## Pilar 3 — Mode Permainan (`src/modes/` — Detail di `MODES.md`)

- **Cakupan:** 24 mode (**20 aktif** + **4 rencana**):
  - **Core (2):** `editor`, `paused`.
  - **Bermain & Aksi (4):** `play_free`, `play_auto_run`, `battle_manual` *(dipisah)*, `battle_auto` *(dipisah)*.
  - **Edukasi Aktif (9):** `edu_spell` *(dipisah)*, `edu_az` *(dipisah)*, `edu_shapes` *(dipisah)*, `edu_colors`, `edu_quiz`, `edu_guess_sound`, `edu_counting_drop`, `edu_rescue`, `edu_birthday`.
  - **Challenge / Mini-Mode (5):** `challenge_obstacle`, `challenge_police_chase`, `challenge_elim_race`, `challenge_convoy_escape`, `challenge_melee_duel`.
  - **Edukasi Rencana (4):** `edu_traffic_light`, `edu_math_race`, `edu_compare_race`, `edu_habitat_sort`.
- **Kebenaran tunggal:** ganti seluruh boolean terpisah dengan `activeMode: { id, sessionSeq, payload }` + siklus wajib **`Exit → Flush → Enter`**.

---

## Pilar 4 — Senjata & Efek Ledakan (`src/weapons/` — Detail di `WEAPONS.md`)

- **Cakupan:** **35 senjata** (`18` kendaraan darat/tank + `3` traktor/laut + `3` udara + `9` karakter + `2` khusus/default).
  *(4 senjata MBT tank modern belum tercatat di `senjata.md` lama, dan folder `public/sfx/aksi/tembakan/` serta `ledakan/` belum terisi MP3 asli.)*
- **Isi folder:** `manifest.json` (stat, visual proyektil, **preset efek ledakan** + `flameScale` + `sparkCount` + `screenShake` + `scorchMark`, slot audio `fire`/`explosion`/`impact`) + `fx.ts` (opsional) + `sfx/*.mp3`.
- **Auto-Sync:** `scripts/sync-weapons.mjs` validasi manifest + mirror MP3 ke `public/weapons/<id>/`.

---

## Pilar 5 — Maps & Presisi Reklame (`src/maps/` — Detail di `MAPS.md`)

- **Cakupan:** **25 map** (`21` standar + `4` preset Kids Live: `kebun_traktor`, `pantai_pesawat`, `parade_warna`, `tanjakan_bola`).
- **Isi folder:** `manifest.json` + `terrain.ts` + `layout.ts` + **`adSlots.json`** (koordinat presisi `16:9` side billboard & `9:16` overhead gate + road decal) + **`lanes.json`** (jalur kering/aman untuk semua mode otomatis).
- **7 Aturan Presisi Reklame:** wajib tanah kering & rata, di dalam batas aman map, bebas zona branding (`floworkos.com`, `FLOW KIDS TV`, `SUBSCRIBE`), bebas tabrak objek statis, anti-numpuk antar billboard, wajib punya pasangan `16:9` & `9:16` di tiap jalur, serta tunduk ke *Protected Mode* & standar *MRC Viewability*.
- **Auto-Sync:** `scripts/sync-maps.mjs` → `src/maps/registry.generated.ts` + gagal otomatis jika ada 1 slot reklame melayang/tenggelam/menabrak.

---

## Roadmap Eksekusi Bertahap (Jangan Dieksekusi Sebelum Deal)

### Tahap 0 — Kunci Kontrak & Template Bersama
- [ ] Sepakati seluruh poin diskusi di bawah dokumen ini.
- [ ] Kunci skema JSON: `EntityManifest`, `PropManifest`, `ModeManifest`, `WeaponManifest`, dan `MapManifest` (`adSlots.json` + `lanes.json`).

### Tahap 1 — Fondasi Objek Bergerak (`src/entities/`)
- [ ] Buat `src/entities/types.ts` + `scripts/sync-entities.mjs` (+ unit test validator).
- [ ] Pilot 3 entitas (`ambulance`, `cow`, `monster_titan`), lalu migrasi seluruh 51 objek bergerak.
- [ ] Hapus folder lama duplikat (`public/sfx/kendaraan_sfx/`, `public/sfx/hewan_sfx/`, `public/sfx/aksi/monster_titan/`).

### Tahap 2 — Fondasi Senjata & Ledakan (`src/weapons/`)
- [ ] Buat `src/weapons/types.ts` + `scripts/sync-weapons.mjs` (+ unit test validator).
- [ ] Pilot 3 senjata beda tipe (`abrams_apfsds`, `katana_slash`, `water_cannon`), lalu migrasi seluruh 35 senjata.
- [ ] Cari/unduh & normalisasi MP3 asli tembakan (`fire.mp3`) dan ledakan (`explosion.mp3`).
- [ ] Hapus `src/sim/weapons.ts` & `src/sim/weaponVisuals.ts` lama setelah semua tervalidasi.

### Tahap 3 — Fondasi Objek Mati & Banner (`src/props/`)
- [ ] Buat `src/props/types.ts` + `scripts/sync-props.mjs` (+ unit test validator).
- [ ] Migrasi `edu_shapes/` (10), `edu_letters/` (`_base` + A–Z), `edu_numbers/` (`_base` + 1–20), serta 25 prop alam/bangunan/lintasan/interaktif/fasilitas.
- [ ] Ekstrak 4 kelompok hardcoded (`ad_billboard`, `branding_sign`, `mystery_garage`, `perimeter_tree`).

### Tahap 4 — Fondasi Maps & Presisi Reklame (`src/maps/`)
- [ ] Buat `src/maps/types.ts` + `scripts/sync-maps.mjs` (+ unit test 7 aturan presisi reklame).
- [ ] Pilot 3 map (`kota_mini`, `sirkuit`, `ladang`) lengkap dengan `adSlots.json` & `lanes.json` terkalibrasi (`16:9` + `9:16`).
- [ ] Migrasi 18 map standar sisanya + 4 map Kids Live.
- [ ] Sambungkan `adBillboards.ts` & `eduAutoDirector.ts` agar mengutamakan slot reklame & jalur presisi dari tiap folder map.

### Tahap 5 — Fondasi Mode Manager (`src/modes/`) & Pecah Overlap
- [ ] Buat `src/modes/types.ts`, `src/modes/manager.ts` (`activeMode` tunggal + `Exit → Flush → Enter`), dan `scripts/sync-modes.mjs`.
- [ ] Pecah `edu_spelling` → `edu_spell/`, `edu_az/`, `edu_shapes/`.
- [ ] Pecah `battle` → `battle_manual/` dan `battle_auto/`.
- [ ] Bangun ulang `edu_guess_sound/` di atas pondasi 5 pilar baru (`entities/` + `props/facilities/mystery_garage` + `maps/*/lanes.json` + `adSlots.json` + `modes/`).

### Tahap 6 — Migrasi Sisa Mode & Bersih-Bersih Legacy
- [ ] Pindahkan seluruh sisa mode (termasuk 5 `challenge_*`) ke `src/modes/<id>/`.
- [ ] Hapus boolean mode lama di `App.tsx`, `if/else` panjang di `SimulatorViewport.tsx`, mapping suara manual di `audio.ts`, serta `src/objects/` lama.

### Tahap 7 — Tambah 4 Mode Edukasi Baru (Plug-and-Play)
- [ ] Tambahkan `edu_traffic_light`, `edu_math_race`, `edu_compare_race`, `edu_habitat_sort` — masing-masing cukup 1 folder mandiri di `src/modes/`.

---

## Poin Diskusi Sebelum Eksekusi Dimulai

1. **Huruf `A–Z` & Angka `1–20`:** setuju pola **hybrid** (`_base/model.ts` bersama + 1 folder `manifest.json` per huruf/angka)?
2. **Suara umum (`public/sfx/edu/`, `public/sfx/aksi/`):** huruf A–Z, angka 1–20, pujian, teriakan, dan UI tetap di `public/sfx/` kan?
3. **Output copy `public/entities/` & `public/weapons/`:** setuju masuk `.gitignore` agar MP3 tidak dobel di Git?
4. **Karakter tanpa MP3 asli (`roblox_avatar`, `ninja_unit`, dll.):** diam (`null`) dulu atau boleh pakai langkah sintesis sementara?
5. **Mode `edu_birthday`:** wajib berdiri sendiri (anti-overlap), atau boleh jadi dekorasi opsional?
6. **Map berair (`laut`, `pesisir`, `pelabuhan_kontainer`, `salju`, `udara`):** untuk reklame `9:16` di map air/udara, pakai **pilar apung/pulau khusus** atau **hanya tampilkan di tepi/daratan kering**?
7. **Urutan gaskan:** mau mulai dari **Tahap 1 (`entities/`)** berurutan ke bawah, atau ada tahap yang mau diprioritaskan duluan?
