# ROADMAP — Stunt Crash Race & Hardening Video Generator

> **Arsip Selesai:** Seluruh fitur yang telah rampung (E1–E7, 30/30 Scene Plugins, dan Offline Video Generator `VG-1`–`VG-4` untuk 12 mode + pemilih aktor) telah dipindahkan ke [`doc/filtur.md`](./filtur.md).
>
> **Prinsip Arsitektur (`doc/goldenrules.md`):**
> - Nano-modular (`<= 150` baris soft cap / `<= 250` baris hard ceiling per file).
> - Simulasi fisika & timeline murni di `src/sim/` (nol import `three`/DOM/React, wajib unit test `node:test`).
> - Rendering 3D & partikel di `src/engine/`, overlay zero-lag di `src/engine/recordOverlays/`, UI tipis di `src/components/`.
> - Aman untuk anak: drama mesin, api, dan rintangan kendaraan tanpa kekerasan manusia, ditutup cameo penyelamat truk pemadam.

---

## Ringkasan Roadmap Aktif

| ID | Fitur / Deliverable | Area | Status |
|---|---|---|---|
| **CR-1** | **Pure Sim Balapan, Flip, Jatuh & Kerusakan (`src/sim/crashRace/`)** | `src/sim/` | `[x]` Selesai |
| **CR-2** | **Stage 3D Realistis + Partikel Api/Asap/Percikan + Roda Terpental** | `src/engine/` | `[x]` Selesai |
| **CR-3** | **Overlay HUD Balapan & Slow-Mo Zero-Lag (`16:9` & `9:16`)** | `src/engine/recordOverlays/` | `[x]` Selesai |
| **CR-4** | **Plugin Mode ke-28 (`challenge_crash_race`), Live View & MP4 Generator** | `src/modes/`, `src/components/`, `src/engine/videoGen/` | `[x]` Selesai |
| **VG-5** | **Batch Queue & Streaming RAM Video 1080p Panjang (`> 5 menit`)** | `src/engine/videoGen/` | `[ ]` Rencana lanjutan |

---

## Detail Implementasi: Stunt Crash Race (`challenge_crash_race`)

### CR-1 — Pure Sim (`src/sim/crashRace/`)
- **6 Pembalap Sekaligus:** slot 0 selalu kendaraan pilihan user (`heroAssetId` atau acak), slot 1–5 lawan beragam (supercar, SUV, truk, monster truck, tank).
- **3 Gaya Trek Otomatis Berdasarkan 25 Peta:**
  - `mega_ramp` (`mega_ramp`, `gurun_ngarai`, `gunung_berapi`, `gunung`, `udara`) — tanjakan tinggi & lompatan celah jurang.
  - `circuit_chaos` (`sirkuit`, `tanjakan_bola`, `pelabuhan_kontainer`, `padang`, `parade_warna`) — lintasan cepat penuh rintangan & senggolan.
  - `convoy_hazard` (peta kota/salju/hutan/sisanya) — lintasan licin/bergelombang dengan domino crash berantai.
- **Siklus Fisika & Kerusakan Realistis:**
  - Fase: `countdown (3-2-1-GO)` → `racing` → `crash_slowmo (0.35×)` → `finale (Pemenang + Fire Truck OTW)`.
  - Tahap bodi: `intact` → `smoking` (`>= 0.35`) → `burning` (`>= 0.68`) → `exploded` (`>= 1.0`).
  - Lompatan balistik (`vy -= g * dt`), putaran *barrel roll* (`rollRad`, `pitchRad`), deteksi lepasnya roda/puing (`wheelsLost`), dan kamera slow-mo dinamis otomatis saat ada tabrakan besar atau ledakan.

### CR-2 — Stage 3D & Efek Realistis (`src/engine/crashRace3d.ts`, `crashRaceFx.ts`)
- Mega ramp bercahaya dengan garis chevron kuning-hitam, tong merah & batu rintangan, gerbang garis finis *checkered flag*, dan lampu start.
- Pool partikel ringan prosedural (tanpa request jaringan): api oranye aditif, asap hitam mengepul, percikan logam saat bodi bergesekan, kepulan debu hantaman, serta **ban & puing logam yang membal** di lintasan.
- Cameo **`fire_truck`** bersirene merah-biru meluncur masuk saat fase akhir untuk menyelamatkan kendaraan yang terbakar.

### CR-3 — Overlay Zero-Lag (`src/engine/recordOverlays/crashRaceOverlay.ts`)
- Lampu start `3-2-1-GO!`, papan peringkat live (`1–6`), bar kondisi jagoan (`AMAN / BERASAP / TERBAKAR / KO`), badge `SLOW-MO CRASH!` / `BARREL ROLL!` / `TRUK PEMADAM OTW!`, serta banner pemenang finis — tergambar langsung di kanvas agar ikut masuk rekaman & ekspor MP4 `16:9` maupun `9:16`.

### CR-4 — Integrasi Plugin, UI Live & MP4 Offline
- Plugin baru `src/modes/challenge_crash_race/{manifest.json,index.ts}` (auto-sync menjadi 28 mode aktif).
- Tab **Crash Race** di menu **Automatic → Aksi** (`RunPanel`) dilengkapi pemilih **Kendaraan** & **Peta** dan tombol **Mulai Crash Race** yang membuka live preview 3D mandiri (`CrashRaceLiveModal.tsx`).
- Tambah mode ke-13 **`crash_race`** di **Generate Video MP4 Offline** (`src/sim/videoGen/modes.ts` & `src/engine/videoGen/crashRaceDriver.ts`).

---

## VG-5 — Rencana Lanjutan (Setelah Crash Race)
- Antrean generate batch (3–5 video beda map/seed berurutan).
- Penulisan streaming `FileSystemWritableFileStream` untuk menjaga penggunaan RAM tetap rendah pada video 1080p berdurasi panjang (`> 5 menit`).
