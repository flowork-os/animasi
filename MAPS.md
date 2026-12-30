# MAPS — Inventaris Lengkap 25 Map & Arsitektur `1 Map = 1 Folder` (Reklame Presisi)

> Dokumen ini adalah **peta kebenaran tunggal (SSOT)** seluruh **25 map** di **FLOW-ANIMATION** beserta desain **`1 Map = 1 Folder`** dan **sistem penempatan reklame/billboard presisi**.
> Status: **Roadmap & desain arsitektur saja — belum ada eksekusi kode.**
> Pasangan dokumen:
> - `ROADMAP.md` → master roadmap **5 pilar**
> - `PROPS.md` → Pilar 2 (`src/props/`)
> - `MODES.md` → Pilar 3 (`src/modes/`)
> - `WEAPONS.md` → Pilar 4 (`src/weapons/`)
> - `goldenrules.md` → aturan sandbox & keamanan audio/mode

---

## 1. Masalah Map & Reklame Saat Ini

1. **Map masih flat di `src/maps/*.ts`:** geometri medan, objek bawaan, preset cuaca/waktu, dan metadata semuanya campur di 1 file TS besar per map.
2. **Reklame masih "menebak posisi" saat runtime:** `adPlatform.ts` / `adBillboards.ts` menghitung posisi billboard secara otomatis dari rute & objek sementara — rawan miring di lereng curam, terhalang pohon/rumah, terlalu dekat air, atau meleset dari sudut kamera `9:16` / `16:9`.
3. **Belum ada zona aman jalur terverifikasi per map:** mode otomatis (seperti *Eja Kata*, *Tebak Suara!*, *Balap*) belum punya daftar `spawnLanes` kering & rata yang resmi dari tiap map.

---

## 2. Daftar Lengkap 25 Map Saat Ini (`src/maps/`)

### A. Map Standar (`kind: 'standard'` — **21 Map**)
| # | ID Map | Nama Map | Air (`waterLevel`) | Catatan Medan / Tema |
|---|---|---|---|---|
| 1 | `darat` | Darat & Simpang Kota | Kering (`null`) | Persimpangan kota darat rata |
| 2 | `festival_lampion` | Festival Lampion Malam | `-0.65` | Suasana malam & lampion + perairan dangkal |
| 3 | `gunung` | Gunung & Lembah Kawah | Kering (`null`) | Kontur bukit & lembah tinggi |
| 4 | `gunung_berapi` | Gunung Berapi & Lava | `-0.50` | Medan vulkanik & kolam lava |
| 5 | `gurun_ngarai` | Gurun Ngarai & Tambang | Kering (`null`) | Ngarai pasir & jalur tambang |
| 6 | `hutan_kunang` | Hutan Kunang Mistis | `-0.70` | Hutan malam + sungai/danau |
| 7 | `kota_cyberpunk` | Kota Cyberpunk Neon | Kering (`null`) | Kota futuristik lampu neon |
| 8 | `kota_mini` | Kota Mini & Sekolah | Kering (`null`) | Kota ramah anak & gedung mini |
| 9 | `kota_terbengkalai` | Kota Terbengkalai | Kering (`null`) | Reruntuhan kota aksi/battle |
| 10 | `ladang` | Ladang Pertanian | Kering (`null`) | Area pertanian luas untuk traktor/hewan |
| 11 | `laut` | Laut & Kepulauan | `-0.25` | Pulau kecil & perairan luas (kapal/udara) |
| 12 | `lembah_sakura` | Lembah Sakura Senja | `-0.45` | Nuansa senja sakura + aliran air |
| 13 | `mega_ramp` | Mega Ramp Pelangi | Kering (`null`) | Lintasan lompat & stunt warna-warni |
| 14 | `padang` | Padang Rumput | Kering (`null`) | Dataran rumput terbuka luas |
| 15 | `pelabuhan_kontainer` | Pelabuhan Kontainer | `-0.60` | Dermaga kontainer & laut tepi |
| 16 | `pesisir` | Pesisir Pantai | `-0.35` | Garis pantai & pasir terbuka |
| 17 | `salju` | Salju & Danau Es | `-0.40` | Medan salju & permukaan es |
| 18 | `sirkuit` | Sirkuit Aspal | Kering (`null`) | Lintasan balap aspal presisi |
| 19 | `taman_dino` | Taman Dino Prasejarah | `-0.45` | Tema prasejarah & kolam |
| 20 | `teluk_aurora` | Teluk Aurora Utara | `-0.85` | Teluk malam aurora utara |
| 21 | `udara` | Udara & Pulau Awan | `-4.20` | Pulau awan tinggi (khusus udara) |

### B. Map Preset Kids Live (`kind: 'kids'` — **4 Map**)
| # | ID Map | Nama Map | Catatan |
|---|---|---|---|
| 22 | `kebun_traktor` | Traktor Hijau | Scene preset siap tampil dengan objek bawaan |
| 23 | `pantai_pesawat` | Pesawat Biru | Scene preset siap tampil dengan objek bawaan |
| 24 | `parade_warna` | Truk Merah | Scene preset siap tampil dengan objek bawaan |
| 25 | `tanjakan_bola` | Truk Kuning | Scene preset siap tampil dengan objek bawaan |

> **Total:** **25 map** (`21` standar + `4` Kids Live).

---

## 3. Target Struktur `src/maps/<id>/` (`1 Map = 1 Folder`)

```text
src/maps/
  types.ts               ← kontrak MapManifest, AdSlotSpec, SpawnLaneSpec, BrandingZoneSpec
  registry.generated.ts  ← AUTO-GENERATED dari scan src/maps/*/manifest.json
  _shared/               ← helper noise/terrain sampling & validator presisi reklame

  kota_mini/
    manifest.json        ← metadata, ukuran, waterLevel, batas aman, tema default, mode cocok
    terrain.ts           ← fungsi tinggi tanah & cat permukaan (grass/soil/sand/asphalt)
    layout.ts            ← daftar objek bawaan map (referensi ID ke src/props/ & src/entities/)
    adSlots.json         ← ★ KOORDINAT REKLAME PRESISI (16:9 side & 9:16 gate/decal)
    lanes.json           ← jalur aman kering untuk Mode Eja, Tebak Suara, Balap, Auto-Run
    preview.webp         ← opsional thumbnail map di editor
  sirkuit/
    manifest.json
    terrain.ts
    layout.ts
    adSlots.json
    lanes.json
  ... (total 25 folder map)
```

---

## 4. Kontrak Presisi Reklame (`adSlots.json` per Map)

Penghasilan utama berasal dari **reklame/billboard** — jadi posisi tidak boleh ditebak sembarangan lagi. Setiap map menyimpan slot **terkalibrasi presisi** untuk **`16:9` (Long-Form)** dan **`9:16` (Shorts)**:

```json
{
  "mapId": "kota_mini",
  "brandingExclusionZones": [
    { "id": "floworkos_sign", "x": 0, "z": -60, "radius": 18 },
    { "id": "subscribe_sign", "x": 0, "z": 60, "radius": 18 }
  ],
  "slots": [
    {
      "id": "km_main_01_16x9",
      "format": "16:9",
      "kind": "side",
      "style": "billboard",
      "x": 14.5,
      "z": -18.0,
      "headingRotY": 0.0,
      "inwardTiltRad": 0.28,
      "groundOffsetY": 0.0,
      "maxScale": 1.0,
      "clearanceRadius": 8.0,
      "protected": true,
      "modes": ["spell", "guess_sound", "colors", "az", "shapes", "quiz", "manual"]
    },
    {
      "id": "km_main_01_9x16_gate",
      "format": "9:16",
      "kind": "shorts_gate",
      "style": "videotron",
      "x": 0.0,
      "z": -12.0,
      "headingRotY": 0.0,
      "clearanceY": 4.9,
      "driveHalfSpanM": 4.45,
      "decalOffsetForwardM": 8.6,
      "maxScale": 1.0,
      "protected": true,
      "modes": ["spell", "guess_sound", "az", "shapes"]
    }
  ]
}
```

### 7 Aturan Wajib Validasi Presisi Reklame (`scripts/sync-maps.mjs` + Unit Test)
1. **Wajib Tanah Kering & Rata:** setiap slot reklame dicek `terrainHeight(x, z) >= waterLevel + 0.5m` (jika map berair) dan kemiringan lereng di bawah pondasi `<= batas toleransi` (tidak melayang / tenggelam).
2. **Wajib Di Dalam Batas Aman Map:** `|x|, |z| <= (terrainSize / 2) - margin` (tidak terpotong tepi dunia).
3. **Zero Tabrak Branding:** jarak ke setiap `brandingExclusionZones` (`floworkos.com`, `FLOW KIDS TV`, `SUBSCRIBE`) wajib `>= radius + billboardHalfW`.
4. **Zero Tabrak Objek Statis:** jarak ke `house`, `barn`, `oak_tree`, `pine_tree`, `rock_cluster`, `street_lamp` wajib `>= clearanceRadius`.
5. **Anti-Numpuk Antar Reklame:** jarak minimum antar dua slot reklame yang bisa tampil bersamaan wajib memenuhi aturan `adPlatform.ts`.
6. **Presisi Dua Format (`16:9` & `9:16`):** setiap `lanes.json` (untuk mode *Eja*, *Tebak Suara*, *Balap*) wajib punya **pasangan slot `16:9` side billboard** yang menghadap datangnya kamera DAN **pasangan slot `9:16` overhead gate + road decal** tepat di sumbu tengah jalur!
7. **Tetap Hormati *Protected Mode* & MRC Viewability:** di mode edukasi & otomatis, billboard berdiri kokoh (wobble ringan jika tersenggol, tidak jatuh menutup iklan), dan kamera selalu diatur agar iklan terbaca jelas `>= 50%` area selama `>= 1 dtk`.

---

## 5. Tahapan Eksekusi Map (Roadmap Saja — Belum Dieksekusi)

- [ ] **Tahap M1 — Skema & Validator Presisi:** buat `src/maps/types.ts` (`MapManifest`, `AdSlotSpec`, `SpawnLaneSpec`) + `scripts/sync-maps.mjs` + unit test 7 aturan presisi reklame.
- [ ] **Tahap M2 — Pilot 3 Map Utama:** migrasi `kota_mini`, `sirkuit`, dan `ladang` lengkap dengan `adSlots.json` & `lanes.json` terkalibrasi (`16:9` + `9:16`), termasuk uji lewat mode *Eja* & *Tebak Suara*.
- [ ] **Tahap M3 — Migrasi 18 Map Standar Sisanya:** pindahkan semua map standar ke folder `src/maps/<id>/` + generate & audit `adSlots.json` dan `lanes.json` masing-masing (perhatian khusus map berair: `laut`, `pesisir`, `pelabuhan_kontainer`, `salju`, `udara`).
- [ ] **Tahap M4 — Migrasi 4 Map Kids Live:** pindahkan `kebun_traktor`, `pantai_pesawat`, `parade_warna`, `tanjakan_bola` ke folder mandiri yang referensinya ke `src/entities/` & `src/props/`.
- [ ] **Tahap M5 — Integrasi Penuh `adBillboards.ts` & Auto-Director:** `adPlatform.ts` mengutamakan slot presisi dari `adSlots.json` tiap map (fallback hitung otomatis hanya jika map custom user belum punya `adSlots.json`), dan `eduAutoDirector.ts` hanya memilih `lanes.json` resmi yang tervalidasi kering & aman!
