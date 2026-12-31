# ROADMAP — Ekspansi Materi Konten YouTube & Shorts

> **Arsip Selesai:** Seluruh fitur yang telah rampung (E1–E7, 30/30 Scene Plugins, Offline Video Generator `VG-1`–`VG-4`, dan **Stunt Crash Race** `CR-1`–`CR-4`) telah dipindahkan ke [`doc/filtur.md`](./filtur.md).
>
> **Prinsip Arsitektur (`doc/goldenrules.md`):**
> - Nano-modular (`<= 150` baris soft cap / `<= 250` baris hard ceiling per file).
> - Simulasi fisika & timeline murni di `src/sim/` (nol import `three`/DOM/React, wajib unit test `node:test`).
> - Maksimalkan aset yang sudah tersedia (51 entitas + `engine.mp3`/`siren.mp3`, 32 prop plugin, 30 scene plugin, 25 peta, Reklame tepi jalan, dan Generator MP4 offline).
> - Aman untuk anak & YouTube Kids: fokus pada aksi mesin, fisika rintangan, penyelamatan, dan edukasi.

---

## Ringkasan Roadmap Aktif

| ID | Ide / Mode Konten | Tipe | Prioritas | Status |
|---|---|---|---|---|
| **CT-1** | **Escape Run — Dikejar Bola / Batu Raksasa** | Aksi & Shorts | Tinggi | `[ ]` Rencana |
| **CT-2** | **Adu Kuat & Tarik Tambang (VS / Turnamen)** | Aksi & Seri | Tinggi | `[ ]` Rencana |
| **CT-3** | **Domino Chain Reaction Ekstrem** | Aksi & ASMR Fisika | Tinggi | `[ ]` Rencana |
| **CT-4** | **Tantangan "Bisa Lewat Nggak?" (Ukuran & Celah Sempit)** | Aksi & Tebak-Tebakan | Sedang | `[ ]` Rencana |
| **CT-5** | **Jembatan Makin Rapuh / Uji Air & Lumpur Ekstrem** | Aksi & Suspense | Sedang | `[ ]` Rencana |
| **CT-6** | **Seri "Tim Penyelamat" (Storytelling 3–6 Menit)** | Cerita Anak | Sedang | `[ ]` Rencana |
| **CT-7** | **Crash Race Edukasi (Tebak Angka / Huruf / Warna)** | Hybrid Aksi + Edu | Tinggi | `[ ]` Rencana |
| **CT-8** | **Factory Konten Otomatis (Hook 2 dtk + Batch MP4)** | Produksi & Skala | Sedang | `[ ]` Rencana |
| **VG-5** | **Batch Queue & Streaming RAM Video 1080p Panjang** | Infrastruktur MP4 | Lanjutan | `[ ]` Rencana |

---

## Detail Rencana Tiap Ide

### CT-1 — Escape Run (Dikejar Bola / Batu Raksasa)
- **Konsep:** 3 kendaraan ngebut di jalur aspal sambil dikejar `physics_ball` / `rock_cluster` raksasa yang menggelinding semakin cepat di belakang; wajib melompati `ramp`, `trampoline`, dan `wobble_bridge` sebelum tergilas.
- **Aset dipakai:** `physics_ball`, `rock_cluster`, `ramp`, `trampoline`, `wobble_bridge`, `barrel_pack`, `ring_gate`, `engine.mp3` + `impact.mp3` + banner iklan tepi jalan.
- **Rencana implementasi:** Pure sim `src/sim/escapeRun/` (jarak boulder mengejar, akselerasi tiap ronde, slow-mo saat mobil tersenggol) → stage 3D & kamera *rear-threat chase* → mode plugin `challenge_escape_run` + driver MP4 offline.

### CT-2 — Adu Kuat & Tarik Tambang (VS / Turnamen)
- **Konsep:** Duel 1v1 adu dorong / tarik tambang di atas jembatan aspal (`monster_truck` vs `dump_truck` vs `tank_abrams` vs `supercar_svj` dsb.), lengkap dengan mode **Turnamen Gugur** (8 besar → Semi → Final).
- **Aset dipakai:** 21 kendaraan & 5 tank (`tank_abrams`, `tank_leopard`, `tank_t90`, `tank_merkava`, `tank_mini`), `bridge`, efek percikan ban/asap/api, `cheer_01.wav`, banner sponsor di tepi arena.
- **Rencana implementasi:** Pure sim `src/sim/tugOfWar/` (gaya dorong/tarik berbasis bobot & torsi, slip ban, ledakan mesin saat kalah, bagan turnamen otomatis) → tali/bumper *clash* 3D + bar kekuatan tarik → mode plugin + driver MP4.

### CT-3 — Domino Chain Reaction Ekstrem
- **Konsep:** Barisan 40–80 `domino_block` raksasa warna-warni berkelok di atas lantai aspal, diakhiri tumpukan `barrel_pack`, `crate`, dan `letter_block` / `number_block`. Satu dorongan kendaraan jagoan memicu reaksi berantai panjang + ledakan klimaks!
- **Aset dipakai:** `domino_block`, `barrel_pack`, `crate`, `physics_ball`, `ramp`, `shape_block`, efek partikel api/asap/konfeti.
- **Rencana implementasi:** Pure sim `src/sim/dominoChain/` (jalur kurva S/spiral/zig-zag, propagasi tumbang deterministik, kamera *dynamic follow wave*) → stage `InstancedMesh`/group ringan → mode plugin + driver MP4.

### CT-4 — Tantangan "Bisa Lewat Nggak?" (Celah Sempit & Gate)
- **Konsep:** Kendaraan berurutan dari kecil ke raksasa (`tank_mini` → `supercar_svj` → `pickup_raptor` → `suv_g63` → `monster_truck` → `city_bus`) melewati `size_gate`, `swing_gate`, dan celah `barrier` yang makin menyempit. Yang muat lolos sorak; yang nyangkut mental/terbalik slow-mo!
- **Aset dipakai:** `size_gate`, `swing_gate`, `barrier`, `traffic_cone`, kendaraan berbagai ukuran `Box3`, audio sukses/gagal/impact.
- **Rencana implementasi:** Gunakan ukuran `Box3` asli setiap rig kendaraan untuk menentukan muat vs nabrak → overlay checklist ✅/❌ per kendaraan → mode plugin + driver MP4.

### CT-5 — Jembatan Makin Rapuh / Uji Air & Lumpur Ekstrem
- **Konsep:** Kendaraan melintasi jembatan panjang bersegmen (`bridge` / `wobble_bridge`) di atas air dalam atau `mud_puddle` ekstrem di peta air/gunung berapi. Papan jembatan retak/jatuh setelah dilewati, menciptakan ketegangan sampai finis; yang tercebur langsung diselamatkan.
- **Aset dipakai:** `bridge`, `wobble_bridge`, `mud_puddle`, `foam_car_wash`, peta `laut`, `pesisir`, `gunung_berapi`, `teluk_aurora`.
- **Rencana implementasi:** Pure sim ketahanan segmen jembatan + state lumpur/splash → transisi akhir ke `foam_car_wash` bila kendaraan kotor berhasil lolos.

### CT-6 — Seri "Tim Penyelamat" (Storytelling 3–6 Menit)
- **Konsep:** Episode cerita 3 babak otomatis:
  1. Kecelakaan & kebakaran ringan di lintasan Crash Race.
  2. `fire_truck` (padamkan api dengan semprotan air), `ambulance`, dan `police_car` datang mengamankan jalur.
  3. Kendaraan yang rusak/kotor dibawa masuk ke `foam_car_wash` sampai bersih berkilau.
- **Aset dipakai:** `fire_truck`, `ambulance`, `police_car`, `foam_car_wash`, `RealisticFx` semprotan air/busa/asap, siren `.mp3` asli masing-masing kendaraan.
- **Rencana implementasi:** State-machine 3 babak yang merangkai segmen Crash Race → Rescue → Car Wash menjadi satu alur mulus berdurasi panjang (cocok YouTube Long-Form).

### CT-7 — Crash Race Edukasi (Tebak Angka / Huruf / Warna)
- **Konsep:** Varian Crash Race dengan 3 gerbang jawaban (`letter_block`, `number_block`, `shape_block`, atau `color_tunnel`). Mobil yang menabrak jawaban benar mendapat **Turbo Boost**; yang salah menghantam `barrel_pack` dan terbalik *slow-mo*.
- **Aset dipakai:** `letter_block` (A–Z), `number_block` (1–20), `shape_block` (10 bentuk), `color_tunnel`, audio Neural TTS `public/sfx/edu/` (`id` & `en`).
- **Rencana implementasi:** Integrasi bank soal kuis & audio `public/sfx/edu/` ke `src/sim/crashRace/` sebagai mode sub-preset (`crash_edu_race`) agar tetap ringan dan mudah dipelihara.

### CT-8 — Factory Konten Otomatis (Hook 2 Detik + Batch Preset)
- **Konsep:** Optimasi retensi YouTube & Shorts untuk semua mode otomatis:
  - **Hook Otomatis 2 Detik Pertama:** Sisipkan kilas balik momen klimaks (*slow-mo* hampir terbalik / ledakan) + banner besar *"SIAPA YANG SELAMAT?"* sebelum hitung mundur `3-2-1`.
  - **Template Seri Sekali Klik:** Pilih 1 mode → otomatis hasilkan daftar 5–10 kombinasi unik (beda kendaraan hero, lawan, dan peta dari 25 map).
- **Rencana implementasi:** Tambah opsi `includeHook` di overlay & `VideoGenConfig` serta tombol generator seri di panel `VideoGen`.

### VG-5 — Batch Queue & Streaming RAM Video 1080p Panjang
- Antrean generate batch (3–10 video beda map/karakter/seed berurutan) langsung terunduh otomatis.
- Penulisan streaming `FileSystemWritableFileStream` untuk menjaga penggunaan RAM tetap rendah pada video 1080p berdurasi panjang (`> 5 menit`), aman dipakai di Cloudflare Pages.
