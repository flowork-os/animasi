# ROADMAP — Rebuild Mode Edukasi & 6 Mode Edukasi Baru

> **Prinsip Arsitektur (`doc/goldenrules.md`):**
> - **Nano-Modular Plug & Play:** Setiap mode tinggal di folder terisolasi `src/modes/<id>/` (`manifest.json` + `index.ts`) dan diregistrasi lewat `registry.generated.ts`.
> - **Deny-by-Default JSON Manifest:** Seluruh kebijakan dunia, audio (`engine`, `siren`, `movementStep`, `eduQuiz`, `worldSfx`, `vocalReaction`), kamera, dan HUD wajib bersumber tunggal dari `manifest.json` lewat `getModeProfile()` / `resolveActiveModeProfile()`.
> - **Pemisahan Keras:** Logika murni & timeline di `src/sim/` (nol import `three`/DOM/React, wajib unit test `node:test`), rendering/audio di `src/engine/`, UI tipis di `src/components/`.
> - **Batas Ukuran Modul:** Soft cap `<= 150` baris, hard ceiling `<= 250` baris (1 file = 1 fungsi jelas).
> - **Spatial Audio & Praise Spesifik:** Audio dunia/kendaraan memakai `src/sim/spatialAudio.ts`, dan ucapan pujian menyebut objek yang ditemukan/ditebak secara spesifik.

---

## Ringkasan Daftar Mode di Roadmap

| ID | Nama Mode | Tipe | Status |
|---|---|---|---|
| **E1** | **Tebak Suara! (`edu_guess_sound`)** | Rebuild dari awal | `[x]` Selesai |
| **E2** | **Belajar Warna (`edu_colors`)** | Rebuild dari awal | `[x]` Selesai |
| **E3** | **Parkir Sesuai Bentuk / Warna / Fungsi (`edu_garage_match`)** | Mode baru | `[x]` Selesai |
| **E4** | **Konvoi / Kereta Rakit Angka & Huruf (`edu_convoy_order`)** | Mode baru | `[x]` Selesai |
| **E5** | **Cuci Mobil & Perawatan (`edu_car_wash_story`)** | Mode baru | `[ ]` Belum mulai |
| **E6** | **Hitung & Bangun Jembatan (`edu_bridge_count`)** | Mode baru | `[ ]` Belum mulai |
| **E7** | **Tebak Bayangan 3D (`edu_shadow_quiz`)** | Mode baru | `[ ]` Belum mulai |
| **E8** | **Susun Pola / Pattern Train (`edu_pattern_train`)** | Mode baru | `[ ]` Belum mulai |

---

## Bagian A — Rebuild Mode Lama dari Awal

### E1 — Tebak Suara! (`edu_guess_sound`)
- **Konsep:** Kuis audio terisolasi dengan panggung garasi misteri. Pintu garasi tertutup, audio asli kendaraan/sirine/hewan & suara misteri blackbox diputar, hitung mundur 3-2-1 di tengah layar, lalu pintu terbuka membuka model 3D aslinya dengan sorot lampu & pujian spesifik.
- **Ruang Lingkup:**
  - [x] Manifest terisolasi (`backgroundMovers: 'hide'`, `autoTraffic: false`, `vocalReaction: false`) dengan audio host aktif (`eduQuiz`, `engine`, `siren`, `movementStep`, `worldSfx: true`).
  - [x] Pure state machine ronde (`src/sim/eduPhaseMachine.ts` & `src/sim/eduModes/guessSound.ts`) dengan durasi santai & easing smoothstep realistis.
  - [x] Stage 3D garasi misteri bersih dengan gerak belok Bezier halus, suspense pitch/roll, kamera wide aman 9:16 Shorts, pilihan **LIKE / SHARE / COMMENT**, & countdown tengah.
  - [x] Pool audio asli kendaraan/hewan + suara misteri blackbox (`playBlackboxMysterySound`) + pujian spesifik (*"Hebat! Ini suara <objek>!"*).
  - [x] Unit test `node:test` (`guessSoundFlow.test.ts` & `modeVisibilityAndPraise.test.ts`) lulus 100%, terverifikasi di browser tanpa console error.

### E2 — Belajar Warna (`edu_colors`)
- **Konsep:** Kendaraan melaju melewati terowongan cat/pos warna modern yang mengubah warna bodi 3D secara dramatis (efek semprot/busa + kilau) lalu menyebut warna + nama kendaraan (ID/EN).
- **Ruang Lingkup:**
  - [x] Desain ulang alur `edu_colors` bersih dari awal dengan manifest JSON (`backgroundMovers: 'hide'`, `autoTraffic: false`, `engine: true`, `siren: true`, `movementStep: true`, `carWashTriggers: true`).
  - [x] Pure sim katalog & rute tur penuh peta (`src/sim/colorMode/`): terowongan menyebar di semua kuadran peta dengan lintasan lengkung Hermite halus, tanpa pengulangan warna berurutan, & timeline `APPROACH → SPRAY → SHOWCASE → EXIT`.
  - [x] Terowongan cat 3D berwarna sesuai target (`src/engine/colorTunnel3d.ts`, `archBuilder.ts`, `roadAndAdBuilder.ts`): jalan pita lengkung mulus, seluruh bodi terowongan berwarna cerah (bukan hitam), **reklame billboard double-sided di atas setiap terowongan** (terhubung ke sistem reklame aktif dengan fallback `ADVERTISE HERE · ads@floworkos.com`), partikel semprot, & transformasi cat bodi kendaraan penuh mengikuti warna terowongan.
  - [x] Suara warna + kendaraan sesuai jenis aktor (`playPaintSpraySound` + `playPaintColorVoice` + sirine kendaraan darurat) dengan dukungan ID/EN.
  - [x] Unit test `node:test` (`colorMode.test.ts` + suite regresi 21/21 lulus), `compile_applet` sukses, dan verifikasi visual browser 16:9 & 9:16 tanpa console error.

---

## Bagian B — 6 Mode Edukasi Baru

### E3 — Parkir Sesuai Bentuk / Warna / Fungsi (`edu_garage_match`)
- **Konsep:** Kendaraan otomatis diarahkan ke beberapa bay/garasi bernomor, berwarna, atau berikon fungsi (Polisi → Kantor Polisi, Ambulans → Rumah Sakit, Truk → Gudang). Salah masuk → mental ringan + klakson; benar → parkir mulus, konfeti, dan pujian spesifik.
- **Komponen Utama:**
  - [x] Pure matcher & ronde (`src/sim/garageMatch/`) untuk 3 sub-tema: Warna, Ukuran/Bentuk, Fungsi Kendaraan (+ Campur), state machine `INTRO → APPROACH_WRONG → BOUNCE → APPROACH_RIGHT → PARK → DONE`.
  - [x] Stage 3D deretan 3 bay/garasi (`src/engine/garageMatch/bayBuilder.ts`, `src/engine/garageMatch3d.ts`) dengan pintu otomatis, papan ikon jelas tanpa Z-fighting, reklame billboard double-sided di atas garasi, dan framing kamera aman 16:9 & 9:16.
  - [x] Audio mesin/sirine sesuai kendaraan, boing + klakson saat mental salah, chime + konfeti + pujian spesifik (*"Hebat! Ambulans parkir di Rumah Sakit!"*) dalam ID/EN.
  - [x] Unit test `node:test` (`garageMatch.test.ts`, 25/25 lulus bersama suite regresi), `compile_applet` sukses, dan verifikasi visual browser 16:9 & 9:16 tanpa console error.

### E4 — Konvoi / Kereta Rakit Angka & Huruf (`edu_convoy_order`)
- **Konsep:** Objek utama menjelajahi peta secara acak (tanpa jalur tetap) mengumpulkan balok berurutan (`1→2→3…`, `A→B→C…`, atau **Kustom Kata multi-ronde** dipisahkan koma seperti `jeruk,angur,durian`). Setiap balok menempel di belakang mengikuti jejak asli dan beberapa titik melewati gerbang **Reklame** tembus.
- **Komponen Utama:**
  - [x] Pure free-roam steering, live breadcrumb trail follower, dan pembersih koridor pandang (`src/sim/convoyOrder/`) untuk posisi & rotasi setiap gerbong anti-patah.
  - [x] Pemilihan target berurutan (`1–10`, `1–20`, `A–Z`, atau `Kustom Kata` multi-ronde dengan koma) + beberapa gerbang **Reklame** tembus di checkpoint dan garis akhir.
  - [x] Audio langkah/mesin/sirine sesuai objek utama + penyebutan angka/huruf saat tersambung (`'tts-only'` + `allowEvenIfNoTts: true` untuk narasi & pujian).
  - [x] Unit test `node:test` (`convoyOrder.test.ts`), `compile_applet` sukses, dan verifikasi visual browser 16:9 tanpa console error (bebas blok Edu acak, koridor bersih, gerbang Reklame terbaca jelas).

### E5 — Cuci Mobil & Perawatan (`edu_car_wash_story`)
- **Konsep:** Kendaraan memulai kondisi kotor/berlumpur atau berasap ringan, lalu otomatis melewati 3 pos: **Semprot Air → Sabun Busa → Bilas & Kinclong**, sambil mengenalkan pasangan kata sederhana (*kotor/bersih, basah/kering, rusak/sehat*).
- **Komponen Utama:**
  - [ ] Pure 3-stage state machine (`src/sim/carWashStory/`) dengan progres kotoran/busa/kilau (`0..1`).
  - [ ] Rig 3 pos cuci 3D modular (semprotan air, busa gelembung, pengering/kilau).
  - [ ] Audio semprotan air, busa, mesin/sirine kendaraan, dan narasi tiap pos (ID/EN).
  - [ ] Unit test `node:test`.

### E6 — Hitung & Bangun Jembatan (`edu_bridge_count`)
- **Konsep:** Di depan jurang/sungai, jembatan terputus dan butuh sejumlah balok (misal `5` balok). Tiap balok jatuh terpasang berbunyi *"Satu, Dua, Tiga…"*; begitu lengkap, palang terbuka dan kendaraan/karakter melaju menyeberang.
- **Komponen Utama:**
  - [ ] Pure bridge counter & physics drop timeline (`src/sim/bridgeCount/`).
  - [ ] Stage jembatan 3D modular (slot kosong berkedip, animasi balok jatuh dengan pantulan, palang buka otomatis).
  - [ ] Audio hitungan 1–20 (`edu/angka_id` / `edu/angka_en`) + mesin/sirine saat menyeberang.
  - [ ] Unit test `node:test`.

### E7 — Tebak Bayangan 3D (`edu_shadow_quiz`)
- **Konsep:** Panggung lampu sorot menampilkan siluet hitam 3D (kendaraan/hewan/karakter) yang berputar perlahan selama hitung mundur 3-2-1. Setelah waktu habis, lampu menyala membuka model 3D asli lengkap dengan warna dan suaranya.
- **Komponen Utama:**
  - [ ] Pure ronde & kandidat siluet (`src/sim/shadowQuiz/`) anti-duplikat.
  - [ ] Shader/material siluet hitam solid di atas panggung terang (kontras tinggi untuk layar HP 9:16).
  - [ ] Audio hitung mundur, reveal fanfare, suara asli objek (sirine/mesin/hewan), dan pujian spesifik.
  - [ ] Unit test `node:test`.

### E8 — Susun Pola / Pattern Train (`edu_pattern_train`)
- **Konsep:** Deretan objek di lintasan membentuk pola berulang (misal: *Merah – Biru – Merah – [?]*, *Bintang – Bola – Bintang – [?]*, atau *Sapi – Kuda – Sapi – [?]*). Di ujung lintasan ada 2–3 gerbang jawaban; objek utama menabrak gerbang yang tepat.
- **Komponen Utama:**
  - [ ] Pure generator pola (`src/sim/patternTrain/`): `ABAB`, `AABB`, `ABC` untuk warna, bentuk, dan hewan.
  - [ ] Render lintasan pola & gerbang jawaban 3D dengan highlight jelas + efek konfeti/mental.
  - [ ] Audio pembacaan pola + pujian spesifik (*"Hebat! Jawabannya Biru!"*).
  - [ ] Unit test `node:test`.

---

## Urutan Eksekusi yang Disarankan

1. **Fase 1 (Rebuild Fondasi):** `E1` (*Tebak Suara!*) dan `E2` (*Belajar Warna*) — bersihkan jalur lama & bangun ulang dengan arsitektur manifest JSON + spatial audio baru.
2. **Fase 2 (Quick Win Visual & Shorts):** `E7` (*Tebak Bayangan 3D*) dan `E3` (*Parkir Sesuai Bentuk/Warna/Fungsi*) — memanfaatkan panggung & aset yang sudah ada dengan hook Shorts sangat kuat.
3. **Fase 3 (Mekanik Interaktif Berurutan):** `E6` (*Hitung & Bangun Jembatan*) dan `E8` (*Susun Pola*).
4. **Fase 4 (Cerita & Rangkaian Kompleks):** `E5` (*Cuci Mobil & Perawatan*) dan `E4` (*Konvoi Rakit Angka & Huruf*).

---

## Checklist Verifikasi per Mode (Wajib Sebelum `[x]`)

- [ ] Manifest `src/modes/<id>/manifest.json` lolos sync `registry.generated.ts` & tidak melanggar aturan `goldenrules.md`.
- [ ] File baru/diubah mematuhi batas `<= 150` baris soft cap / `<= 250` baris hard ceiling.
- [ ] Unit test `node:test` di `src/sim/` lulus 100%.
- [ ] `compile_applet` + `lint_applet` bersih tanpa error baru.
- [ ] Verifikasi visual di browser nyata (16:9 & 9:16, objek utama terlihat & ter-zoom, 0 console error).
