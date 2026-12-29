# 🎙️ LISTVOICE.md — Daftar Folder Audio, SFX & Suara Edukasi (Auto-Detect & Random)

Dokumen ini adalah **spesifikasi resmi folder suara FLOW-ANIMATION** agar **hampir tidak lagi bergantung pada TTS browser (`speechSynthesis`)** yang tidak ikut terekam saat membuat video Short (`9:16`) maupun YT Normal (`16:9`).

---

## 1. Konsep Utama (1 Jenis = 1 Folder, Otomatis Kedeteksi & Random!)

1. **Struktur `public/sfx/<kategori>/`**: Setiap jenis suara punya **1 folder sendiri** (misal `teriakan/`, `tembakan/`, `huruf_en/A/`, `angka_id/1/`, dll.).
2. **Bebas Tambah File Sendiri**: Kamu cukup *drop* file audio (`.wav`, `.mp3`, `.ogg`, `.m4a`, `.aac`, `.flac`, `.webm`) ke dalam foldernya — nama file bebas (misal `teriak_kocak_1.mp3`, `wahoo.wav`).
3. **Otomatis Kedeteksi (`scripts/sync-sfx.mjs` + `/sfx/manifest.json` live)**: Tidak perlu edit kode atau daftar manual. Saat dev server jalan atau tombol **Scan Ulang** ditekan (serta saat `npm run build`), semua file di dalam setiap folder otomatis masuk daftar `manifest.json`.
4. **Putar Random Anti-Bosan**:
   - Kalau 1 folder berisi lebih dari 1 file (mis. 5 suara teriakan), game akan memilih **acak tanpa mengulang file yang sama berturut-turut** (*anti-repeat*).
   - Ditambah sedikit variasi pitch (`0.94–1.08×`) dan cooldown supaya suara ramai tapi tetap nyaman di telinga.
5. **100% Masuk Rekaman Video**: Semua file diputar lewat Web Audio (`AudioBufferSourceNode → sfxGainNode → limiter → recordDest`), jadi **pasti terekam** ke file `.MP4`/`.WebM` baik di Mode Short (`9:16`) maupun YT Normal (`16:9`).
6. **Kurangi TTS Browser**: Selama folder punya minimal 1 file audio, sistem **memprioritaskan file audio tersebut dan tidak lagi memanggil TTS browser**. TTS hanya jadi fallback opsional kalau foldernya benar-benar kosong.

---

## 2. Folder Aksi, Tempur & Roblox (`public/sfx/aksi/`)

| Folder | Contoh Isi File / Variasi | Kapan Diputar Otomatis | Status Saat Ini |
| :--- | :--- | :--- | :--- |
| `teriakan/` | `scream_01..04.wav` (EN/ID panik) | Rival KO, jatuh, terpental, ledakan besar | ✅ Ada 4 WAV AI *(saat ini di root `public/sfx/scream_*.wav`)* |
| `mengeluh/` | `groan_01..03.wav` (aduh, ugh, sial) | Hero KO, kena hantam berat, tabrakan truk keras | ✅ Ada 3 WAV AI *(saat ini di root `public/sfx/groan_*.wav`)* |
| `marah/` | `rage_01..03.wav` (raungan bos, awas!) | Boss telegraph attack, Boss/Monster KO | ✅ Ada 3 WAV AI *(saat ini di root `public/sfx/rage_*.wav`)* |
| `kaget/` | `yelp_02..03.wav` (waduh, whoa, ouch!) | Hero kena tembak, hampir meledak, benturan tiba-tiba | ✅ Ada 2 WAV AI *(saat ini di root `public/sfx/yelp_*.wav`)* |
| `sorak/` | `cheer_01.wav` (yes!, mantap!, woo-hoo!) | Skor KO, ambil Air Drop, menang kuis, kata selesai | ✅ Ada 1 WAV AI *(saat ini di root `public/sfx/cheer_*.wav`)* |
| `reaksi_ledakan/` | `boom_gila.wav`, `duaar.wav` | Tepat saat ledakan besar terjadi | ⏳ Siap diisi |
| `mati_ko/` | `ko_hero.wav`, `kalah_dramatis.wav` | Saat HP Hero habis / kalah | ⏳ Siap diisi |
| `tembakan/` | Subfolder opsional per senjata (`mg/`, `sniper/`, `bazooka/`, `cannon/`, `laser/`, `plasma/`, `rocket/`, `emp/`) | Setiap kali senjata ditembakkan | ⏳ Siap diisi *(saat ini Web Audio 3-layer)* |
| `ledakan/` | `ledakan_besar.wav`, `ledakan_barel.wav`, `meteor.wav` | Ledakan kendaraan, barel, meteor, slam boss | ⏳ Siap diisi *(saat ini Web Audio 3-layer)* |
| `kena_tembak/` | `hit_marker.wav`, `ricochet.wav`, `armor_hit.wav` | Peluru mengenai lawan/bodi | ⏳ Siap diisi |
| `alarm_boss/` | `warning_slam.wav`, `boss_incoming.wav` | Peringatan sebelum Boss menyerang | ⏳ Siap diisi |
| `powerup/` | `airdrop_pickup.wav`, `level_up.wav` | Ambil Air Drop / naik tier evolusi senjata | ⏳ Siap diisi |

---

## 3. Folder Truk, Kendaraan & Tabrakan (`public/sfx/kendaraan/`)

| Folder | Contoh Isi File / Variasi | Kapan Diputar Otomatis | Status Saat Ini |
| :--- | :--- | :--- | :--- |
| `tabrakan_truk/` | `truck_crash_1.wav`, `dent_heavy.wav` | Truk/bus/traktor tabrakan keras | ⏳ Siap diisi *(saat ini Web Audio + auto `kaget`/`mengeluh`)* |
| `tabrakan_mobil/` | `car_crash_1.wav`, `bumper_hit.wav` | Sedan/SUV/sport tabrakan | ⏳ Siap diisi |
| `benturan/` | `impact_kayu.wav`, `impact_besi.wav`, `impact_batu.wav` | Menabrak peti, barrier, batu, rumah | ⏳ Siap diisi *(saat ini Web Audio)* |
| `runtuh/` | `debris_collapse.wav`, `kaca_pecah.wav` | Bangunan / pohon / cover hancur | ⏳ Siap diisi |
| `rem_ban/` | `brake_screech.wav`, `drift_skid.wav` | Rem mendadak / belok tajam | ⏳ Siap diisi |
| `klakson_truk/` | `airhorn_1.wav`, `telolet_1.wav` | Tombol `B` saat naik truk/bus | ⏳ Siap diisi *(saat ini Web Audio dual-tone)* |
| `klakson_mobil/` | `horn_sedan_1.wav`, `beep_beep.wav` | Tombol `B` saat naik mobil | ⏳ Siap diisi |
| `sirene/` | `polisi.wav`, `damkar.wav`, `ambulans.wav` | Kendaraan darurat aktif | ⏳ Siap diisi *(saat ini Web Audio)* |
| `semprot_air/` | `water_hose_1.wav` | Truk pemadam menyemprot api | ⏳ Siap diisi *(saat ini Web Audio)* |

---

## 4. Folder Edukasi & Belajar (`public/sfx/edu/`) — Pengganti TTS!

Setiap folder mendukung **bahasa terpisah (`id/` dan `en/`)** supaya cocok dengan tombol `ID` / `EN` di Mode Eja Kata & Kuis!

### A. Huruf A–Z (`public/sfx/edu/huruf_id/<A..Z>/` & `public/sfx/edu/huruf_en/<A..Z>/`)
- **26 subfolder ID:** `A/`, `B/`, `C/`, ..., `Z/` *(contoh: `public/sfx/edu/huruf_id/A/a_ceria.wav`, `a_anak.wav`)*
- **26 subfolder EN:** `A/`, `B/`, `C/`, ..., `Z/` *(contoh: `public/sfx/edu/huruf_en/A/a_us.wav`)*
- Opsional Phonics: `public/sfx/edu/phonics_en/<A..Z>/` *(mis. `"A is for Apple!"`)*
- **Status:** ⏳ Siap diisi *(saat ini masih TTS browser; hanya chime yang masuk rekaman)*.

### B. Angka 1–20 (`public/sfx/edu/angka_id/<1..20>/` & `public/sfx/edu/angka_en/<1..20>/`)
- **20 subfolder ID:** `1/`, `2/`, `3/`, ..., `20/` *(Satu .. Dua Puluh)*
- **20 subfolder EN:** `1/`, `2/`, `3/`, ..., `20/` *(One .. Twenty)*
- **Status:** ⏳ Siap diisi *(saat ini masih TTS browser; hanya pop chime yang masuk rekaman)*.

### C. Bentuk Geometri (`public/sfx/edu/bentuk_id/<nama>/` & `public/sfx/edu/bentuk_en/<nama>/`)
10 subfolder sesuai `SHAPE_DEFS` di `src/sim/pluggable.ts`:
- `triangle/` (Segitiga)
- `pyramid/` (Piramida)
- `cube/` (Kubus)
- `sphere/` (Bola)
- `cylinder/` (Tabung)
- `cone/` (Kerucut)
- `diamond/` (Berlian)
- `star/` (Bintang)
- `donut/` (Donat)
- `heart/` (Hati)

### D. Warna (`public/sfx/edu/warna_id/<nama>/` & `public/sfx/edu/warna_en/<nama>/`)
8 subfolder sesuai `TUNNEL_PAINT_COLORS` di `src/sim/edu.ts`:
- `red/` (Merah)
- `blue/` (Biru)
- `green/` (Hijau)
- `yellow/` (Kuning)
- `pink/` (Pink)
- `purple/` (Ungu)
- `orange/` (Oranye)
- `cyan/` (Toska)

### E. Hewan (`public/sfx/edu/hewan/<nama>/`)
4 subfolder hewan aktif di `ANIMAL_EDU_DEFS` (+ bebas tambah hewan lain nanti):
- `cow/` (Sapi — *Moo!*)
- `dog/` (Anjing — *Woof! / Guk guk!*)
- `horse/` (Kuda — *Neigh! / Hiii!*)
- `sheep/` (Domba — *Baa! / Mbek!*)

### F. Pujian, Kuis, CTA Short & Ulang Tahun (`public/sfx/edu/`)
- `pujian_id/` (`"Hebat!"`, `"Pintar!"`, `"Benar sekali!"`, `"Keren!"`)
- `pujian_en/` (`"Awesome!"`, `"Great job!"`, `"You got it!"`, `"Amazing!"`)
- `salah_id/` & `salah_en/` (`"Coba lagi ya!"`, `"Oops, try again!"`)
- `cta_short_id/` & `cta_short_en/` (`"Jangan lupa like dan subscribe!"`)
- `ultah_id/` & `ultah_en/` (`"Selamat Ulang Tahun!"`, `"Happy Birthday!"`)

---

## 5. Folder Mekanika Peta & Lingkungan (`public/sfx/dunia/`)

| Folder | Kapan Diputar Otomatis | Status Saat Ini |
| :--- | :--- | :--- |
| `trampolin/` | Lompat di trampolin | ✅ Web Audio (`playTrampolineBoing`) |
| `domino/` | Balok domino jatuh berantai | ✅ Web Audio ascending (`playDominoClack`) |
| `cuci_mobil/` | Masuk `foam_car_wash` | ✅ Web Audio (`playFoamWashBubbles`) |
| `gerbang/` | Melewati ring/pintu ayun | ✅ Web Audio (`playGateDing`, `playSwingGateWhoosh`) |
| `petir/` | Cuaca badai petir | ✅ Web Audio 3-layer (`playThunder`) |
| `kembang_api/` | Finale ulang tahun / selebrasi | ✅ Web Audio (`playFireworkBurst`) |

---

## 6. Rencana Implementasi Teknis (Setelah Struktur Disetujui)

1. **Auto-Scanner Folder (`scripts/sync-sfx.mjs`)**: Memindai rekursif `public/sfx/**/*` untuk semua ekstensi audio dan menulis `public/sfx/manifest.json` per path folder (mis. `"aksi/teriakan": [...]`, `"edu/huruf_id/A": [...]`).
2. **Live Scan Middleware**: Tambahkan endpoint live `/sfx/manifest.json` di `vite.config.ts` & `scripts/desktop-server.mjs` (sama seperti `public/music/`!) + tombol **Scan Ulang Suara** agar file baru langsung kedeteksi tanpa restart.
3. **Random Anti-Repeat Player di `StudioAudioEngine`**: Memilih acak file berbeda dari panggilan sebelumnya di folder yang sama; fallback ke Web Audio / TTS hanya jika folder tersebut masih kosong.
4. **Migrasi 13 WAV AI yang Sudah Ada**: Pindahkan `scream_*.wav`, `groan_*.wav`, `rage_*.wav`, `yelp_*.wav`, `cheer_*.wav` ke dalam folder `public/sfx/aksi/teriakan/`, `mengeluh/`, `marah/`, `kaget/`, `sorak/`.
5. **Kurangi TTS Browser**: Ubah `playLetterVoice`, `playNumberVoice`, `playShapeVoice`, `playAnimalVoice`, `playWordVoice` agar mengecek folder `public/sfx/edu/...` terlebih dahulu — begitu ada file, **TTS browser otomatis dilewati**!
