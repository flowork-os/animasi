# ROADMAP — VClip (Pabrik Video Klip 3D Sinematik)

> **Arsip Selesai:** Seluruh fitur sebelumnya (`E1–E7`, `30/30` Scene Plugins, `VG-1`–`VG-5` termasuk 2K/4K/8K + Streaming Disk, `CR-1`–`CR-4`, serta ekspansi konten **`CT-1`–`CT-8`**) telah dipindahkan ke [`doc/filtur.md`](./filtur.md).
>
> **Tujuan Utama VClip:**
> Membangun **jalur produksi terpisah** dari mode anak/balap untuk mengubah lagu orisinal/AI menjadi **video klip 3D bercerita yang sinkron dengan musik**, terasa dikerjakan dengan niat kreatif tinggi (*human-directed storytelling*), dan memanfaatkan aset map estetik + pipeline export MP4 offline `1080p–8K` streaming disk yang sudah ada.
>
> **Prinsip Keamanan Monetisasi & Retensi YouTube:**
> 1. **Bercerita & Variatif (Anti-Repetitive):** Hindari template visual identik di setiap lagu; setiap klip memiliki urutan adegan (*storyboard*), mood warna, cuaca, karakter, dan potongan kamera sesuai struktur lagu (`Intro → Verse → Pre-Chorus → Chorus → Bridge → Outro`).
> 2. **Audio-Reactive Nyata:** Transisi adegan, denyut cahaya dunia (lampu jalan/lampion/aurora/neon), dan *camera cut* mengikuti tempo BPM serta energi audio yang dianalisis langsung di browser.
> 3. **Human Touch Mudah Diatur:** Kreator bisa mengatur karakter (cewek/cowok/duo), memilih/mengacak urutan adegan per segmen waktu, menempelkan lirik (`.LRC` / manual), serta memilih *color grading* tiap video.
> 4. **Pipeline Terpisah & Ringan:** Tidak mengganggu mode balap/edukasi/iklan anak yang sudah jalan, tetap nano-modular (`src/sim/vclip/`, `src/engine/vclip/`, `src/components/vclip/`) sesuai `doc/goldenrules.md`, dan langsung memakai export MP4 `1080p–8K` + Disk Streaming (`VG-5`).

---

## Ringkasan Roadmap VClip

| ID | Fitur / Modul VClip | Fokus | Prioritas | Status |
|---|---|---|---|---|
| **VC-1** | **Jalur Terpisah `VClip Studio` & Panggung MV** | Arsitektur & Navigasi | Tinggi | `[x]` Selesai (MVP) |
| **VC-2** | **Karakter MV Cewek & Cowok (Proporsional + Outfit)** | Aset 3D & Gaya | Tinggi | `[x]` Selesai (MVP) |
| **VC-3** | **Library Aksi Emosi & Interaksi Kendaraan** | Animasi & Akting | Tinggi | `[x]` Selesai (MVP) |
| **VC-4** | **Upload Lagu + Analisis BPM, Beat & Energi Offline** | Audio-Reactive | Tinggi | `[x]` Selesai (MVP) |
| **VC-5** | **Atmosfer Sinematik, Cuaca & Color Grading MV** | Visual & Kamera | Sedang | `[x]` Selesai (MVP) |
| **VC-6** | **Lirik Sinematik (`.LRC` / `.SRT` / Manual) Baked ke MP4** | Tipografi & Overlay | Sedang | `[x]` Selesai (MVP) |
| **VC-7** | **Storyboard Editor Ringan (Timeline Segmen Adegan)** | Human Touch & Cerita | Sedang | `[x]` Selesai (MVP) |
| **VC-8** | **Export MP4 16:9 (1080p–8K) & Auto-Clip Chorus 9:16 Shorts** | Produksi & Distribusi | Tinggi | `[x]` Selesai (MVP) |

---

## Detail Rencana Tiap Tahap

### VC-1 — Jalur Terpisah `VClip Studio` & Panggung MV
- **Konsep:** Tombol/tab **VClip** terpisah di top bar atau switcher mode utama sehingga pengalaman membuat video klip bersih dari HUD game/edukasi/iklan anak.
- **Pemanfaatan map estetik yang sudah ada:** `lembah_sakura`, `teluk_aurora`, `festival_lampion`, `kota_cyberpunk`, `pesisir`, `salju`, `hutan_kunang`, `kota_terbengkalai`, `darat`, `gunung`, dan `udara`.
- **Prop panggung MV khusus:** bangku taman (`park_bench`), halte bus sederhana, lampu jalan hangat, pagar tepi dermaga, dan area jalan trotoar sinematik.
- **Rencana teknis:** Pure sim `src/sim/vclip/` (zero `three`/DOM/React, unit test `node:test`) + state machine terpisah yang tidak memengaruhi mode `src/modes/`.

### VC-2 — Karakter MV Cewek & Cowok (Proporsional + Outfit)
- **Konsep:** Rig karakter prosedural baru khusus MV (proporsi lebih dewasa & estetik daripada karakter game kotak):
  - **`mv_girl` (Cewek):** siluet tubuh & rambut panjang/bahu/ponytail opsional, jaket/coat/dress, variasi warna rambut/kulit/baju.
  - **`mv_boy` (Cowok):** siluet tubuh bahu tegas, hoodie/jaket/kemeja, rambut pendek/belah tengah/messy, variasi warna outfit.
- **Mode Cast:** **Solo Cewek**, **Solo Cowok**, atau **Duo Pasangan** (cewek & cowok).
- **Ekspresi & gerak halus:** ayunan tangan/bahu natural, kepala menunduk/menengadah, napas pelan saat diam/duduk, tidak kaku seperti robot.

### VC-3 — Library Aksi Emosi & Interaksi Kendaraan
- **Aksi Solo:**
  - `walk_normal` — jalan santai menikmati pemandangan.
  - `walk_sad` — langkah lebih pelan, bahu turun, kepala menunduk (cocok untuk verse galau/hujan).
  - `sit_bench` / `sit_think` — duduk termenung di bangku taman / tepi dermaga / rooftop.
  - `look_sky` — berdiri menghadap langit (sakura gugur, aurora, kembang api/lampion).
  - `run_dramatic` — lari pelan *slow-mo* saat klimaks / bridge / reff emosional.
  - `sway_sing` — bergoyang halus mengikuti beat sambil bernyanyi/menatap kamera.
- **Aksi Kendaraan:**
  - `drive_cruise` — menyetir mobil santai (`sport_car`, `supercar_svj`, `suv_g63`, dsb.) di jalan malam neon atau pesisir sunset dengan kamera samping, kap depan, & cinematic follow.
  - `car_window_view` — karakter menatap keluar jendela mobil saat perjalanan senja/hujan.
- **Aksi Duo:**
  - `duo_walk` — berjalan berdampingan.
  - `duo_apart` — berdiri saling membelakangi / berjalan menjauh saat lirik perpisahan.

### VC-4 — Upload Lagu + Analisis BPM, Beat & Energi Offline
- **Konsep:** Kreator memilih file `.mp3` / `.wav` / `.m4a` langsung dari perangkat (diproses 100% di browser dengan `AudioContext.decodeAudioData`, tanpa upload ke server).
- **Deteksi otomatis (`src/sim/vclip/audioAnalyzer.ts`):**
  - Hitung estimasi **BPM** dan daftar timestamp **beat/bass peak**.
  - Bagi lagu otomatis menjadi kurva energi (`low` / `mid` / `high`) untuk menandai **Intro, Verse, Pre-Chorus, Chorus, Bridge, Outro**.
- **Sinkronisasi dunia 3D:**
  - Verse pelan → aksi tenang (`sit_think`, `walk_sad`), kamera pelan (*slow dolly*).
  - Chorus tinggi → aksi dinamis (`drive_cruise`, `run_dramatic`, `sway_sing`), *camera cut* lebih aktif sesuai beat, lampu/lampion/aurora/neon berdenyut mengikuti bass.

### VC-5 — Atmosfer Sinematik, Cuaca & Color Grading MV
- **Cuaca & Partikel Estetik:** `none`, `rain_soft` (hujan sendu + rintik di jalan), `sakura_petals` (kelopak gugur), `snow_drift` (salju tipis), `dust_golden` (debu senja keemasan), `lantern_rise` (lampion melayang).
- **Color Grading Preset:**
  - `sad_rain_blue` (dingin melankolis untuk lagu galau)
  - `warm_sunset` (hangat nostalgia senja)
  - `cyber_neon` (ungu/cyan malam kota)
  - `monochrome_film` (hitam-putih klasik)
  - `clean_daylight` (cerah segar)
- **Sinematografi:** opsi **Letterbox 21:9**, *subtle handheld sway*, transisi *crossfade/dip-to-black* antar segmen lagu, dan sudut kamera otomatis (`wide_establishing`, `side_track`, `over_shoulder`, `low_hero`, `orbit_chorus`, `car_side_rig`).

### VC-6 — Lirik Sinematik (`.LRC` / `.SRT` / Manual) Baked ke MP4
- **Input fleksibel:** import file `.lrc` / `.srt`, atau paste lirik biasa (auto-bagi merata sesuai durasi lagu).
- **Tipografi MV (bukan HUD game/anak):** font bersih berkelas, fade-in/fade-out halus, pilihan posisi (`bottom_center`, `left_editorial`, `center_lyric_video`), serta dukungan *title card* judul lagu & nama artis di 5 detik pertama.
- **Terekam permanen:** digambar langsung ke canvas overlay offline agar selalu ikut ter-bake saat render MP4.

### VC-7 — Storyboard Editor Ringan (Timeline Segmen Adegan)
- **Konsep:** Menampilkan daftar segmen hasil deteksi energi lagu (mis. `0:00–0:28 Intro`, `0:28–1:05 Verse 1`, `1:05–1:42 Chorus 1`, dst.).
- **Kontrol cepat per segmen:** ganti **Map**, **Aksi Karakter**, **Cast (Cewek/Cowok/Duo)**, **Cuaca**, **Color Grade**, dan **Gaya Kamera**.
- **Tombol pintar:** `Auto-Susun Sesuai Mood Lagu` (pilih preset: *Galau Hujan*, *Senja Nostalgia*, *Night Drive Neon*, *Ceria Musim Semi*) lalu bebas diedit manual agar tiap lagu terasa unik dan personal.

### VC-8 — Export MP4 16:9 (1080p–8K) & Auto-Clip Chorus 9:16 Shorts
- **Re-use pipeline `VG-5`:** menggunakan encoder multi-codec (`H.264 / AV1 / VP9 / HEVC`) + **Streaming Langsung ke Disk (`FileSystemWritableFileStream`)** agar render video klip full **3–6 menit** di **1080p, 2K, 4K, hingga 8K** tetap stabil dan hemat RAM.
- **Audio lagu asli ter-mux presisi:** menggabungkan file lagu yang di-upload langsung ke MP4 (opsional lapisan tipis ambient hujan/angin).
- **Auto-Promo Shorts (`9:16`):** 1 klik mendeteksi bagian **Chorus terkuat** berdurasi `30–60 detik`, lalu merender versi vertikal `9:16` dengan framing karakter di tengah untuk menarik penonton ke video klip full.

---

## Urutan Implementasi yang Disarankan
1. **Tahap 1 (MVP VClip):** `VC-1` + `VC-2` + `VC-3` (aksi inti) + `VC-4` (upload MP3 & auto-beat) + `VC-5` (hujan/sakura/sunset) + render MP4 full `16:9`.
2. **Tahap 2 (Cerita & Lirik):** `VC-6` (`.LRC` / paste lirik & title card) + `VC-7` (storyboard editor per segmen).
3. **Tahap 3 (Promo & Skala):** `VC-8` (auto-clip Chorus `9:16` Shorts + preset mood siap pakai).
