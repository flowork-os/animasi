# PROPS — Inventaris Lengkap Objek Mati & Arsitektur `1 Objek = 1 Folder`

> Dokumen ini adalah **peta kebenaran tunggal (SSOT)** seluruh **objek mati** (properti statis, bangunan, alam, lintasan, fasilitas edukasi, huruf A–Z, angka 1–20, bentuk 3D, dan banner/reklame) di **FLOW-ANIMATION**.
> Status: **Roadmap & desain arsitektur saja — belum ada migrasi kode.**
> Pasangan dokumen:
> - `ROADMAP.md` → master roadmap 3 pilar (**Entity Bergerak**, **Objek Mati/Props**, **Mode Nano-Modular**)
> - `MODES.md` → inventaris 24 mode & arsitektur `src/modes/`
> - `goldenrules.md` → aturan sandbox & anti-bocor

---

## 1. Ringkasan Hasil Audit Kode

Dari total **79 plugin** di `src/objects/`:
- **51 plugin** = **objek bergerak** (`21` kendaraan/tank/traktor/kapal + `2` trailer + `3` pesawat + `9` karakter + `16` hewan/burung) → dibahas di **Pilar 1 (`src/entities/`)**.
- **28 plugin** = **objek mati / statis / edukasi / fasilitas**.
- **3 plugin edukasi di antaranya** menyimpan **56 varian isi**:
  - `letter_block` → **26 huruf (`A–Z`)**
  - `number_block` → **20 angka (`1–20`)**
  - `shape_block` → **10 bentuk (`triangle`, `pyramid`, `cube`, `sphere`, `cylinder`, `cone`, `diamond`, `star`, `donut`, `heart`)**
- **Plus 4 kelompok objek mati di luar `src/objects/`** yang saat ini masih hardcoded di `src/engine/` (reklame/billboard, garasi misteri, papan branding `floworkos.com` / `SUBSCRIBE` / `FLOW KIDS TV`, dan pohon pembatas perimeter).

---

## 2. Daftar Lengkap Seluruh Objek Mati Saat Ini

### A. Edukasi — Bentuk, Huruf, Angka (**3 Plugin Induk / 56 Varian**)
| # | ID Plugin | Nama | Jumlah Varian | File Saat Ini | Catatan Target |
|---|---|---|---|---|---|
| 1 | `shape_block` | **Bentuk Edukasi 3D** | **10** (`triangle`, `pyramid`, `cube`, `sphere`, `cylinder`, `cone`, `diamond`, `star`, `donut`, `heart`) | `src/objects/shape_block.ts` + `src/sim/pluggable.ts` (`SHAPE_DEFS`) | **Pecah** jadi sub-folder per bentuk (atau `edu_shapes/<bentuk>/`) |
| 2 | `letter_block` | **Balok Huruf ABC** | **26** (`A` sampai `Z`) | `src/objects/letter_block.ts` + `src/sim/pluggable.ts` (`ALPHABET_LETTERS`) | 1 folder induk + sub-manifest per huruf (`A..Z`) atau 1 generator + `variants.json` |
| 3 | `number_block` | **Balok Angka 1–20** | **20** (`1` sampai `20`) | `src/objects/number_block.ts` + `src/sim/edu.ts` (`NUMBER_WORDS_*`) | 1 folder induk + sub-manifest per angka (`1..20`) atau 1 generator + `variants.json` |

### B. Bangunan, Alam & Furnitur Jalan (**7 Plugin**)
| # | ID | Nama | Interaksi | File Saat Ini |
|---|---|---|---|---|
| 4 | `house` | Rumah Minimalis | `static` | `src/objects/house.ts` |
| 5 | `barn` | Gudang / Barn | `static` | `src/objects/barn.ts` |
| 6 | `oak_tree` | Pohon Rindang | `decor` | `src/objects/oak_tree.ts` |
| 7 | `pine_tree` | Pohon Pinus | `decor` | `src/objects/pine_tree.ts` |
| 8 | `rock_cluster` | Batu Alam | `static` | `src/objects/rock_cluster.ts` |
| 9 | `street_lamp` | Lampu Jalan | `static` | `src/objects/street_lamp.ts` |
| 10 | `barrier` | Barrier Beton | `static` | `src/objects/barrier.ts` |

### C. Permukaan & Lintasan (**4 Plugin**)
| # | ID | Nama | Interaksi | File Saat Ini |
|---|---|---|---|---|
| 11 | `road_strip` | Jalan Aspal | `surface` | `src/objects/road_strip.ts` |
| 12 | `bridge` | Jembatan | `surface` | `src/objects/bridge.ts` |
| 13 | `wobble_bridge` | Jembatan Goyang | `surface` | `src/objects/wobble_bridge.ts` |
| 14 | `ramp` | Tanjakan / Ramp | `surface` | `src/objects/ramp.ts` |

### D. Objek Interaktif / Hancur / Fisika (**3 Plugin**)
| # | ID | Nama | Interaksi | File Saat Ini |
|---|---|---|---|---|
| 15 | `crate` | Peti Kayu | `destructible` | `src/objects/crate.ts` |
| 16 | `traffic_cone` | Cone Lalu Lintas | `destructible` | `src/objects/traffic_cone.ts` |
| 17 | `physics_ball` | Bola Fisika | `dynamic` | `src/objects/physics_ball.ts` |

### E. Fasilitas Edukasi & Playground (**11 Plugin**)
| # | ID | Nama | Interaksi | File Saat Ini |
|---|---|---|---|---|
| 18 | `color_tunnel` | Terowongan Warna | `decor` | `src/objects/color_tunnel.ts` |
| 19 | `color_garage` | Garasi Warna | `decor` | `src/objects/color_garage.ts` |
| 20 | `foam_car_wash` | Cuci Mobil Berbusa | `decor` | `src/objects/foam_car_wash.ts` |
| 21 | `counting_tower` | Menara Hitung | `decor` | `src/objects/counting_tower.ts` |
| 22 | `birthday_cake` | Kue Ulang Tahun | `decor` | `src/objects/birthday_cake.ts` |
| 23 | `domino_block` | Domino Balok | `decor` | `src/objects/domino_block.ts` |
| 24 | `hot_air_balloon` | Balon Udara | `decor` | `src/objects/hot_air_balloon.ts` |
| 25 | `mud_puddle` | Jalan Becek | `decor` | `src/objects/mud_puddle.ts` |
| 26 | `ring_gate` | Ring Udara | `decor` | `src/objects/ring_gate.ts` |
| 27 | `swing_gate` | Pintu Ayun | `decor` | `src/objects/swing_gate.ts` |
| 28 | `trampoline` | Trampolin Lompat | `decor` | `src/objects/trampoline.ts` |

### F. Banner, Reklame & Prop Hardcoded di Luar `src/objects/` (**4 Kelompok**)
*(Saat ini belum menjadi folder mandiri — masih tertanam di `src/engine/`)*
| # | ID Target | Nama | Lokasi Saat Ini | Catatan |
|---|---|---|---|---|
| 29 | `ad_billboard` | **Banner Reklame Komersil** (`billboard`, `videotron`, `totem`, `shorts_gate`, `road_decal`) | `src/engine/adBillboards3d.ts` + `src/sim/adBillboards.ts` | Wajib diisolasi supaya ubah desain billboard tidak merusak mode |
| 30 | `branding_sign` | **Papan Branding Arena** (`floworkos.com`, `PLEASE LIKE, COMMENT & SUBSCRIBE`, `FLOW KIDS TV`) | Hardcoded di `src/engine/SimulatorViewport.tsx` | Pindahkan jadi prop mandiri lengkap dengan collider & smash config di JSON |
| 31 | `mystery_garage` | **Garasi Misteri Tebak Suara** (`STOP pad`, kanopi, marquee `?`) | `src/engine/guessSound3d.ts` | Pindahkan jadi prop mandiri agar bisa dipakai ulang di mode lain |
| 32 | `perimeter_tree` | **Pohon Pembatas Arena** | Hardcoded di `src/engine/SimulatorViewport.tsx` | Satukan dengan `oak_tree` / `pine_tree` agar tidak dobel logika |

---

## 3. Target Struktur Nano-Modular (`src/props/` — `1 Objek = 1 Folder`)

```text
src/props/
  types.ts               ← kontrak wajib PropManifest & PropPlugin
  registry.generated.ts  ← AUTO-GENERATED dari scan src/props/*/*/manifest.json

  edu_shapes/
    triangle/
      model.ts
      manifest.json      ← nama ID/EN, warna default, ukuran, hitbox, suara (edu/bentuk_*)
      sfx/               ← opsional jika ada suara efek khusus
    pyramid/
    cube/
    sphere/
    cylinder/
    cone/
    diamond/
    star/
    donut/
    heart/

  edu_letters/
    _base/model.ts       ← builder geometri balok huruf bersama (hindari duplikat 26×)
    A/manifest.json      ← teks ID/EN, phonics, warna, referensi audio edu/huruf_*/A
    B/manifest.json
    ... Z/manifest.json

  edu_numbers/
    _base/model.ts       ← builder geometri balok angka bersama (hindari duplikat 20×)
    1/manifest.json
    ... 20/manifest.json

  nature/
    oak_tree/
    pine_tree/
    rock_cluster/

  buildings/
    house/
    barn/
    street_lamp/
    barrier/

  surfaces/
    road_strip/
    bridge/
    wobble_bridge/
    ramp/

  interactive/
    crate/
    traffic_cone/
    physics_ball/
    domino_block/
    trampoline/
    mud_puddle/
    ring_gate/
    swing_gate/
    hot_air_balloon/

  facilities/
    color_tunnel/
    color_garage/
    foam_car_wash/
    counting_tower/
    birthday_cake/
    mystery_garage/

  banners/
    ad_billboard/        ← billboard, videotron, totem, shorts_gate, road_decal
    branding_sign/       ← floworkos.com, SUBSCRIBE, FLOW KIDS TV
```

### Contoh `manifest.json` untuk Objek Mati
```json
{
  "id": "triangle",
  "group": "edu_shapes",
  "interaction": "destructible",
  "label": { "id": "Segitiga", "en": "Triangle" },
  "color": "#22c55e",
  "collider": { "type": "box", "halfExtents": [1.2, 1.2, 1.2] },
  "physics": { "mass": 40, "breakable": true },
  "audio": {
    "labelId": "edu/bentuk_id/triangle",
    "labelEn": "edu/bentuk_en/triangle",
    "impact": null
  }
}
```

### Aturan Kunci Isolasi Objek Mati
1. **1 Objek = 1 Folder = 1 `manifest.json`:** mengubah bentuk `oak_tree`, warna default `triangle`, atau desain `ad_billboard` tidak pernah menyentuh objek lain.
2. **Untuk `A–Z` (26) dan `1–20` (20) — Hybrid Anti-Duplikat:** tetap punya **1 folder + `manifest.json` per huruf/angka**, tapi geometri balok dasarnya memakai `_base/model.ts` bersama supaya tidak copy-paste kode 3D sebanyak 46 kali (edit 1 ketebalan balok langsung ikut rapi semua).
3. **Banner & Reklame Bebas Hardcode:** semua papan iklan dan branding (`ad_billboard`, `branding_sign`) wajib punya `manifest.json` sendiri dengan hitbox, zona larangan, dan aturan *Protected Mode* terpusat.
4. **Dihasilkan oleh 1 Registry Otomatis (`scripts/sync-props.mjs`):** sama seperti `src/entities/` dan `src/modes/`, validator menolak ID duplikat atau file audio rusak sebelum aplikasi dijalankan.
