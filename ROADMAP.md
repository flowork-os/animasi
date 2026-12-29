# FLOW-ANIMATION — Roadmap Baru (Migrasi Audio Hybrid Pengganti TTS)

Tujuan utama: mengganti suara edukasi statis yang selama ini memakai TTS browser (`window.speechSynthesis`) menjadi **file audio asli** di `public/sfx/edu/` agar **100% ikut terekam** ke video Shorts (`9:16`) dan YouTube (`16:9`) lewat Web Audio `MediaRecorder`, **tanpa** kehilangan fleksibilitas TTS untuk teks dinamis.

> Daftar lengkap semua titik TTS, teks per bahasa, dan folder target ada di [`TTS_VOICE_LIST.md`](./TTS_VOICE_LIST.md).
> *(Isi `ROADMAP.md` lama telah dipindahkan ke `filtur.md` bagian 14E.)*

---

## Arsitektur Inti: Hybrid Audio (Modular + Stitching + Pengecualian TTS)

- **Audio File Dulu (100% Terekam):** Semua suara statis diputar dari `public/sfx/edu/` lewat `AudioBufferSourceNode` → `limiter` → `recordDest`.
- **Rangkai Klip Pendek (Audio Stitching):** Kombinasi kalimat tidak dibuat 1 file per kombinasi, melainkan dirangkai berurutan dengan jeda ±80–120 ms.
- **TTS Khusus Pengecualian (Dinamis):** Hanya dipakai untuk input bebas pengguna yang tidak mungkin di-cache penuh sebagai file statis.
- **Gampang Dikembangkan:** Satu katalog sumber data tunggal (`eduVoiceCatalog`) → menambah bahasa, kendaraan, hewan, atau bentuk baru cukup tambah 1 baris data.

---

## Fase 1 — Fondasi Katalog & Audio Stitching

- [x] **Buat Katalog Sumber Data Tunggal (`src/sim/eduVoiceCatalog.ts`):**
  - Simpan definisi semua klip suara statis: `folder`, `lang` (`en`/`id`, siap diperluas ke `es`/`de`/`fr`/`pt`), `text`, gaya vokal, dan `mode` (`clip` | `hybrid` | `tts-only`).
  - Pisahkan dengan tegas antara suara **wajib file audio** vs **pengecualian TTS**.
- [x] **Perluas Struktur Folder Standar di `src/sim/sfxLibrary.ts` (`ALL_SFX_FOLDERS`) & `scripts/sync-sfx.mjs`:**
  - Tambah folder modular untuk audio stitching:
    - `edu/kendaraan_en/<assetId>` & `edu/kendaraan_id/<assetId>` (19 tipe kendaraan/karakter)
    - `edu/frasa_en/<key>` & `edu/frasa_id/<key>` (frasa sambung kuis, garasi, rescue 3 babak)
    - `edu/ultah_generik_en` & `edu/ultah_generik_id` (ucapan ultah tanpa nama untuk mode *hybrid*)
  - Pastikan folder yang sudah terdaftar terpakai penuh: `huruf_*`, `phonics_en`, `angka_*`, `bentuk_*`, `warna_*`, `hewan`, `pujian_*`, `cta_short_*`, `ultah_*`.
- [x] **Tambah Helper Terpusat di `src/engine/audio.ts`:**
  - `playEduCue(folderCandidates, opts)` — cek file audio dulu; fallback TTS hanya jika diizinkan.
  - `playEduSequence(steps, { gapMs })` — memutar potongan klip berurutan (audio stitching) via Web Audio agar mulus dan masuk rekaman.
  - Dukungan mengganti file `.wav`/`.mp3` secara bebas di folder (suara AI atau rekaman manusia asli) tanpa ubah kode.

---

## Fase 2 — Sambungkan Semua Titik Suara & Rangkaian Klip

- [x] **Angka `1–20`:** Arahkan tabrak `number_block` (`SimulatorViewport.tsx`) dan **Counting Physics Drop** (`SimulatorViewport.tsx`) ke `playNumberVoice()` (bukan langsung ke `playGlobalSpeech`).
- [x] **Bentuk (`Shape`):** Kirim bahasa aktif (`en`/`id`) ke semua panggilan `playShapeVoice()` (`SimulatorViewport.tsx`).
- [x] **Color Tunnel & Live Focus Card (Stitching):**
  - Rangkai `[warna]` + `[kendaraan]` → dari 152 kombinasi cukup **27 file** (`8 warna + 19 kendaraan`) per bahasa.
  - *Contoh EN:* `edu/warna_en/blue` + `edu/kendaraan_en/dump_truck` → *"Blue Dump Truck!"*
  - *Contoh ID:* `edu/kendaraan_id/dump_truck` + `edu/warna_id/blue` → *"Truk Dump Biru!"*
- [x] **Color Sorting Garage (Stitching):**
  - Rangkai `[warna]` + `[frasa sambung: "goes to the garage!" / "masuk ke garasi!"]`.
- [x] **Kuis "Find It!" (Stitching):**
  - Soal: `[frasa pembuka: "Find letter" / "Find number" / "Where is the" / "Find the"]` + klip target (`huruf` / `angka` / `bentuk` / `hewan`) yang sudah ada.
  - Jawaban benar: sambungkan ke `edu/pujian_en` & `edu/pujian_id`.
- [x] **Mini-Story 3 Babak (*Rescue Mode*):**
  - Sambungkan 3 kalimat babak ke `edu/frasa_{en,id}/rescue_1..3`.
- [x] **CTA Akhir Pesta Ulang Tahun:**
  - Sambungkan ke `edu/cta_short_en` & `edu/cta_short_id`.

---

## Fase 3 — Aturan Pengecualian TTS (Tetap Dinamis)

- [x] **Kata Lengkap Selesai Dieja (Mode Baca/Eja — `SimulatorViewport.tsx`):**
  - Huruf per huruf (`A`, `B`, `C`, ...) **prioritas file audio** (`edu/huruf_{en,id}/<A-Z>`).
  - Kata utuh di akhir (mis. *"ARKA!"*, *"BUDI!"*) **tetap pakai TTS** karena input bebas (`mode: 'tts-only'`).
- [x] **Ucapan Ulang Tahun Kustom (`App.tsx`):**
  - Mode **Hybrid**: putar file audio lagu + ucapan *"Happy Birthday!" / "Selamat Ulang Tahun!"* (`edu/ultah_generik_*`) bila tersedia, fallback TTS untuk nama kustom saat diizinkan.
- [x] **Toggle "Rekam Aman (No-TTS)" (`Modals.tsx`, `audio.ts`):**
  - Saat aktif, matikan fallback TTS & hindari ducking musik panjang untuk suara yang memang tidak terekam di `MediaRecorder`, sehingga audio video Shorts tetap bersih.

---

## Fase 4 — Generator File Audio Otomatis (`scripts/generate-sfx-ai.mjs`)

- [x] **Baca Langsung dari `eduVoiceCatalog`:**
  - Tidak perlu duplikasi teks di dalam script generator.
- [x] **Flag Batching & Bahasa (Bisa Dicicil):**
  - Mendukung `--mode=aksi|edu|all`, `--group=huruf,phonics,angka,bentuk,warna,kendaraan,hewan,frasa,pujian,cta,ultah`, `--lang=en,id`, dan `--dry-run`.
- [x] **Idempotent & Auto-Sync:**
  - Otomatis **skip file yang sudah ada** agar hemat kuota/waktu, dan jalankan `syncSfx()` di akhir agar `public/sfx/manifest.json` selalu terbaru.
- [x] **Generate File Batch Aktual ke `public/sfx/edu/`** *(selesai menggunakan **Microsoft Edge Neural TTS gratis** via `scripts/generate-sfx-free.mjs` — `en-US-AnaNeural` & `id-ID-GadisNeural`, di-trim & dinormalisasi dengan `ffmpeg`)*:
  1. `huruf` (`A–Z`, EN & ID) + `angka` (`1–20`, EN & ID) + `pujian` + `cta` — **selesai**
  2. `bentuk` (10 bentuk, EN & ID) + `hewan` (4 hewan, EN & ID) + `phonics` (`A–Z`, EN) — **selesai**
  3. `warna` (8 warna, EN & ID) + `kendaraan` (19 tipe, EN & ID) — **selesai**
  4. `frasa` (pembuka kuis, garasi, rescue 3 babak, ultah generik) — **selesai**
  5. *(Opsional)* Bahasa tambahan: `es`, `de`, `fr`, `pt`

---

## Fase 5 — Verifikasi & Kontrol Kualitas

- [x] Unit test (`node:test`) untuk `eduVoiceCatalog`, resolver urutan *stitching* (warna + kendaraan, kuis, garasi), dan aturan pengecualian TTS / mode Rekam Aman (`src/sim/eduVoiceCatalog.test.ts`).
- [ ] Uji rekam video Shorts (`9:16`) dan YouTube (`16:9`) secara manual di studio untuk mengecek keseimbangan volume & jeda *stitching*.
- [x] Perbarui `TTS_VOICE_LIST.md` & `filtur.md` setelah 222 file audio edukasi selesai diisi.
