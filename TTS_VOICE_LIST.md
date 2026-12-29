# Daftar Suara yang Masih Menggunakan TTS (`window.speechSynthesis`)

Dokumen ini mencatat **semua suara** di aplikasi **FLOW-ANIMATION** yang saat ini masih memakai TTS browser (`speakEdu` dan `playGlobalSpeech` di `src/engine/audio.ts`).

> **Status `public/sfx/` saat ini (TERBARU):**
> Tersedia **235 file audio** di **223 folder** (`13` file WAV aksi + **`222` file MP3 Neural TTS gratis** di `public/sfx/edu/` untuk EN & ID, dibuat otomatis lewat `scripts/generate-sfx-free.mjs`).
> **Yang masih sengaja memakai TTS browser (pengecualian dinamis):**
> - **Kata lengkap selesai dieja** di Mode Baca/Eja (`playWordVoice`, `mode: 'tts-only'`).
> - **Ucapan ulang tahun dengan nama kustom** jika tidak memakai klip generik (`edu/ultah_generik_{en,id}` sudah tersedia sebagai *hybrid*).
> - Bahasa tambahan non-EN/ID (`es`, `de`, `fr`, `pt`) bila dipilih.
> Saat **Mode Tempur (`battleSettings.active`)** atau **Rekam Aman (`safeRecordNoTts`)** menyala, seluruh TTS dimatikan via `audioEngine`.

---

## Ringkasan Status

| # | Fitur / Suara | Fungsi Audio | Cek Folder SFX? | Lokasi Pemicu | Status |
|---|---|---|---|---|---|
| 1 | Huruf A–Z (tabrak / eja / tembak) | `playLetterVoice` | Ya (`edu/huruf_{id,en}/<A-Z>`) | `SimulatorViewport.tsx:5082, 5762, 5787` | Fallback ke TTS (folder kosong) |
| 2 | Phonics A–Z (`A is for Apple!`) | `playPhonicsVoice` | Ya (`edu/phonics_en/<A-Z>`) | `SimulatorViewport.tsx:5080` | Fallback ke TTS (folder kosong) |
| 3 | Bentuk / Shape | `playShapeVoice` | Ya (`edu/bentuk_{id,en}/<shape>`) | `SimulatorViewport.tsx:5093, 5096, 6105, 9528` | Fallback ke TTS (folder kosong) |
| 4 | Hewan Edukasi | `playAnimalVoice` | Ya (`edu/hewan/<assetId>`) | `SimulatorViewport.tsx:6138, 9563` | Fallback ke TTS (folder kosong) |
| 5 | Angka 1–20 (`number_block`) | `playGlobalSpeech` | **Tidak** *(fungsi `playNumberVoice` tidak dipanggil)* | `SimulatorViewport.tsx:5089` | Selalu TTS |
| 6 | Counting Physics Drop (1→20) | `playGlobalSpeech` | **Tidak** | `SimulatorViewport.tsx:11640` | Selalu TTS |
| 7 | Color Tunnel / Cuci Mobil Ganti Warna | `playGlobalSpeech` | **Tidak** | `SimulatorViewport.tsx:5140` | Selalu TTS |
| 8 | Color Sorting Garage (Sortir Warna) | `playGlobalSpeech` | **Tidak** | `SimulatorViewport.tsx:5172` | Selalu TTS |
| 9 | Kata Lengkap Selesai Dieja (Spelling) | `playWordVoice` | **Tidak** (selalu panggil `speakEdu`) | `SimulatorViewport.tsx:5829` | Selalu TTS |
| 10 | CTA Akhir Ulang Tahun | `playGlobalSpeech` | **Tidak** | `SimulatorViewport.tsx:5826` | Selalu TTS |
| 11 | Mini-Story 3 Babak / Rescue Mode | `playGlobalSpeech` | **Tidak** | `SimulatorViewport.tsx:11700` | Selalu TTS |
| 12 | Live Focus Card (Warna + Kendaraan) | `playPhraseVoice` | **Tidak** | `App.tsx:1176` | Selalu TTS |
| 13 | Kuis "Find It!" — Soal Target Baru | `playPhraseVoice` | **Tidak** | `App.tsx:2109` | Selalu TTS |
| 14 | Kuis "Find It!" — Pujian Benar | `playPhraseVoice` | **Tidak** | `App.tsx:2142` | Selalu TTS |
| 15 | Ucapan Ulang Tahun (Banner) | `playGlobalSpeech` | **Tidak** | `App.tsx:4628, 4647, 4656` | Selalu TTS |

---

## Detail Lengkap & Daftar Teks yang Diucapkan

### A. Sudah Punya Cek Folder SFX (Tinggal Isi File ke `public/sfx/`)

#### 1. Huruf A–Z
- **Trigger:** Tabrak `letter_block`, huruf ditembak Bazoka di mode eja, huruf ditabrak di mode eja.
- **Folder Target:**
  - `public/sfx/edu/huruf_en/A` … `Z` (26 folder)
  - `public/sfx/edu/huruf_id/A` … `Z` (26 folder)
- **Teks TTS saat ini:** `A`, `B`, `C`, …, `Z` (`en` / `id`).

#### 2. Phonics A–Z (EN)
- **Trigger:** Tabrak `letter_block` saat `phonicsMode` aktif (`src/engine/SimulatorViewport.tsx:5080`).
- **Folder Target:** `public/sfx/edu/phonics_en/A` … `Z` (26 folder; fallback otomatis ke `edu/huruf_en/<A-Z>` lalu TTS).
- **Daftar Kalimat (`src/sim/studioPro.ts`):**
  - `A` → `"A is for Apple!"`
  - `B` → `"B is for Bus!"`
  - `C` → `"C is for Car!"`
  - `D` → `"D is for Dog!"`
  - `E` → `"E is for Elephant!"`
  - `F` → `"F is for Fire Truck!"`
  - `G` → `"G is for Giraffe!"`
  - `H` → `"H is for Helicopter!"`
  - `I` → `"I is for Ice Cream!"`
  - `J` → `"J is for Jet!"`
  - `K` → `"K is for Kite!"`
  - `L` → `"L is for Lion!"`
  - `M` → `"M is for Moon!"`
  - `N` → `"N is for Nest!"`
  - `O` → `"O is for Orange!"`
  - `P` → `"P is for Plane!"`
  - `Q` → `"Q is for Queen!"`
  - `R` → `"R is for Rainbow!"`
  - `S` → `"S is for Star!"`
  - `T` → `"T is for Truck!"`
  - `U` → `"U is for Umbrella!"`
  - `V` → `"V is for Van!"`
  - `W` → `"W is for Whale!"`
  - `X` → `"X is for Xylophone!"`
  - `Y` → `"Y is for Yacht!"`
  - `Z` → `"Z is for Zebra!"`

#### 3. Bentuk / Shape (10 Bentuk)
- **Trigger:** Tabrak `shape_block`, tabrak `crate` (`cube`), tabrak `physics_ball` (`sphere`).
- **Folder Target:**
  - `public/sfx/edu/bentuk_en/<id>`
  - `public/sfx/edu/bentuk_id/<id>`
- **Daftar (`src/sim/pluggable.ts`):**
  | Folder ID | EN | ID |
  |---|---|---|
  | `triangle` | `Triangle` | `Segitiga` |
  | `pyramid` | `Pyramid` | `Piramida` |
  | `cube` | `Cube` | `Kubus` |
  | `sphere` | `Sphere` | `Bola` |
  | `cylinder` | `Cylinder` | `Tabung` |
  | `cone` | `Cone` | `Kerucut` |
  | `diamond` | `Diamond` | `Berlian` |
  | `star` | `Star` | `Bintang` |
  | `donut` | `Donut` | `Donat` |
  | `heart` | `Heart` | `Hati` |

  *(Catatan: pemanggilan `playShapeVoice` di `SimulatorViewport.tsx` saat ini selalu pakai default `lang = 'en'`.)*

#### 4. Hewan Edukasi (4 Hewan)
- **Trigger:** Tabrak hewan saat `interaction === 'animal'` (`src/engine/SimulatorViewport.tsx:6138, 9563`).
- **Folder Target:** `public/sfx/edu/hewan/<assetId>`
- **Daftar (`src/sim/edu.ts`):**
  | Folder ID | Teks EN | Teks ID |
  |---|---|---|
  | `cow` | `Cow! Moo!` | `Sapi! Moo!` |
  | `dog` | `Dog! Woof! Woof!` | `Anjing! Guk guk!` |
  | `horse` | `Horse! Neigh!` | `Kuda! Hiii!` |
  | `sheep` | `Sheep! Baa!` | `Domba! Mbek!` |

#### 5. *(Tidak Terpakai)* `playNumberVoice`
- **Lokasi:** `src/engine/audio.ts:1727`
- **Folder yang sudah disiapkan:** `public/sfx/edu/angka_en/1..20` dan `public/sfx/edu/angka_id/1..20`.
- **Catatan:** Saat ini tidak dipanggil di mana pun — kode di `SimulatorViewport.tsx` justru langsung memanggil `playGlobalSpeech`.

---

### B. Selalu TTS (Belum Ada Cek Folder SFX Sama Sekali)

#### 6. Angka 1–20 (`number_block` & Counting Physics Drop)
- **Lokasi:** `SimulatorViewport.tsx:5089` & `11640`
- **Bahasa (`src/sim/studioPro.ts` — `GLOBAL_LANGUAGES`):**
  - **EN:** `One` .. `Twenty`
  - **ID:** `Satu` .. `Dua Puluh`
  - **ES:** `Uno` .. `Veinte`
  - **DE:** `Eins` .. `Zwanzig`
  - **FR:** `Un` .. `Vingt`
  - **PT:** `Um` .. `Vinte`
- **Folder rekomendasi:** `public/sfx/edu/angka_{en,id}/1..20` (sudah terdaftar di `ALL_SFX_FOLDERS`).

#### 7. Color Tunnel / Cuci Mobil Ganti Warna & Live Focus Card
- **Lokasi:** `SimulatorViewport.tsx:5140` (Color Tunnel) dan `App.tsx:1176` (Live Focus Card).
- **Format (`formatColoredVehicleName` di `src/sim/edu.ts`):**
  - **EN:** `{Color} {Vehicle}!` (contoh: `"Blue Dump Truck!"`)
  - **ID:** `{Kendaraan} {Warna}!` (contoh: `"Truk Dump Biru!"`)
- **8 Warna:**
  - EN: `Red`, `Blue`, `Green`, `Yellow`, `Pink`, `Purple`, `Orange`, `Cyan`
  - ID: `Merah`, `Biru`, `Hijau`, `Kuning`, `Pink`, `Ungu`, `Oranye`, `Toska`
- **19 Tipe Kendaraan/Karakter:**
  `dump_truck`, `cargo_truck`, `city_bus`, `suv_offroad`, `sport_car`, `supercar_svj`, `suv_g63`, `pickup_raptor`, `farm_tractor`, `heavy_tractor`, `prop_plane`, `light_jet`, `helicopter`, `robot_unit`, `satria_bintang`, `penjaga_lampion`, `penjelajah_aurora`, `siluman_rubah`, `citizen`.

#### 8. Color Sorting Garage (Sortir Warna)
- **Lokasi:** `SimulatorViewport.tsx:5172`
- **Format saat cocok (`garageSortTemplate`):**
  - **EN:** `"{Color} goes to {Color} Garage!"`
  - **ID:** `"{Warna} masuk ke Garasi {Warna}!"`
  - **ES:** `"¡{Color} va al garaje {Color}!"`
  - **DE:** `"{Color} fährt in die {Color} Garage!"`
  - **FR:** `"{Color} va au garage {Color}!"`
  - **PT:** `"{Color} vai para a garagem {Color}!"`
- **Format saat tidak cocok:** `"{Color}!"`

#### 9. Mini-Story 3 Babak / Rescue Mode
- **Lokasi:** `SimulatorViewport.tsx:11700`
- **Kalimat (`rescueActs` di `src/sim/studioPro.ts`):**
  - **EN:**
    1. `"Oh no! Car is stuck!"`
    2. `"Rescue Truck is on the way!"`
    3. `"Yay! Saved together!"`
  - **ID:**
    1. `"Wah! Mobil terjebak!"`
    2. `"Truk Penyelamat meluncur!"`
    3. `"Hore! Berhasil diselamatkan!"`
  - **ES:** `"¡Oh no! ¡El auto está atascado!"` / `"¡El camión de rescate va en camino!"` / `"¡Hurra! ¡Salvados!"`
  - **DE:** `"Oh nein! Das Auto steckt fest!"` / `"Der Abschleppwagen kommt!"` / `"Hurra! Gerettet!"`
  - **FR:** `"Oh non ! La voiture est bloquée !"` / `"La dépanneuse arrive !"` / `"Bravo ! Sauvés !"`
  - **PT:** `"Ah não! O carro atolou!"` / `"O caminhão de resgate está chegando!"` / `"Viva! Salvos!"`

#### 10. Kuis "Find It!" — Soal Target Baru
- **Lokasi:** `App.tsx:2109` (`buildQuizCandidates` di `src/sim/edu.ts`)
- **Template:**
  - **Huruf:** `"Find Letter {A-Z}!"` / `"Cari Huruf {A-Z}!"`
  - **Angka:** `"Find Number {1-20}!"` / `"Cari Angka {1-20}!"`
  - **Bentuk:** `"Where is the {Shape}?"` / `"Mana {Bentuk}?"`
  - **Hewan:** `"Find the {Animal}!"` / `"Cari {Hewan}!"`

#### 11. Kuis "Find It!" — Pujian Jawaban Benar
- **Lokasi:** `App.tsx:2142`
- **Teks:**
  - **EN:** `"Great job!"`
  - **ID:** `"Hebat! Benar!"`
- **Folder yang sudah disiapkan di `sfxLibrary.ts`:** `public/sfx/edu/pujian_en` & `public/sfx/edu/pujian_id`.

#### 12. CTA Akhir Pesta Ulang Tahun (Setelah Eja Nama)
- **Lokasi:** `SimulatorViewport.tsx:5826`
- **Kalimat (`ctaNameRequest` di `src/sim/studioPro.ts`):**
  - **EN:** `"Want your name spelled or a birthday wish? Subscribe, Like, and comment your name!"`
  - **ID:** `"Mau namamu dieja atau dirayakan ulang tahun? Subscribe, Like, lalu komen namamu ya!"`
  - **ES:** `"¿Quieres tu nombre deletreado o saludo de cumpleaños? ¡Suscríbete, dale Like y comenta tu nombre!"`
  - **DE:** `"Möchtest du deinen Namen buchstabiert oder ein Geburtstagslied? Abonnieren, Liken und Namen kommentieren!"`
  - **FR:** `"Tu veux ton prénom épelé ou fêté ? Abonne-toi, Like et commente ton prénom !"`
  - **PT:** `"Quer seu nome soletrado ou parabéns? Inscreva-se, curta e comente seu nome!"`
- **Folder yang sudah disiapkan di `sfxLibrary.ts`:** `public/sfx/edu/cta_short_en` & `public/sfx/edu/cta_short_id`.

#### 13. Ucapan Dinamis (Tidak Bisa Statis Penuh Tanpa Input Nama/Kata)
- **Kata lengkap selesai dieja (Mode Baca/Eja)** — `SimulatorViewport.tsx:5829` (`playWordVoice(spellingLayout.word)`)
  - Teks dinamis sesuai kata yang dimasukkan user (contoh: `"arka"`, `"budi"`, dll.).
- **Banner Ulang Tahun** — `App.tsx:4628, 4647, 4656` (`buildBirthdayBanner`)
  - **EN:** `"Happy Birthday {NAME}!"`
  - **ID:** `"Selamat Ulang Tahun {NAME}!"`
  - **ES:** `"¡Feliz Cumpleaños {NAME}!"`
  - **DE:** `"Alles Gute zum Geburtstag {NAME}!"`
  - **FR:** `"Joyeux Anniversaire {NAME}!"`
  - **PT:** `"Feliz Aniversário {NAME}!"`
  - *(Atau pesan kustom `cakeMessage` + `{NAME}!`.)*
  - Folder yang sudah disiapkan untuk versi generik: `public/sfx/edu/ultah_en` & `public/sfx/edu/ultah_id`.

---

## Catatan Prioritas Jika Mau Menghapus TTS Browser
1. **Isi file WAV/MP3** ke folder `public/sfx/edu/` yang sudah didukung kode (`huruf_*`, `phonics_en`, `bentuk_*`, `hewan`, `angka_*`).
2. **Sambungkan `SimulatorViewport.tsx:5089`** ke `playNumberVoice(...)` agar `edu/angka_{en,id}/1..20` terpakai.
3. **Tambahkan cek `playSfxFromFolders`** untuk `pujian_*`, `cta_short_*`, `ultah_*`, `warna_*`, `rescueActs`, dan `garageSort`.
4. **Untuk teks dinamis** (ejaan nama bebas & nama ulang tahun kustom), bisa tetap pakai fallback chime/fanfare atau pre-generate audio sesuai kebutuhan.
