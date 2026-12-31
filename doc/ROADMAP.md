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
- **Konsep:** Tur keliling peta asli melewati billboard reklame menuju panggung lampu sorot di titik terbuka. Menampilkan siluet hitam 3D (kendaraan/hewan/karakter/gambar kustom) yang berputar selama hitung mundur 3-2-1, lalu membuka warna penuh beserta suaranya sebelum berkendara lagi ke titik berikutnya.
- **Komponen Utama:**
  - [x] Pure ronde, rute tur berjarak, obstacle avoidance, & kandidat siluet (`src/sim/shadowQuiz/` + `src/sim/customQuiz/`).
  - [x] Panggung sorot terbuka dengan halo terang di peta asli + host parkir di samping panggung + billboard reklame di sisi panggung (tanpa menghalangi siluet).
  - [x] Audio hitung mundur, reveal fanfare, suara asli objek (sirine/mesin/hewan) atau audio kustom IndexedDB, dan pujian spesifik.
  - [x] Unit test `node:test` (`src/sim/shadowQuiz/shadowQuiz.test.ts`).

---

## Roadmap Berikutnya — Sistem Plugin Adegan Tur (`src/scenes/<id>/`)

> **Masalah yang Diselesaikan:** Di `src/sim/tourMoments/planner.ts` saat ini, adegan **Auto A→Z** dan **Shape Tour** masih memakai siklus kaku (tiap 4 huruf / 3 bentuk, urut `car_wash → bridge_count → pattern_train`). Agar konten tidak terbaca sebagai *templated / repetitif*, seluruh adegan diubah menjadi **plugin mandiri yang dipilih oleh Context-Aware Director**.

### 1. Arsitektur Core Plugin (`Everything is Plugin`)
Setiap adegan tinggal di folder terisolasi `src/scenes/<id>/` (pola identik dengan `src/modes/<id>/`):
- **`manifest.json`** — kontrak deklaratif:
  - `id`, `tags` (`edu` | `action` | `surprise` | `recovery`)
  - `allowedTours` (`['az', 'shapes', 'find_it']`)
  - `durationSec`, `cooldownSec`, `maxPerEpisode`, `weight`
  - `requiresContext` (`water_gap` | `long_straight` | `slope` | `wide_flat` | `after:<sceneId>`)
  - `adExclusionRadiusM` (otomatis dikirim ke `brandingZones` agar **reklame** ada di samping panggung, tidak pernah menutup objek)
- **`planner.ts`** *(pure sim)* — skor kelayakan `scoreSpawn(ctx)` + pembuat payload acak (warna/angka/soal kustom).
- **`runtime.ts`** *(pure sim)* — state machine pendek (`enter → active → resolve → exit`), kontrol kecepatan kendaraan (`slow` / `stop` / `boost`), event audio, dan data HUD.
- **`stage3d.ts`** *(engine)* — mount prop 3D secara *lazy* saat mendekat & cleanup setelah lewat.
- **`overlay.ts`** *(engine, opsional)* — gambar headline besar, countdown `3-2-1`, dan badge CTA langsung ke kanvas rekaman `16:9` & `9:16`.

### 2. Pengganti Pola Kaku (Anti-Duplikat YouTube)
- **Context-Aware Auto-Director (`src/sim/sceneDirector/`):**
  - **Prioritas Konteks Peta:** lewat sungai/jurang → `bridge_count`; tanah miring/lumpur → `mud_pit`; jalan lurus lapang → `shadow_stop` / `traffic_light` / `jump_ramp_ring` / `garage_match`.
  - **Jitter Interval & Pacing Budget:** ganti modulus tetap dengan rentang acak `2–6` target + jeda waktu minimum antar adegan besar.
  - **Shuffle Bag + Anti-Repeat History:** simpan riwayat urutan adegan di `localStorage` supaya 2 episode berurutan tidak pernah punya pembuka/kombinasi yang sama.
  - **Rantai Sebab-Akibat (*Scene Chains*):** adegan dapat memicu adegan lanjutan masuk akal — contoh: **`mud_pit` → `car_wash`**, **`animal_crossing` → `sound_mystery`**, **`rail_crossing` → `sound_mystery`**.
  - **Preset Mood Episode:** mis. *Petualangan Kota*, *Safari Alam*, *Misi Warna & Suara* yang otomatis menggeser bobot plugin, cuaca/waktu hari, dan kendaraan host.
  - **Reusable Standalone Modes:** mode mandiri (`edu_colors`, `edu_garage_match`, `edu_shadow_quiz`, `edu_guess_sound`, `edu_traffic_light`) membungkus engine/runtime yang sama termasuk **Bank Soal Kustom** (`IndexedDB`).

### 3. Daftar Lengkap Adegan Plugin

#### Batch 1 — Port dari Mode Existing (Prioritas Tinggi, Retensi Cepat)
| ID Plugin | Sumber | Mekanik di Rute A–Z / Shape / Find It | Status |
|---|---|---|---|
| `car_wash` | `tourMoments` | Cuci mobil busa + kilau *(upgrade: dipicu natural setelah `mud_pit`)* | `[x]` Selesai (Fase 1) |
| `bridge_count` | `tourMoments` | Bangun & hitung papan jembatan 1–5 *(upgrade: dipicu saat melintasi sungai/celah)* | `[x]` Selesai (Fase 1) |
| `pattern_train` | `tourMoments` | Susun pola warna/bentuk (`ABAB`/`AABB`/`ABC`) | `[x]` Selesai (Fase 1) |
| `color_splash` | `edu_colors` | Terowongan cat kilat ganti warna bodi + semprotan partikel + sebut warna | `[x]` Selesai (Fase 1) |
| `garage_match` | `edu_garage_match` | 3 garasi tematik pinggir jalur, pilih warna/bentuk/fungsi yang cocok | `[x]` Selesai (Fase 1) |
| `shadow_stop` | `edu_shadow_quiz` | Panggung sorot samping jalur, siluet 3D / gambar kustom + countdown 3-2-1 | `[x]` Selesai (Fase 1) |
| `sound_mystery` | `edu_guess_sound` | Garasi/kotak misteri pinggir rute, bunyi dulu (termasuk audio kustom) baru reveal | `[x]` Selesai (Fase 1) |
| `traffic_light` | `edu_traffic_light` | Lampu merah hitung 1-2-3 → hijau melesat + bonus tiang reklame | `[x]` Selesai (Fase 1) |

#### Batch 2 — Adegan Fisika & Momen Unik Baru
| ID Plugin | Mekanik Utama | Rantai / Konteks Ideal | Status |
|---|---|---|---|
| `mud_pit` | Lewat kubangan lumpur bikin mobil kotor/pelan | Tanah rendah/miring; memicu **`car_wash`** | `[x]` Selesai (Fase 2) |
| `animal_crossing` | Sapi/domba/bebek menyeberang sambil bunyi; berhenti & hitung | Padang/desa; dapat memicu **`sound_mystery`** | `[x]` Selesai (Fase 2) |
| `rail_crossing` | Palang kereta turun, kereta mainan lewat sambil hitung gerbong 1–5 | Jalan lurus; dapat memicu **`sound_mystery`** | `[x]` Selesai (Fase 2) |
| `jump_ramp_ring` | Ramp lompat melewati cincin bintang/pelangi + *slow-mo* tipis | Lurus panjang & lapang | `[x]` Selesai (Fase 2) |
| `toll_gate_count` | Gerbang tol hitung 1–3 / koin warna sebelum palang terbuka (spot reklame emas) | Jalan utama | `[x]` Selesai (Fase 2) |
| `crane_drop` | Crane menurunkan balok huruf/bentuk berikutnya tepat di depan kendaraan | Area lapang / konstruksi | `[x]` Selesai (Fase 3) |
| `pit_stop_refuel` | Isi energi / ganti ban cepat di jalur panjang | Rute panjang | `[x]` Selesai (Fase 3) |
| `tunnel_surprise` | Masuk terowongan gelap → lampu sorot nyala → keluar ganti suasana/warna/kejutan | Tengah/akhir tur | `[x]` Selesai (Fase 3) |

#### Batch 3 — High-Retention, Aksi Fisika & Emas Reklame
| ID Plugin | Kategori | Mekanik Utama | Konteks / Monetisasi Ideal | Status |
|---|---|---|---|---|
| `mystery_box_smash` | High-Retention *(Top 3)* | 3 kotak kado raksasa di jalur; tabrak 1 kotak bercahaya lalu muncul kejutan (hewan/stiker/kendaraan mini) | Jalan lurus lapang | `[x]` Selesai (Fase 4) |
| `spot_the_impostor` | High-Retention *(Top 3)* | 4 objek berjajar (3 sama, 1 beda warna/bentuk/ukuran) + countdown `3-2-1` + CTA `LIKE / COMMENT` | Khusus **Find It** & selingan A–Z/Shape | `[x]` Selesai (Fase 4) |
| `drive_thru_order` | Emas Reklame *(Top 3)* | Mampir loket *Drive-Thru* mini (hitung pesanan 1–3 item); papan menu atap otomatis jadi billboard **reklame** | Jalan utama / kota | `[x]` Selesai (Fase 4) |
| `hide_and_seek_peek` | High-Retention | Hewan/karakter ngintip dari balik pohon/batu kiri/tengah/kanan (*"Di mana kucingnya?"*) lalu lompat keluar | Padang / hutan / taman | `[x]` Selesai (Fase 4b) |
| `size_gate` | Edukasi & Lucu | 3 gerbang (**Kecil / Sedang / Besar**); pilih gerbang yang muat dengan ukuran kendaraan host | Lurus lapang | `[x]` Selesai (Fase 4b) |
| `ball_pit_drop` | Visual & Warna | Hujan bola warna-warni tumpah di depan rute; mobil menerobos sambil menyembur bola & sebut warna | Tengah tur / penutup | `[x]` Selesai (Fase 4b) |
| `drawbridge_boat` | Kejutan Fisika | Jembatan angkat terbuka → kapal lewat sambil klakson → jembatan turun lagi | Map pantai / laut / sungai | `[x]` Selesai (Fase 4c) |
| `speed_bump_bounce` | Kejutan Fisika | 3–5 polisi tidur pelangi beruntun; mobil membal *boing! boing!* sambil hitung `1 → 5` | Jalan lurus | `[x]` Selesai (Fase 4c) |
| `ice_slide_drift` | Kejutan Fisika | Zona es singkat di jalur; mobil nge-drift pelan & menyenggol pin bowling raksasa | Lurus / tikungan lebar | `[x]` Selesai (Fase 4c) |
| `magnet_collect` | Kejutan Fisika | Efek magnet 6 detik menyedot koin/bintang warna dari pinggir jalan ke atap mobil | Rute panjang | `[x]` Selesai (Fase 4d) |
| `falling_boulder_dodge` | Kejutan Fisika | Bola raksasa menggelinding menyilang jalur; kendaraan menghindar mulus ke samping | Bukit / ngarai / jalan terbuka | `[x]` Selesai (Fase 4d) |
| `rocket_countdown` | Visual & Finale | Roket di pinggir jalur hitung mundur `5 → 1` lalu meluncur dengan kembang api | Tengah / akhir episode | `[x]` Selesai (Fase 4d) |
| `delivery_dropoff` | Emas Reklame | Antar paket/kado ke rumah bertanda huruf/warna tujuan; pagar/papan rumah jadi slot sponsor natural | Rute kota / desa | `[x]` Selesai (Fase 4d) |
| `billboard_flythrough` | Emas Reklame | Lintasan cepat di bawah gerbang **reklame** lebar dengan *slow-mo* tipis + partikel kilau | Koridor lurus utama | `[x]` Selesai (Fase 4d) |

### 4. Tahapan Eksekusi
- **Fase 1 — Fondasi Registry & Batch 1:** buat `src/scenes/` + script sync `registry.generated.ts`, bangun `src/sim/sceneDirector/` (weighted context + jitter + shuffle bag + anti-repeat + scene chains), migrasikan 3 adegan existing (`car_wash`, `bridge_count`, `pattern_train`), lalu port `color_splash`, `garage_match`, `shadow_stop`, `sound_mystery`, dan `traffic_light` (termasuk dukungan **Bank Soal Kustom** di tengah tur).
- **Fase 2 — Adegan Fisika & Cerita (Batch 2):** implementasi `mud_pit → car_wash`, `animal_crossing`, `rail_crossing`, `jump_ramp_ring`, `toll_gate_count`.
- **Fase 3 — Polish & Variasi Episode:** implementasi `crane_drop`, `pit_stop_refuel`, `tunnel_surprise`, dan **Preset Mood Episode** untuk variasi visual/cuaca/host otomatis tiap video.
- **Fase 4 — High-Retention & Monetisasi (Batch 3):** prioritaskan 3 adegan paling berdampak dulu (**`spot_the_impostor`**, **`mystery_box_smash`**, **`drive_thru_order`**), lalu lanjutkan sisa Batch 3 (`hide_and_seek_peek`, `size_gate`, `ball_pit_drop`, `drawbridge_boat`, `speed_bump_bounce`, `ice_slide_drift`, `magnet_collect`, `falling_boulder_dodge`, `rocket_countdown`, `delivery_dropoff`, `billboard_flythrough`).

### 5. Aturan Wajib Overlay Rekaman (Berlaku untuk Semua Mode & Plugin)
- **Zero-Lag Direct State:** setiap mode/adegan yang memiliki teks, judul tengah besar (*"TEBAK BAYANGAN APA INI?"* / *"SUARA APA INI?"*), countdown `3-2-1`, atau kartu `LIKE / COMMENT / SHARE` **wajib** menyimpan snapshot HUD terbaru langsung di `viewportState` (`latest*OverlayHud`) dan menggambarnya di `drawAllRecordOverlays()` agar **100% ikut terekam** di video `16:9` maupun `9:16` Shorts tanpa bergantung pada delay render React.

---

## Roadmap Berikutnya — Offline Video Generator (Cloudflare Pages Friendly)

> **Tujuan:** Menghasilkan file video **MP4 (H.264 + AAC)** siap unggah langsung dari browser **tanpa perlu menjalankan & merekam real-time**, dengan **durasi bebas** (30 detik, 60 detik Shorts, 3/5/10 menit) dan **0 biaya server** — tetap 100% kompatibel dengan hosting statis **Cloudflare Pages**.

### 1. Arsitektur Nano-Modular (`goldenrules.md`, setiap file `<= 150` soft cap / `<= 250` hard ceiling)
- **`src/sim/videoGen/`** *(pure sim, nol import `three`/DOM/React, wajib unit test `node:test`)*:
  - `types.ts` — kontrak `VideoGenConfig` (mode `az`/`shapes`/`custom`, map/seed, mood, rasio `16:9`/`9:16`, resolusi `720p`/`1080p`, `fps` `30`/`60`, `durationSec`, opsi audio, nama file output), `VideoGenProgress`, & `AudioCueEvent`.
  - `planner.ts` — kalkulator `totalFrames = durationSec * fps`, `dt = 1 / fps`, estimasi ukuran file/bitrate (Mbps), serta pembangun nama file unik.
  - `audioTimeline.ts` — mengubah event simulasi (`TourMomentEvent`, huruf, angka, warna, hewan, SFX) menjadi daftar **audio cue** presisi berbasis detik (`startTimeSec`, `assetPath`, `volume`, `duckMusic`) untuk di-render offline.
  - `videoGen.test.ts` — unit test akurasi `totalFrames`, fixed-step determinism, pemetaan durasi → loop wrapping anti-repeat, dan ducking/scheduling audio cue.
- **`src/engine/videoGen/`** *(engine & browser media pipeline)*:
  - `capabilities.ts` — deteksi dukungan **WebCodecs** (`VideoEncoder`, `AudioEncoder`, H.264/AAC) + fallback **WebM (VP9/Opus)**.
  - `frameDriver.ts` — menjalankan loop simulasi dengan **`dt` tetap** (`1/fps`), memajukan fisika/kamera/tur 3D/30 plugin adegan, menggambar WebGL + `drawAllRecordOverlays()` ke kanvas komposit offscreen dengan pacing `requestAnimationFrame`/macrotask yield agar tab tidak freeze.
  - `offlineAudioMixer.ts` — memuat `.mp3`/`.wav` dari `public/music/`, `public/sfx/`, & audio kustom `IndexedDB`, lalu me-render seluruh trek suara (termasuk *music ducking* saat narasi) lewat **`OfflineAudioContext`** menjadi `AudioBuffer` tunggal.
  - `muxer.ts` — membungkus frame dari `VideoEncoder` + chunk audio dari `AudioEncoder` menggunakan **`mp4-muxer`** (atau `webm-muxer` saat fallback) ke `Blob` lalu memicu auto-download.
  - `runner.ts` — orkestrator utama (`startVideoGen`, `cancelVideoGen`, callback progress/ETA/error, cleanup memori WebGL & `VideoFrame.close()` tiap frame agar anti-OOM pada video panjang 5–10 menit).
- **`src/components/videoGen/`** *(UI tipis)*:
  - `VideoGeneratorModal.tsx` — form konfigurasi (Mode, Map/Acak, Kata Kustom, Mood, Rasio `16:9`/`9:16`, Resolusi `720p`/`1080p`, FPS `30`/`60`, Durasi preset/kustom, tombol **Generate & Unduh**).
  - `VideoGenProgressCard.tsx` — progress bar real-time (`frame x / total`), fase (`Menyiapkan Audio` → `Merender Frame` → `Menggabungkan MP4` → `Mengunduh`), ETA, dan tombol **Batal**.

### 2. Rencana Strategi Audio & TTS (Catatan Penting Browser)
- **Web Speech TTS bawaan browser tidak bisa ditangkap oleh `OfflineAudioContext`.**
- Solusi bertahap:
  1. **Tahap awal (langsung jalan):** pakai seluruh aset `.mp3`/`.wav` asli yang sudah tersedia (`public/sfx/edu/huruf_*`, `angka_*`, `bentuk_*`, `hewan/`, `kendaraan_*`, `warna_*`, `frasa_*`, `aksi/`, musik latar, serta audio kustom `IndexedDB`).
  2. **Tahap lanjutan (opsional):** sediakan bank `.mp3` frasa pendek untuk 30 plugin adegan (atau integrasi API TTS berbayar/worker eksternal jika ingin narasi dinamis penuh untuk teks bebas/custom words baru).

### 3. Tahapan Eksekusi
| Fase | Deliverable Utama | Detail Implementasi | Status |
|---|---|---|---|
| **VG-1** | **Pure Sim Timeline & Planner** | Buat `src/sim/videoGen/{types,planner,audioTimeline,videoGen.test}.ts` + pastikan determinisme `dt` tetap & loop anti-repeat lintas putaran. | `[ ]` Rencana |
| **VG-2** | **Engine Video-Only MP4 (MVP)** | Tambah paket `mp4-muxer` (+ `webm-muxer` opsional), bangun `capabilities.ts`, `frameDriver.ts`, `muxer.ts`, & `runner.ts`. Render WebGL + `drawAllRecordOverlays()` dengan fixed `dt` → encode H.264 → auto-download `.mp4` tanpa frame drop. | `[ ]` Rencana |
| **VG-3** | **Offline Audio Mixing (SFX + Musik + Aset Edu)** | Bangun `offlineAudioMixer.ts` dengan `OfflineAudioContext`, sinkronkan musik latar (*auto-loop* + *ducking*), efek SFX, dan aset suara `.mp3`/`.wav` ke timeline frame, lalu mux AAC bersama video. | `[ ]` Rencana |
| **VG-4** | **UI Panel Generator & Progress** | Tambah tombol **"Generate Video"** di panel studio → `VideoGeneratorModal.tsx` & `VideoGenProgressCard.tsx` (preset `30s`, `60s Shorts`, `3m`, `5m`, `10m`, custom detik; tombol Batal; info estimasi ukuran & peringatan kompatibilitas browser). | `[ ]` Rencana |
| **VG-5** | **Batch Queue & Hardening Memori** | Antrean render berurutan (mis. generate 3–5 video beda map/seed otomatis), manajemen `VideoFrame.close()` + **File System Access API / chunk streaming** untuk video panjang 1080p `> 5` menit agar RAM browser tetap rendah, dan tes end-to-end di browser nyata (`16:9` & `9:16`). | `[ ]` Rencana |

### 4. Risiko, Batasan & Mitigasi (Cloudflare Pages)
- **Tab harus tetap terbuka** selama proses generate (disarankan `Wake Lock API` agar layar laptop tidak tidur saat render video 5–10 menit).
- **Kompatibilitas browser:** WebCodecs H.264/AAC terbaik di **Chrome/Edge/Brave desktop**; sediakan fallback otomatis ke WebM atau pesan informatif jika browser tidak mendukung.
- **Ukuran RAM untuk video panjang:** jangan tahan semua raw frame di memori; langsung `encode()` + `frame.close()` tiap tick, dan pakai `ArrayBufferTarget` / `FileSystemWritableFileStream` untuk file besar.
- **Opsi masa depan (di luar Cloudflare Pages):** jika nanti butuh mode *"klik → tutup browser → render selesai di cloud"*, baru buat worker terpisah (Cloud Run / VPS / Modal dengan Playwright + FFmpeg) yang memanggil `frameDriver.ts` yang sama.

---

## Checklist Verifikasi per Mode & Plugin (Wajib Sebelum `[x]`)

- [x] Manifest `src/modes/<id>/manifest.json` lolos sync `registry.generated.ts` & tidak melanggar aturan `goldenrules.md`.
- [x] File baru/diubah mematuhi batas `<= 150` baris soft cap / `<= 250` baris hard ceiling.
- [x] Unit test `node:test` di `src/sim/` lulus 100%.
- [x] `compile_applet` bersih tanpa error baru.
- [x] Verifikasi visual di browser nyata (16:9 & 9:16, objek utama terlihat & ter-zoom, teks + countdown ikut masuk kanvas rekaman, 0 console error).
