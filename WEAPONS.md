# WEAPONS — Inventaris Lengkap 35 Senjata & Arsitektur `1 Senjata = 1 Folder`

> Dokumen ini adalah **peta kebenaran tunggal (SSOT)** seluruh **35 senjata**, efek visual ledakan, dan efek suara tembakan/ledakan di **FLOW-ANIMATION**.
> Status: **Roadmap & desain arsitektur saja — belum ada eksekusi kode.**
> *(Catatan audit: file `senjata.md` lama baru mencatat 31 senjata; **4 senjata MBT tank modern** (`abrams_apfsds`, `leopard_l55`, `t90_atgm`, `merkava_he`) belum tercatat di sana.)*

---

## 1. Masalah Saat Ini (Kenapa Susah Diatur & Rawan Rusak)

1. **1 senjata terpecah di 3+ tempat:**
   - Statistik (`damage`, `speed`, `blastRadius`, `cooldown`) di `src/sim/weapons.ts` (918 baris jadi satu).
   - Warna, api, ekor, dan gaya ledakan di `src/sim/weaponVisuals.ts` (931 baris jadi satu).
   - Mesh 3D proyektil/beam/slash/wave di `src/engine/weaponFx.ts` (878 baris jadi satu).
   - Suara tembakan & ledakan campur di `src/engine/audio.ts` (`playWeaponFire` & `playExplosion`).
2. **Belum ada file MP3 asli untuk senjata/ledakan:** di `public/sfx/aksi/` hanya ada `kaget/`, `marah/`, `mengeluh/`, `monster_titan/`, `sorak/`, `teriakan/` — **folder `tembakan/` & `ledakan/` masih kosong / belum terisi**, jadi hampir semua suara senjata masih fallback sintesis!
3. **Efek ledakan tidak terisolasi:** mengubah warna/radius/suara ledakan 1 senjata berisiko ikut memengaruhi senjata lain yang berbagi tipe efek (`fire_wave`, `fireball`, dll.).

---

## 2. Daftar Lengkap 35 Senjata Saat Ini (`src/sim/weapons.ts`)

### A. Kendaraan Darat & Tank (**18 Senjata**)
| # | ID Senjata | Nama Senjata | Pemilik Default | Mode / Visual | Efek | CD / Dmg / Radius | Heavy Boom |
|---|---|---|---|---|---|---|---|
| 1 | `boulder_cannon` | Meriam Meteor Api | `dump_truck` | `projectile` / `fireball` | `kinetic` | `1.2s` / `0.36` / `4.5m` | Ya |
| 2 | `crate_mortar` | Pelontar Kontainer | `cargo_truck` | `projectile` / `fire_crate` | `fire` | `1.4s` / `0.44` / `6.5m` | Ya |
| 3 | `sonic_pulse` | Gelombang Sonik | `city_bus` | `radial_wave` / `fire_wave` | `sonic` | `2.0s` / `0.24` / `15.0m` | Ya |
| 4 | `harpoon_rail` | Harpun Baja | `suv_offroad` | `projectile` / `fire_harpoon` | `kinetic` | `0.9s` / `0.34` / `3.2m` | Tidak |
| 5 | `twin_plasma` | Twin Plasma | `sport_car` | `dual_projectile` / `fire_bolt` | `laser` | `0.32s` / `0.22` / `2.8m` | Tidak |
| 6 | `svj_plasma` | Twin Plasma V12 | `supercar_svj` | `dual_projectile` / `fire_bolt` | `laser` | `0.28s` / `0.34` / `3.6m` | Tidak |
| 7 | `amg_mortar` | Mortir Bullbar AMG | `suv_g63` | `projectile` / `fire_shell` | `kinetic` | `0.72s` / `0.58` / `6.2m` | Ya |
| 8 | `raptor_baja_rocket` | Roket Baja Raptor | `pickup_raptor` | `homing` / `inferno_rocket` | `fire` | `0.58s` / `0.62` / `6.8m` | Ya |
| 9 | `biker_smg` | SMG Gank Motor | `gank_motor` | `dual_projectile` / `fire_bolt` | `fire` | `0.34s` / `0.28` / `3.4m` | Tidak |
| 10 | `water_cannon` | Meriam Air | `fire_truck` | `water_stream` / `fire_stream` | `water` | `0.25s` / `-0.35` / `5.0m` | Tidak |
| 11 | `emp_burst` | Pulsa EMP Taktis | `police_car` | `radial_wave` / `fire_wave` | `electric` | `1.3s` / `0.22` / `13.5m` | Ya |
| 12 | `heal_wave` | Gelombang Pemulih | `ambulance` | `radial_wave` / `fire_wave` | `heal` | `1.6s` / `-0.65` / `14.5m` | Tidak |
| 13 | `monster_crush` | Hentak Monster | `monster_truck` | `radial_wave` / `fire_wave` | `sonic` | `1.35s` / `0.56` / `14.5m` | Ya |
| 14 | `tank_cannon` | Meriam Tank Heavy | `tank_mini` | `projectile` / `fireball` | `fire` | `0.95s` / `0.78` / `8.8m` | Ya |
| 15 | `abrams_apfsds` | Meriam 120mm APFSDS | `tank_abrams` | `projectile` / `fire_shell` | `kinetic` | `0.92s` / `0.88` / `8.6m` | Ya |
| 16 | `leopard_l55` | Meriam L/55 Precision | `tank_leopard` | `projectile` / `fire_shell` | `kinetic` | `0.88s` / `0.90` / `8.2m` | Ya |
| 17 | `t90_atgm` | Meriam 125mm & ATGM | `tank_t90` | `homing` / `inferno_rocket` | `fire` | `1.05s` / `0.86` / `9.2m` | Ya |
| 18 | `merkava_he` | Meriam 120mm HEAT-MP | `tank_merkava` | `projectile` / `fireball` | `fire` | `0.96s` / `0.84` / `10.2m` | Ya |

### B. Traktor & Laut (**3 Senjata**)
| # | ID Senjata | Nama Senjata | Pemilik Default | Mode / Visual | Efek | CD / Dmg / Radius | Heavy Boom |
|---|---|---|---|---|---|---|---|
| 19 | `hay_launcher` | Pelontar Bola Api | `farm_tractor` | `projectile` / `fireball` | `fire` | `1.0s` / `0.34` / `4.2m` | Ya |
| 20 | `seismic_slam` | Hantaman Seismik | `heavy_tractor` | `radial_wave` / `fire_wave` | `fire` | `1.9s` / `0.38` / `14.5m` | Ya |
| 21 | `naval_cannon` | Meriam Kapal | `kapal_laut` | `projectile` / `fireball` | `fire` | `0.95s` / `0.48` / `5.8m` | Ya |

### C. Pesawat & Udara (**3 Senjata**)
| # | ID Senjata | Nama Senjata | Pemilik Default | Mode / Visual | Efek | CD / Dmg / Radius | Heavy Boom |
|---|---|---|---|---|---|---|---|
| 22 | `dual_mg` | Senapan Mesin Ganda | `prop_plane` | `dual_projectile` / `fire_bolt` | `kinetic` | `0.18s` / `0.18` / `2.5m` | Tidak |
| 23 | `heat_missile` | Rudal Pencari Panas | `light_jet` | `homing` / `inferno_rocket` | `fire` | `1.1s` / `0.56` / `7.2m` | Ya |
| 24 | `air_rocket` | Roket Udara Ganda | `helicopter` | `dual_projectile` / `inferno_rocket` | `fire` | `0.75s` / `0.42` / `6.0m` | Ya |

### D. Karakter (**9 Senjata**)
| # | ID Senjata | Nama Senjata | Pemilik Default | Mode / Visual | Efek | CD / Dmg / Radius | Heavy Boom |
|---|---|---|---|---|---|---|---|
| 25 | `laser_beam` | Meriam Laser Plasma | `robot_unit` | `beam` / `fire_beam` | `laser` | `0.48s` / `0.62` / `4.5m` | Ya |
| 26 | `bazoka_blok` | Bazoka Blok | `roblox_avatar` | `projectile` / `inferno_rocket` | `fire` | `0.72s` / `0.72` / `8.8m` | Ya |
| 27 | `lava_breath` | Palu Magma & Lava | `monster_titan` | `projectile` / `fireball` | `fire` | `0.78s` / `0.92` / `11.5m` | Ya |
| 28 | `katana_slash` | Pedang Katana | `ninja_unit` | `melee_slash` / `fire_slash` | `electric` | `0.42s` / `0.95` / `5.8m` | Ya |
| 29 | `citizen_blaster` | Palu Petir Super | `citizen` | `projectile` / `fire_bolt` | `electric` | `0.38s` / `0.64` / `5.6m` | Ya |
| 30 | `star_nova_blaster` | Blaster Bintang Nova | `satria_bintang` | `dual_projectile` / `fire_bolt` | `electric` | `0.34s` / `0.72` / `5.8m` | Ya |
| 31 | `lantern_ember` | Bola Api Neraka | `penjaga_lampion` | `projectile` / `fireball` | `fire` | `0.48s` / `0.62` / `5.5m` | Ya |
| 32 | `aurora_lance` | Tombak Aurora | `penjelajah_aurora` | `projectile` / `fire_harpoon` | `electric` | `0.38s` / `0.68` / `4.8m` | Tidak |
| 33 | `kitsune_orb` | Bola Api Kembar | `siluman_rubah` | `dual_projectile` / `fireball` | `electric` | `0.35s` / `0.64` / `5.2m` | Ya |

### E. Khusus & Fallback Default (**2 Senjata**)
| # | ID Senjata | Nama Senjata | Pemilik | Mode / Visual | Efek | CD / Dmg / Radius | Heavy Boom |
|---|---|---|---|---|---|---|---|
| 34 | `sniper_rail` | Sniper Taktis | Mode Sniper | `beam` / `fire_beam` | `laser` | `0.65s` / `1.00` / `4.8m` | Ya |
| 35 | `energy_bolt` | Meriam Bola Api | Fallback Default | `projectile` / `fireball` | `kinetic` | `0.65s` / `0.25` / `3.0m` | Ya |

> **Total:** **35 senjata** (`18` darat/tank + `3` traktor/laut + `3` udara + `9` karakter + `2` khusus/default).

---

## 3. Target Arsitektur Nano-Modular (`src/weapons/` — `1 Senjata = 1 Folder`)

Setiap senjata **mengatur sendiri** statistik, tampilan proyektil, **bentuk efek ledakan**, dan **file suara tembak + ledakan** di dalam satu folder terisolasi:

```text
src/weapons/
  types.ts               ← kontrak wajib WeaponManifest & WeaponPlugin
  registry.generated.ts  ← AUTO-GENERATED dari scan src/weapons/*/manifest.json
  _shared/               ← helper tekstur api/asap/shockwave & pool Three.js bersama

  abrams_apfsds/
    manifest.json        ← stat, jenis proyektil, konfigurasi ledakan, slot audio
    fx.ts                ← (opsional) custom efek visual tembak/ekor/ledakan
    sfx/
      fire.mp3           ← suara dentuman meriam 120mm
      explosion.mp3      ← suara ledakan impak berat
      impact.mp3         ← opsional suara kena logam/tanah
  katana_slash/
    manifest.json
    fx.ts
    sfx/
      fire.mp3           ← suara tebasan pedang
      explosion.mp3      ← suara ledakan slash api
  water_cannon/
    manifest.json
    fx.ts
    sfx/
      fire.mp3           ← suara semprotan air tekanan tinggi
      explosion.mp3      ← null (tanpa ledakan api)
  ... (total 35 folder senjata)
```

### Contoh `manifest.json` per Senjata (Lengkap dengan Ledakan & Suara)
```json
{
  "id": "abrams_apfsds",
  "defaultOwner": "tank_abrams",
  "name": { "id": "Meriam 120mm APFSDS", "en": "120mm APFSDS Cannon" },
  "mode": "projectile",
  "effectKind": "kinetic",
  "stats": {
    "cooldownSec": 0.92,
    "speed": 86,
    "gravity": 3.4,
    "damage": 0.88,
    "knockback": 42,
    "blastRadius": 8.6,
    "ttlSec": 3.0
  },
  "visual": {
    "projectileKind": "fire_shell",
    "coreColor": "#fff7cc",
    "flameColor": "#f97316",
    "emberColor": "#fbbf24",
    "smokeColor": "#27272a",
    "scale": 1.38,
    "tailLength": 2.95,
    "glowSize": 3.55
  },
  "explosion": {
    "preset": "heavy_shell_plume",
    "heavyExplosion": true,
    "flameScale": 1.85,
    "sparkCount": 30,
    "smokeScale": 1.6,
    "waveColor": "#f97316",
    "waveInnerColor": "#fef08a",
    "screenShake": 0.72,
    "scorchMark": true,
    "durationSec": 0.95
  },
  "audio": {
    "fire": "sfx/fire.mp3",
    "explosion": "sfx/explosion.mp3",
    "impact": null,
    "volume": 0.9
  }
}
```

### Preset Efek Ledakan yang Bisa Dipilih di `manifest.json`
| Preset Ledakan | Cocok Untuk | Karakteristik Visual |
|---|---|---|
| `heavy_shell_plume` | Tank (`abrams`, `leopard`, `t90`, `merkava`, `tank_mini`), `bazoka_blok`, `naval_cannon` | Bola api besar + kolom asap hitam tinggi + cincin kejut ganda + bekas hangus + *camera shake* kuat |
| `magma_inferno` | `lava_breath`, `boulder_cannon`, `hay_launcher`, `lantern_ember` | Semburan lava pijar + bara terbang lama + gelombang panas oranye-merah |
| `missile_blast` | `heat_missile`, `air_rocket`, `raptor_baja_rocket`, `crate_mortar` | Ledakan cepat terang + ekor asap tebal + percikan serpihan |
| `shockwave_ring` | `sonic_pulse`, `emp_burst`, `seismic_slam`, `monster_crush` | Cincin gelombang kejut raksasa mendatar + debu radial + guncangan tanah |
| `electric_burst` | `citizen_blaster`, `star_nova_blaster`, `aurora_lance`, `kitsune_orb` | Kilatan inti putih-emas + percikan listrik tajam + ledakan cepat |
| `slash_flare` | `katana_slash` | Tebasan bulan sabit api + letupan percikan di titik sabet |
| `laser_burn` | `laser_beam`, `sniper_rail` | Titik bakar sangat terang + semburan bunga api lurus + asap tipis |
| `water_splash` | `water_cannon` | Semprotan air & busa putih (padamkan api, tanpa ledakan hangus) |
| `heal_aura` | `heal_wave` | Cincin energi hijau-emas lembut (pulihkan target, tanpa api/asap merusak) |
| `small_spark` | `dual_mg`, `biker_smg`, `twin_plasma`, `svj_plasma`, `harpoon_rail` | Letupan kecil cepat + bunga api logam tajam tanpa lag saat tembak beruntun |

---

## 4. Aturan Isolasi Senjata & Anti-Bocor

1. **Ubah 1 Senjata = Hanya Edit 1 Folder:** ganti warna, ukuran ledakan, `screenShake`, atau MP3 milik `tank_abrams` di `src/weapons/abrams_apfsds/` **tidak pernah** menyentuh senjata lain.
2. **Suara Terkunci ke Folder Senjata:** `AudioEngine` wajib memutar `manifest.audio.fire` dan `manifest.audio.explosion` milik senjata itu saja — tidak lagi menebak satu suara ledakan generik untuk semua senjata.
3. **Wajib Tunduk ke `modeManifests.json`:** jika mode aktif menyetel `player.weaponsEnabled: false` atau `audio.worldSfx: false` (seperti semua mode edukasi), **seluruh visual & suara senjata otomatis terkunci mati**.
4. **Keterhubungan ke `src/entities/`:** `entities/<kategori>/<id>/manifest.json` cukup menulis `"defaultWeapon": "abrams_apfsds"` (bukan menempel objek senjata ke mana-mana). Jadi ganti senjata bawaan kendaraan cukup ubah 1 baris ID!
5. **Auto-Sync (`scripts/sync-weapons.mjs`):** validasi seluruh 35 `manifest.json`, pastikan tidak ada ID duplikat & semua file `sfx/*.mp3` valid, generate `src/weapons/registry.generated.ts`, dan mirror audio ke `public/weapons/<id>/`.

---

## 5. Tahapan Eksekusi Senjata (Roadmap Saja — Belum Dieksekusi)

- [ ] **Tahap W1 — Skema & Validator (`src/weapons/`):** definisikan `WeaponManifest`, `ExplosionPreset`, validator, dan `scripts/sync-weapons.mjs` (+ unit test).
- [ ] **Tahap W2 — Pilot 3 Jenis Senjata Berbeda:** migrasi `abrams_apfsds` (`heavy_shell_plume`), `katana_slash` (`slash_flare`), dan `water_cannon` (`water_splash`) untuk uji visual ledakan + audio.
- [ ] **Tahap W3 — Migrasi Penuh 35 Senjata:** pecah `weapons.ts`, `weaponVisuals.ts`, dan logika per-senjata dari `weaponFx.ts` ke 35 folder mandiri.
- [ ] **Tahap W4 — Isi File MP3 Asli per Senjata:** cari/unduh & normalisasi rekaman MP3 asli untuk suara tembakan (`fire.mp3`) dan ledakan (`explosion.mp3`) sesuai karakter tiap senjata (tanpa duplikat).
- [ ] **Tahap W5 — Sinkronkan `senjata.md` & Hapus File Lama:** arsipkan/hapus `weapons.ts` & `weaponVisuals.ts` lama setelah semua 35 folder tervalidasi dan terhubung ke `src/entities/`.
