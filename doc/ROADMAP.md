# ROADMAP — Mode Edukasi Tersisa

> **Prinsip Arsitektur (`doc/goldenrules.md`):**
> - **Nano-Modular Plug & Play:** Setiap mode tinggal di folder terisolasi `src/modes/<id>/` (`manifest.json` + `index.ts`) dan diregistrasi lewat `registry.generated.ts`.
> - **Deny-by-Default JSON Manifest:** Seluruh kebijakan dunia, audio (`engine`, `siren`, `movementStep`, `eduQuiz`, `worldSfx`, `vocalReaction`), kamera, dan HUD wajib bersumber tunggal dari `manifest.json` lewat `getModeProfile()` / `resolveActiveModeProfile()`.
> - **Pemisahan Keras:** Logika murni & timeline di `src/sim/` (nol import `three`/DOM/React, wajib unit test `node:test`), rendering/audio di `src/engine/`, UI tipis di `src/components/`.
> - **Batas Ukuran Modul:** Soft cap `<= 150` baris, hard ceiling `<= 250` baris (1 file = 1 fungsi jelas).
> - **Spatial Audio & Praise Spesifik:** Audio dunia/kendaraan memakai `src/sim/spatialAudio.ts`, dan ucapan pujian menyebut objek yang ditemukan/ditebak secara spesifik.

> Seluruh mode yang sudah selesai dan terintegrasi (`E1`, `E2`, `E3`, `E4`, serta `E5`/`E6`/`E8` terpadu di **Auto A→Z** & **Shape Tour**) telah dipindahkan ke [`doc/filtur.md`](./filtur.md).

---

## Ringkasan Sisa Roadmap

| ID | Nama Mode | Tipe | Status |
|---|---|---|---|
| **E7** | **Tebak Bayangan 3D (`edu_shadow_quiz`)** | Mode baru | `[x]` Selesai |

---

## Detail Fitur Tersisa

### E7 — Tebak Bayangan 3D (`edu_shadow_quiz`)
- **Konsep:** Panggung lampu sorot menampilkan siluet hitam 3D (kendaraan/hewan/karakter) yang berputar perlahan selama hitung mundur 3-2-1. Setelah waktu habis, lampu menyala membuka model 3D asli lengkap dengan warna dan suaranya.
- **Komponen Utama:**
  - [x] Pure ronde & kandidat siluet (`src/sim/shadowQuiz/`) anti-duplikat.
  - [x] Shader/material siluet hitam solid di atas panggung terang terisolasi di elevasi studio (kontras tinggi untuk layar HP 9:16).
  - [x] Audio hitung mundur, reveal fanfare, suara asli objek (sirine/mesin/hewan), dan pujian spesifik.
  - [x] Unit test `node:test` (`src/sim/shadowQuiz/shadowQuiz.test.ts`).

---

## Checklist Verifikasi per Mode (Wajib Sebelum `[x]`)

- [x] Manifest `src/modes/<id>/manifest.json` lolos sync `registry.generated.ts` & tidak melanggar aturan `goldenrules.md`.
- [x] File baru/diubah mematuhi batas `<= 150` baris soft cap / `<= 250` baris hard ceiling.
- [x] Unit test `node:test` di `src/sim/` lulus 100%.
- [x] `compile_applet` bersih tanpa error baru.
- [x] Verifikasi visual di browser nyata (16:9 & 9:16, objek utama terlihat & ter-zoom, 0 console error).
