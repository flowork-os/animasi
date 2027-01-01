# Roadmap Eksekusi VClip Studio (Khusus Item Belum Selesai — Handover-Ready)

> **Catatan Arsip:** Seluruh fitur yang sudah `[x]` selesai telah dipindahkan ke **`doc/filtur.md`**:
> - **Fase 1–5** (`127` plugin / `81` aksi, `12` ekspresi, `50` paket 3D) → **`doc/filtur.md` Bagian 13**.
> - **Fase 6–14** (`248` plugin / `168` aksi, `22` kamera, `31` ekspresi, `31` peta, `11` wallpaper statis, gerak maju nyata & paralaks) → **`doc/filtur.md` Bagian 14**.
>
> **Status Dokumen:** Seluruh item **Fase 15** di bawah ini adalah **SPESIFIKASI SIAP EKSEKUSI (`[ ]`)** — **belum di-coding**. Jangan langsung mengedit kode kecuali pengguna memerintahkan mulai eksekusi / pilih sub-fase.

---

## Konteks Bisnis & Prinsip Produk (WAJIB Dipahami Agent Pengganti)

1. **Alur Tetap One-Click / Batch:** pengguna mengelola channel musik YouTube utama (~jutaan subscriber) dan konten ~500 user perusahaan (termasuk sistem banner/iklan klien). **DILARANG** memaksa pengguna mengedit manual per video.
2. **Aset Boleh Dipakai Ulang, yang Dilarang adalah *Komposisi Kaku/Mati*:** logika pengguna jelas — seperti konten gaming yang memakai ulang aset game, yang memicu kesan repetitif/template bukan penggunaan ulang pohon/jalan, melainkan **tanah, langit, tembok, posisi manusia, dan objek sekitar yang di-hardcode mati di tempat itu-itu saja**.
3. **Kunci Keunikan Utama = Pemisahan 3 Lapisan + Dunia Hidup + Wallpaper Ribuan (Gambar & Video Looping):**
   - **Layer 1 — Langit (100% dinamis, nol hardcode):** selalu berasal dari folder `public/vclip-wallpapers/` (**gambar statis maupun video looping**), plug-and-play (tambah file = otomatis masuk index; hapus file = otomatis hilang).
   - **Layer 2 — Tanah & Pemanis (100% acak, batas maksimal wajar):** terrain acak dari peta non-kids + taburan pemanis terkontrol (*pohon, batu, hewan hidup, kendaraan pemanis, banner iklan klien*) dengan *hard cap* agar **tidak nyampah** dan *exclusion radius* agar tidak menutupi aktor/kamera.
   - **Layer 3 — Manusia & Interaksi Dekat (hanya ikat objek sentuh):** karakter **hanya boleh** di-hardcode dengan furnitur/objek yang disentuh langsung (`bangku`, `kursi`, `meja`, `sofa`, `kendaraan yang dikendarai`). **DILARANG** meng-hardcode manusia dengan tanah, langit, atau rumah tertutup permanen. Setiap bangunan/ruangan **wajib punya jendela berlubang asli (kaca bening tipis)** agar wallpaper langit & dunia luar selalu tembus terlihat.

---

## Aturan Baku Teknis (Wajib Dipatuhi Semua Fase)

- **Nol Hardcode Aset/Warna:** semua adegan wajib bebas ganti map, warna baju, aksen, topi, sepatu, rambut, serta warna properti/kendaraan (`propColor`/`carColor`).
- **Satu Paket (`[PAKET: ...]`):** adegan berproperti/wahana wajib membawa paket 3D lengkap dan menyembunyikan properti pribadi yang duplikat (mis. gitar/payung di tangan).
- **Mode Animasi (`[SEKALI]` vs `[LOOP]`):** adegan aksi dramatis/perubahan keadaan wajib **`[SEKALI]`** berbasis `localSec` lalu berhenti rapi di pose akhir — **dilarang looping** dalam 1 slot.
- **Modular & Hard Cap Baris:** pure sim (`src/sim/vclip/`) terpisah dari Three.js (`src/vclip/`) & UI (`src/components/`). Hard cap **`<= 250` baris** per file (`<= 150` soft cap).
- **Deterministik (*Scrub === Export MP4*):** semua acakan berbasis `seed` & semua animasi/video wallpaper harus tersinkron terhadap `timeSec` / `localSec` (tidak mengandalkan wall-clock `Date.now()`).
- **Wajib Lulus Cek Sebelum Selesai Tiap Sub-Fase:** `npm run vclip:sync` (jika menyentuh plugin), `npm run wallpapers:sync` (jika menyentuh wallpaper), `npx --yes tsx --test src/sim/vclip/*.test.ts`, `npx tsc --noEmit` (nol error di `vclip`/`src/maps/`), `compile_applet`, dan verifikasi visual Playwright `16:9` & `9:16` (`0` console error).

---

## Fase 15 — Dunia Hidup 3 Lapisan, Video Wallpaper Plug-and-Play, Filter Universal & Jendela Tembus

### 15A. Mapping & Pengetatan Blacklist Aset yang **DIHARAMKAN** di VClip (`src/sim/vclip/worldCatalog.ts`, `src/sim/vclip/mapPool.ts`)
> **Tujuan:** tidak boleh ada satu pun objek bertema anak/edukasi/mainan/karakter game non-universal yang bocor ke VClip acak maupun *Batch*.

1. [ ] **Pertahankan blacklist yang sudah aktif** di `EXCLUDED_MAP_ASSET_IDS` (`src/sim/vclip/worldCatalog.ts`):
   - Edukasi/anak: `letter_block` (ABC), `number_block` (123), `shape_block`, `counting_tower`, `domino_block`, `birthday_cake`.
   - Fasilitas mainan anak: `color_garage`, `color_tunnel`, `foam_car_wash`, `mystery_garage`.
   - Iklan bawaan map (agar tidak bentrok banner VClip): `ad_billboard`, `branding_sign`.
   - Non-scenic darat: `cargo_trailer`, `farm_trailer`, `kapal_laut`.
   - Regex `NON_SCENIC_ASSET_RE`: `ninja`, `robot`, `monster`, `avatar`, `citizen`, `penjaga`, `penjelajah`, `satria`, `siluman`, `dino`, plus entitas hewan/pesawat/trailer statis bawaan map.
2. [ ] **Tambahkan blacklist baru yang SAAT INI MASIH BOCOR** ke `EXCLUDED_MAP_ASSET_IDS`:
   - Props mainan di `src/props/interactive/`: **`physics_ball`** (bola warna-warni), **`ring_gate`**, **`trampoline`**, **`swing_gate`**.
   - Props permukaan mainan di `src/props/surfaces/`: **`wobble_bridge`**, **`ramp`**.
   - Opsional ketat untuk tema kota/umum: `mud_puddle` & `traffic_cone` *(hanya izinkan jika map bertema jalan/konstruksi, jangan disebar acak di alam/pantai)*.
   - `barn` (`src/props/buildings/barn`): **kunci khusus tema pedesaan/ladang**, dilarang muncul di acak kota/pantai/malam.
3. [ ] **Haramkan 4 Map `kind: "kids"` + Map Mainan dari Pool Acak VClip:**
   - Dari `src/maps/registry.generated.ts`, map berlabel `kind: "kids"` yang **wajib dikeluarkan dari pool acak VClip**: **`parade_warna`**, **`tanjakan_bola`**, **`kebun_traktor`**, **`pantai_pesawat`**.
   - Kecualikan juga **`taman_dino`** & **`mega_ramp`** dari pool acak MV umum *(tetap ada di repo untuk mode game, **jangan dihapus** dari `src/maps/`, cukup filter di selector VClip!)*.
   - Gunakan helper pure sim (mis. `isVClipUniversalMap(mapId)` / `getVClipUniversalMapIds()`) + unit test yang menjamin nol map `kids`/`taman_dino`/`mega_ramp` pernah terpilih saat auto-random/batch.
4. [ ] **Audit Pool Kendaraan & Karakter (`src/sim/vclip/worldCatalog.ts`):**
   - Pisahkan `VCLIP_REAL_VEHICLE_IDS` menjadi:
     - **Universal (boleh acak umum):** `supercar_svj`, `sport_car`, `suv_g63`, `suv_offroad`, `pickup_raptor`, `city_bus`, `cargo_truck`, `gank_motor`, `police_car`, `ambulance`, `fire_truck`.
     - **Tema Khusus (JANGAN masuk acak umum):** `tank_abrams`, `tank_leopard`, `tank_merkava`, `tank_t90`, `tank_mini`, `monster_truck`, `farm_tractor`, `heavy_tractor`, `dump_truck` *(dan `kapal_laut` hanya untuk adegan laut/dermaga)*.
   - Pastikan seluruh karakter non-manusia di `src/entities/characters/` (`roblox_avatar`, `monster_titan`, `robot_unit`, `ninja_unit`, `penjaga_lampion`, `penjelajah_aurora`, `satria_bintang`, `siluman_rubah`, `citizen`) **100% terblokir** dari VClip.
5. [ ] **Kebijakan Hewan Cameo (Perlu Konfirmasi Cepat Saat Eksekusi):**
   - Hewan universal (prioritas utama): `songbird`, `owl`, `crow`, `cat`, `dog`, `horse`, `duck`, `sheep`, `frog`.
   - Hewan liar/eksotis (`lion`, `elephant`, `wolf`): default **dibatasi hanya untuk map alam/hutan/gunung/gurun** (tidak boleh nyasar di kota/kafe/pantai kota).

---

### 15B. Wallpaper Langit **Plug-and-Play** + Dukungan **Video Looping** (Gambar & Video Hidup)
> **Tujuan:** pengguna cukup **taruh file** (gambar `.png/.jpg/.jpeg/.webp` **atau video looping** `.mp4/.webm/.mov`) ke folder **`public/vclip-wallpapers/`** → otomatis ter-index ke pool acak tanpa edit manifest manual apa pun. **Hapus file** dari folder → otomatis hilang dari index & pool acak.

6. [ ] **Perluas Auto-Indexer `scripts/sync-wallpapers.mjs` (Zero Manual Manifest):**
   - Tambah ekstensi video ke `WALLPAPER_EXTS`: **`.mp4`, `.webm`, `.mov`** *(prioritaskan `.mp4` H.264 & `.webm` VP9 untuk kompatibilitas browser; beri catatan jika `.mov` gagal decode)*.
   - Tambah field baru pada `VClipWallpaperEntry` di `src/vclip/wallpapers.generated.ts` & `public/vclip-wallpapers/index.json`:
     - `kind: 'image' | 'video'`
     - `mimeType?: string` (mis. `'video/mp4'`, `'video/webm'`, `'image/png'`)
     - `durationSec?: number` *(opsional; fallback dibaca saat runtime `video.duration` jika header belum di-parse)*
     - **Catatan performa skala ribuan file:** untuk gambar tetap baca dimensi header secara ringan; untuk **video besar**, **JANGAN** `fs.readFileSync(fullPath)` seluruh isi video ke RAM hanya untuk membaca `sizeBytes`! Gunakan `fs.statSync(fullPath).size` dan baca hanya header bytes awal (atau skip `readImageSize` untuk `kind === 'video'` dengan default `1280×720` → runtime membaca `video.videoWidth` / `video.videoHeight` asli).
   - **Hapus otomatis yang bersih:** setiap kali `syncWallpapers()` jalan, output `index.json` & `src/vclip/wallpapers.generated.ts` selalu mencerminkan isi folder `public/vclip-wallpapers/` saat itu (*exact mirror*). File yang dihapus langsung hilang dari daftar & pool acak.
   - **Perkuat `wallpaperAutoIndexPlugin()` di `vite.config.ts`:**
     - Dengarkan event `add`, **`change`**, dan `unlink` di `public/vclip-wallpapers/`.
     - Tambahkan *debounce* ~`250 ms` agar saat pengguna menyalin puluhan/ratusan file wallpaper sekaligus, `syncWallpapers()` tidak jalan berkali-kali beruntun dan tidak membaca file yang masih setengah ter-copy.
     - Tetap jalan otomatis di `buildStart()`, `predev`, `prebuild`, dan perintah manual `npm run wallpapers:sync`.
   - **Pengaman *fallback* runtime:** jika seorang user pernah me-`lock` / memilih `wallpaperId` yang filenya **sudah dihapus dari folder**, `resolveActiveWallpaper()` (`src/sim/vclip/wallpapers.ts`) **wajib otomatis fallback** ke pemilihan acak dari pool terbaru (tidak boleh crash / layar hitam).
7. [ ] **Upgrade `src/vclip/skies/skyHost.ts` & `seamlessSky.ts` untuk Video Looping Hidup:**
   - Pertahankan jalur gambar statis (`buildSeamlessSkyTexture`) persis seperti sekarang.
   - Tambahkan cabang **`kind === 'video'`**:
     - Buat elemen `<video>` hidden (`muted = true`, `loop = true`, `playsInline = true`, `crossOrigin = 'anonymous'`, `preload = 'auto'`).
     - Wrap **seamless 360°** untuk video non-equirectangular (`16:9` biasa): **jangan** menampilkan garis sambungan kasar di belakang kamera! Gunakan salah satu pendekatan ringan yang konsisten:
       - *(Opsi utama direkomendasikan)*: `ShaderMaterial` / UV mirroring horizontal `uMirror = 1.0 - Math.abs((u * 2.0) % 2.0 - 1.0)` + soft horizon fog gradient langsung di fragment shader di GPU menggunakan `THREE.VideoTexture` → **nol copy canvas per frame**, ringan meski 1080p!
       - *(Equirectangular `~2:1`)*: `SphereGeometry` langsung dengan `THREE.VideoTexture` + `RepeatWrapping`.
     - **Auto-tint cahaya langit (`hemiLight`) dari video:** sampling warna rata-rata dilakukan hemat (mis. `1×` per detik atau saat ganti wallpaper memakai canvas mini `32×18`) agar warna tanah/karakter menyatu alami dengan video langit terbenam/malam/aurora.
     - **PENTING — Determinisme *Preview Scrub === Export MP4*:**
       - Saat mode playback normal berjalan (`playing`): jalankan video looping mengikuti waktu `timeSec % duration` (koreksi drift jika `|video.currentTime - target| > 0.25`).
       - Saat *scrub* manual / render frame export MP4 (frame-by-frame): `pause()`, set `video.currentTime = targetSec % duration`, tunggu frame siap (`seeked` bila perlu di pipeline export), baru render/encode frame!
     - **Manajemen Memori (Skala Ribuan Wallpaper):** batasi cache `skyHost` dengan **LRU kecil** (mis. maks `6` gambar + maks `2` `<video>` aktif) dan selalu `pause()`, hapus `src`, `load()`, dan `dispose()` saat wallpaper diganti/unmount supaya RAM/VRAM tidak bocor saat Batch 500 user!
8. [ ] **Update `src/sim/vclip/wallpapers.ts` & UI `VClipWallpaperPanel.tsx`:**
   - Tambahkan filter/opsi opsional di UI: `Semua (Gambar + Video)`, `Gambar Saja`, `Video Saja`, `Gradasi Klasik`, plus indikator badge tipe (`VIDEO` / `360°`) & tombol **Upload Custom** yang juga menerima `.mp4/.webm` lokal (`URL.createObjectURL`).
   - *Shuffle-bag* deterministik tetap bekerja otomatis mengikuti berapapun jumlah file di folder (`11`, `100`, atau `5.000+` file — nol pengulangan berdekatan).
   - Untuk skala **ribuan wallpaper**, pastikan `scripts/sync-wallpapers.mjs` tetap cepat dan `wallpapers.generated.ts` tetap ringan (atau bila >500 file, pertimbangkan `fetch('/vclip-wallpapers/index.json')` di runtime dengan `VCLIP_WALLPAPERS` sebagai snapshot awal).

---

### 15B.5 — **[PRIORITAS #1 SEJAJAR WALLPAPER]** Ratusan Angle & Spot Nyata per Map (Anti-Radius Itu-Itu Saja)
> **Keluhan Kritis Pengguna (Wajib Dituntaskan, Jangan Diulang!):** Kita punya **30+ peta** (`25` universal), tetapi hasil selama ini masih selalu terasa mengambil **radius & framing yang itu-itu saja**.
> **Akar Masalah Nyata yang Sudah Ditemukan di Kode:**
> - `src/sim/vclip/mapSpots.ts` baris 72: grid hanya `7×7`, `scenic_prop` dipaksa `propCount <= 20` di jarak tetap `13m` menghadap ke pusat `(0, 0)`, dan `yawIndex` dikunci hanya **8 sudut kasar (`45°`)**; saat `carAction`, `spread = 0` & arah dikunci mati.
> - `src/vclip/stages/realMapBuilder.ts` baris 158–160: prop midground dipotong ketat `9–58m` (jarang ada *foreground framing* alami di `2.5–8m` tepi frame).
> - `src/vclip/cameras/`: kamera selalu mengorbit `(0, ~1.2, 0)` pada radius sempit yang hampir seragam (`~3–8m`) dan FOV hampir sama — sehingga meski pindah koordinat spot di map, **rasa jarak, ketinggian, lensa, & komposisinya tetap kelihatan sama!**

8b. [ ] **Upgrade Generator Spot & Arah Kontinu (`src/sim/vclip/mapSpots.ts`, `mapSpotsMath.ts`):**
    - Perluas kepadatan sampling spot lintas seluruh `terrain.size` (termasuk **puncak bukit/elevasi, lembah, tepi air kiri/kanan/jauh, tikungan jalur, celah antar pohon/gedung, & sudut ekstrem**) — bukan cuma `7×7` menghadap `(0,0)`.
    - **Lepas kunci `8` arah kasar (`45°`):** gunakan **azimuth kontinu `0°–360°`** (`seed`-deterministik, anti-repeat selisih minimal `>= 35°` antar segmen berurutan!).
    - **Scenic framing multi-arah:** untuk tiap pohon/gedung/batu *scenic*, buat spot dari **beberapa sudut & jarak (`6m / 12m / 22m / 36m`)** — melihat *melewati*, *menyamping*, *dari belakang*, atau *menuju* objek, **bukan selalu menghadap ke `(0,0)`**.
    - Untuk adegan mobil/jalan/lari: dukung **banyak posisi sepanjang jalur (`t = 0.05..0.95` kontinu, + balik arah jalur)** dan **offset sisi jalan (`kiri / tengah / kanan`)**.
8c. [ ] **Matriks *Angle Profile* Nyata — Jarak, Ketinggian, Pitch & Lensa (FOV) Berbeda Drastis (`src/sim/vclip/angleProfiles.ts` + `src/vclip/cameras/`):**
    - Pisahkan pilihan **profil jarak/lensa** dari posisi spot agar **1 map = ratusan kombinasi angle nyata**, terbagi ke **7 kelas framing kontras**:
      1. **`ultra_wide_vista`:** jarak `18–36m`, FOV `44–58°`, horizon rendah — karakter terlihat kecil di tengah dunia/peta luas & langit wallpaper raksasa.
      2. **`elevated_aerial`:** tinggi `8–22m`, pitch `-20° s/d -48°`, sapuan panorama map.
      3. **`low_hero_wormeye`:** tinggi `0.35–0.85m`, mendongak `+8° s/d +20°` (menampilkan tinggi pohon/gedung + langit video).
      4. **`side_long_lens`:** jarak `10–20m` menyamping, **FOV sempit `24–34°`** (efek kompresi lensa film *telephoto*).
      5. **`medium_story`:** jarak `4.5–9m`, FOV `38–48°` (*rule of thirds* — aktor tidak selalu di tengah!).
      6. **`closeup_emotion`:** jarak `1.6–2.8m`, FOV `30–38°` (fokus ekspresi wajah 31 emosi).
      7. **`foreground_frame`:** ada elemen tepi (`2.2–4.5m` kiri/kanan luar sumbu wajah) agar kamera mengintip/menyibak lewat objek sekitar menuju aktor.
    - **Terapkan *Rule of Thirds* & *Horizon Offset*:** geser target kamera (`lookAt`) kiri/kanan/atas/bawah halus secara deterministik — karakter **tidak selalu dipaku di titik mati tengah layar**.
8d. [ ] **Aturan Keras Anti-Radius Sama (`cut[N]` vs `cut[N-1]`):**
    - Dua jendela `4/8/12/16/20/24` dtk berurutan **WAJIB berbeda** pada minimal 3 dimensi sekaligus: *(1) `spot` / zona map, (2) kelas `angleProfile` (jarak & elevasi), (3) `azimuth` selisih `>= 35°`, dan (4) `FOV`*.
    - Di Storyboard Per-Sesi (**15G**), tambahkan pilihan cepat **Angle Class** (`Auto Acak`, `Ultra Wide`, `Drone/Tinggi`, `Low Angle`, `Long Lens`, `Medium`, `Close-Up`, `Foreground Frame`) + tombol **`Acak Angle Baru`**.
8e. [ ] **Verifikasi Visual Wajib Anti-Radius:** render screenshot `16:9` & `9:16` dari **1 map yang sama** dalam 6 slot berurutan → pastikan secara visual terlihat jelas beda **jarak (jauh/sedang/dekat), ketinggian (rendah/mata/tinggi), arah hadap, dan bagian map yang disorot**, `0` clipping terrain, dan `0` pohon menutupi wajah aktor!

---

### 15C. Pemisahan 3 Lapisan: Tanah Acak + *Scatter* Pemanis Terkontrol (Batas Max Wajar, Anti-Nyampah)
> **Tujuan:** tanah tidak pernah di-hardcode ke karakter/setpiece, dan setiap shot terasa kaya & unik tanpa membuat frame penuh sampah / berat.

9. [ ] **Pisahkan Pilihan Tanah dari Karakter & Adegan (`src/sim/vclip/groundPool.ts` + `realMapBuilder.ts`):**
   - Ambil *ground/terrain* acak dari seluruh peta **non-kids / universal** (tekstur, warna, kontur, dan ada/tidaknya air).
   - Tambahkan opsi **`auto` / *Lock Tanah*** bila pengguna ingin mengunci 1 jenis tanah tertentu (nol hardcode).
   - Pastikan **fallback stage** (`src/vclip/stages/index.ts`) tidak memaksa aspal/trotoar kota ketika adegan bukan jalan raya/mobil.
10. [ ] **Engine *Scatter* Pemanis Terkontrol (`src/sim/vclip/sceneryScatter.ts` + `src/vclip/stages/sceneryScatterHost.ts`):**
    - Susun objek pemanis **deterministik berbasis `(seed, slotIndex, mapId)`** dengan **HARD CAP** ketat agar rapi dan ringan:
      - **Tanaman / Pohon / Batu (`src/props/nature/`: `oak_tree`, `pine_tree`, `perimeter_tree`, `rock_cluster`):** maks **`6–10`** unit per shot (variasi skala & rotasi halus, dilarang saling tumpuk).
      - **Kendaraan Pemanis (`src/entities/vehicles/` khusus daftar *Universal*):** maks **`1–2`** unit (posisikan di sisi/kejauhan ≥ `9m`, atau bergerak melintas di lajur samping!).
      - **Banner Iklan Klien (`ads/index.ts`):** maks **`1–2`** slot alami per shot. **WAJIB:** jika kampanye klien kosong, **sembunyikan billboard** (jangan tampilkan teks placeholder `ADVERTISE HERE` di output final).
      - **Hewan Hidup:** maks **`1–2`** ekor per shot (lihat 15E).
      - **Objek Langit Hidup:** maks **`1–3`** objek per shot (lihat 15E).
    - **Zona Larangan (*Exclusion Zone*):**
      - Radius bebas di sekitar aktor utama (`r >= 4.2m`) dan koridor depan kamera → **dilarang** ada pohon/tiang/banner menutupi wajah karakter atau menabrak mobil/aksi.
      - Objek pemanis wajib ikut **scroll `-Z` / paralaks** saat adegan berjalan, berlari, atau mengemudi (menyambung mekanisme `Fase 14` di `realMapMotion.ts`).

---

### 15D. Jendela Rumah & Ruangan **WAJIB Tembus** ke Background (Bukan Lukisan Palsu!)
> **Tujuan:** saat adegan berada di rumah/kamar/kafe/perpustakaan/kereta, **background dunia luar + sky wallpaper (gambar/video) + cuaca + objek langit hidup** harus **beneran kelihatan tembus** lewat jendela!

11. [ ] **Rombak `src/props/buildings/house/model.ts`:**
    - Saat ini (`baris 32–36 & 112–135`) seluruh jendela menggunakan kotak kuning solid (`glowWinMat`).
    - Ganti dinding fasad dengan **bukaan jendela berlubang asli** (`THREE.Shape` + `shape.holes` atau konstruksi 4 segmen dinding mengelilingi lubang) + **kaca transparan tipis** (`MeshPhysicalMaterial` / `MeshStandardMaterial` dengan `transparent: true, opacity: 0.18–0.28, roughness: 0.08`) sehingga interior/langit di belakangnya terlihat jelas (bisa diberi siluet kusen/gorden tipis di tepi).
12. [ ] **Rombak Setpiece Interior di `src/vclip/setpieces/` (Hapus Dinding Solid & Langit/Bulan Palsu):**
    - **`bedroomWindow.ts`:** hapus `backWall` solid + `winGlow` (`nightSkyMat`) + lingkaran `moon` palsu → ganti jadi dinding berlubang jendela asli (4 panel atau `ExtrudeGeometry` dengan `holes`) + kaca bening tipis + tirai goyang di sisi kiri-kanan, **lantai tetap tanpa memblokir langit luar**.
    - **`nightCafe.ts`:** hapus `backWall` solid + `winBack` lukisan bokeh statis (`makeCafeWindowTex()`) → ganti jadi bukaan jendela kafe lebar + kaca tipis transparan yang menampakkan **pohon/lampu/hewan/sky wallpaper asli** di luar.
    - **`warmLibrary.ts`:** hapus `backWall` solid + `winGlow` (`#1e293b`) → ganti jadi jendela lengkung berlubang asli transparan.
    - **`trainSunset.ts`:** hapus `sunsetBack` `PlaneGeometry` `skyMat` & kaca solid `doorWin` → ganti jendela gerbong terbuka kaca tipis agar **map luar & video/gambar wallpaper langit** benar-benar melintas di luar gerbong!
    - **`neonKonbini.ts`:** hapus langit hardcoded `sky` & kaca depan solid `windowGlow` → ubah jadi kaca transparan agar sky wallpaper & cahaya luar menyatu.
    - **Lepas Ketergantungan Manusia terhadap Lantai/Rumah Permanen:** di `vclipStage.ts` / `setpiecesHost`, saat sebuah aksi hanya membutuhkan furnitur sentuh (`bangku`, `kursi`, `meja`, `sofa`), **tidak boleh** memaksa memunculkan tembok/lantai/langit tertutup bawaan setpiece kecuali user/director memang memilih adegan ruang interior (dan itupun jendelanya wajib tembus!).

---

### 15E. Objek Bernyawa & Kendaraan Langit **WAJIB Bergerak** (Nol Mematung!)
> **Tujuan:** tidak ada lagi hewan/burung/pesawat/balon udara yang cuma diam mematung atau mantul naik-turun `3 cm` di 1 koordinat.

13. [ ] **Pecah `src/vclip/vehicles/cameoHost.ts` menjadi *Multi-Living Ambient Host* (`src/vclip/ambient/`):**
    - Saat ini `cameoHost.ts` hanya merender 1 entitas (`cameoEntityId`), menyembunyikannya saat `setpieceActive`, dan untuk hewan/mobil darat **membekukannya di `(3.25, y, -2.6)`**.
    - Buat host baru yang bisa menampilkan **layer langit (`1–3` objek)** + **layer darat (`1–2` objek)** secara bersamaan (tetap tampil terlihat dari jendela transparan saat adegan interior!).
14. [ ] **Traffic Langit Hidup (Tidak Mengganggu Fokus Utama):**
    - Tambahkan **`hot_air_balloon`** (manfaatkan aset `src/props/interactive/hot_air_balloon/`!) ke pool langit bergerak bersama **`prop_plane`**, **`light_jet`**, **`helicopter`**, dan burung (**`songbird`**, **`owl`**, **`crow`**).
    - Pola gerak deterministik berbasis `timeSec` & `seed`:
      - **Balon udara (`hot_air_balloon`):** melayang pelan di kejauhan (`y = 9–22m`, `z = -24 s/d -75m`), naik-turun halus, berputar lambat, warna kain bervariasi mengikuti `seed`/palet.
      - **Pesawat / Jet / Heli:** melintas diagonal jauh di atas cakrawala (`y = 14–32m`, baling-baling/rotor berputar).
      - **Burung (`songbird`, `owl`, `crow`):** terbang melengkung dalam kelompok kecil (`2–5` ekor), **dengan animasi kepak sayap nyata** (mencari mesh sayap / rig flap deterministik).
15. [ ] **Hewan Darat Hidup (Benar-benar Berjalan/Bergerak di Jalurnya):**
    - Dilarang diam di 1 titik! Buat jalur *patrol / roam / trot* deterministik di sisi kanan/kiri/belakang aktor (`|x| >= 4.5m` atau `z <= -5m`), lengkap dengan:
      - Perpindahan posisi maju mengikuti arah hadap (`rotation.y = atan2(dx, dz)`).
      - Animasi ayun kaki/kepala/ekor (memakai rig bagian tubuh dari `src/entities/animals/` — bukan sekadar `position.y += sin * 0.03`).
      - Jika mode adegan utama sedang berjalan/mengemudi (`scrollZ > 0`), ikut kompensasi scroll dunia agar posisi terlihat realistis (*tidak sliding*).
16. [ ] **Kendaraan Pemanis Bergerak:**
    - Untuk kendaraan pemanis di jalur samping/latar, gerakkan melintas tenang (bukan patung parkir) dengan roda berputar selaras jarak tempuh, warna acak non-bentrok dengan mobil utama.

---

### 15F. Mesin Acak Independen per Jendela (`4 / 8 / 12 / 16 / 20 / 24` detik) & Random Warna per Sesi
> **Tujuan:** setiap kali *cut window* berpindah (rumus `resolveChaosCutWindow`: `4 / 8 / 12 / 16 / 20 / 24` dtk), **seluruh lapisan lingkungan diacak ulang secara independen**; dan setiap **sesi baru / One-Click / lagu Batch**, **warna baju, aksesoris, & kendaraan wajib ikut teracak** (tetap patuh saklar *lock* user).

17. [ ] ***Shuffle-Bag* Independen per Lapisan (Anti-Pasangan Tetap):** pisahkan *salt* & antrean acak untuk masing-masing lapisan (`LANGIT`, `TANAH/MAP`, `SPOT + YAW`, `POHON/BATU`, `HEWAN HIDUP`, `TRAFFIC LANGIT`, `KENDARAAN PEMANIS`, `BANNER IKLAN`, `CUACA`, `AKSI`, `KAMERA`) agar tanah tertentu **tidak pernah terikat** pada langit, hewan, atau objek tertentu.
18. [ ] **Aturan Anti-Ulang Berurutan (`cut[N] !== cut[N-1]`) & *Cooldown* Pool:** setiap pindah jendela `4/8/12/16/20/24` dtk, lapisan *Langit*, *Tanah*, *Arah Kompas (`yaw`)*, *Hewan*, dan *Kamera* **wajib berbeda** dari jendela sebelumnya (kecuali di-*lock* user). Simpan *cooldown* `N` item terakhir agar jarak kemunculan ulang tetap jauh.
19. [ ] **Pengetatan Keunikan Pembuka (`0:00` *Intro*):** catat fingerprint kombinasi pembuka *(Langit + Tanah + Spot + Objek Hidup + Kamera Intro)* ke riwayat *anti-duplicate* agar *Batch* 500 user tidak pernah punya 5–10 detik pertama yang kembar.
20. [ ] **Evolusi *Mid-Cut* untuk Jendela Panjang (`16 / 20 / 24` dtk):** adegan & tanah tetap utuh selama 1 jendela, namun tiap **`4–8` detik** di dalamnya wajib ada *micro-beat* — ganti *angle* kamera (mis. `wide` → `foreground_prop_reveal`), hadirkan traffic langit baru (balon udara/pesawat/burung), atau geser jalur hewan hidup agar shot panjang tidak terasa mati.
21. [ ] **Pengganda Variasi Wallpaper per Jendela (`rotation` + `flip` + `video startOffset`):** acak `rotationOffset` (`0°–360°`) & *mirror flip* tiap jendela agar 1 file wallpaper terasa seperti banyak sudut berbeda; untuk **video looping**, acak detik mulai (`startOffset = hash % duration`) — bukan selalu mulai dari `0:00` — dan sinkronkan terhadap `timeSec` (*scrub === export MP4*).
22. [ ] ***Auto Color-Bridge* (Acak Bebas Tapi Tetap Nyatu):** ambil warna dominan horizon dari wallpaper aktif (gambar/video) lalu *blend* tipis (`15–30%`) ke kabut (`fog`), `hemiLight`, dan tint tanah agar kombinasi acak ekstrem sekalipun tetap terlihat satu dunia sinematik (bukan tempelan *green screen*).
23. [ ] **Random Wajib Warna Baju, Aksesoris & Kendaraan per Sesi (`randomRoll.ts`, `batchAdapter.ts`, `VClipStudioView.tsx`):**
    - Setiap **sesi baru / klik *Acak Unik* / lagu *Batch*** (kecuali bagian yang di-*lock* user!), wajib merandom:
      - **Baju & Kain:** model baju (`outfitId`), warna utama baju, celana/bawahan, warna aksen (`accentColor`), dan pola kain (`wardrobePatternId`).
      - **Aksesoris Karakter:** topi (`hatId` + warna topi), sepatu (`shoeId` + warna sepatu), properti tangan (`propId` + `propColor`), serta warna rambut (`hairColor`) — berlaku pula untuk karakter pasangan (`duo`) agar beda dan serasi.
      - **Kendaraan:** model & warna kendaraan utama (`vehicleId`, `carColor`), warna kendaraan pemanis di latar, serta warna wahana/properti kendaraan (motor, sepeda, balon udara).
    - **Harmoni & Kontras:** jaga agar warna baju tidak tenggelam sama persis dengan tanah/langit dominan, dan cegah kombinasi palet baju + kendaraan yang sama dipakai di 2 sesi berturut-turut (*session anti-repeat*).
    - **Patuh *Lock*:** jika user mengunci item/warna tertentu (mis. warna seragam brand klien), acak otomatis melewati bagian yang terkunci.

---

### 15G. Storyboard Per-Sesi (Override Opsional per Kartu Segmen)
> **Tujuan:** pengguna tetap bisa klik **One-Click** (*auto-default* oleh mesin acak **15F**), tetapi kapan pun ingin mengatur 1 segmen tertentu di `VClipStoryboardTab.tsx`, semua aspek segmen itu — **map/tanah, langit (gambar/video), warna baju, aksesoris, aksi (`berlari`, `berjalan`, `naik mobil`, dll.), kendaraan, hewan/traffic langit** — bisa diubah **per segmen/sesi** tanpa merusak segmen lain.

24. [ ] **Skema `segment.overrides?` Opsional (`src/sim/vclip/types.ts`, `src/sim/vclip/storyboard.ts`):** default `undefined` (100% otomatis dari **15F**). Saat user mengubah 1 field pada kartu segmen, simpan hanya field tersebut sebagai override terkunci (`worldMapId`, `wallpaperMode/Id/rotation`, `outfitId`, `shirtColor`, `pantsColor`, `accentColor`, `hatId/Color`, `shoeId/Color`, `propId/Color`, `hairColor`, `vehicleId`, `carColor`, `ambientAnimal`, `ambientSky`, `weather`, `colorGrade`, `camera`, `action`, `setpieceId`, `spotZone/Offset`).
25. [ ] **Filter Peta Universal di Dropdown Storyboard (`VClipStoryboardTab.tsx`):** ganti `MAP_IDS` mentah menjadi daftar map universal dari **15A** sehingga 4 map `kids` (`parade_warna`, `tanjakan_bola`, `kebun_traktor`, `pantai_pesawat`) serta `taman_dino`/`mega_ramp` **tidak muncul** di dropdown VClip.
26. [ ] **Kartu Segmen Informatif & Aksi Cepat:** tampilkan label + waktu + durasi (`4/8/12/16/20/24 dtk`), *dot* warna baju, nama aksi, nama map, badge tipe langit (`IMG`/`VID`), ikon 🔒 saat ada override/kunci, plus tombol **`Reset ke Auto`**, **`Acak Ulang Segmen Ini` (🎲)**, **`Kunci Segmen`**, dan **`Terapkan ke Semua`** (khusus kategori yang dipilih, mis. warna baju/kendaraan).
27. [ ] **Filter Cepat Kategori Aksi (`168` aksi):** tambahkan chip filter di atas dropdown aksi (`Semua` | `Jalan` | `Lari` | `Mobil` | `Duo` | `Panggung` | `Dramatis` | `[SEKALI]`) agar pengguna tidak perlu scroll daftar panjang.
28. [ ] **Tata Letak 3 Baris Rapi (`VClipStoryboardTab.tsx` + pecah sub-komponen agar `<= 250` baris):**
    - Baris 1 — **Dunia:** Tanah/Map + Spot + `Acak Spot`, Langit/Wallpaper (`Auto` / `Video` / `Gambar` / pilih file / `Gradasi`) + Rotasi, Cuaca, Color Grade, Pemanis Hidup (`Hewan`, `Traffic Langit`).
    - Baris 2 — **Aksi & Kamera:** chip kategori + Aksi + Kamera + Setpiece (jendela tembus).
    - Baris 3 — **Gaya Karakter & Kendaraan Segmen:** model & warna baju, aksesoris (topi, sepatu, prop, rambut), model & warna kendaraan, + tombol `Ikuti Warna Sesi Utama`.

---

### 15H. Perbaikan 5 Bug Kritis Temuan Pengguna (**PRIORITAS TINGGI**)
> **Catatan:** 5 bug nyata dari hasil uji langsung pengguna — **belum diperbaiki**, dicatat detail untuk dieksekusi segera setelah pengguna mengizinkan.

29. [ ] **BUG #1 — Kepala Menembus Kap Atas Mobil (`src/vclip/vehicles/buildVehicle.ts`, `src/vclip/vehicles/*/index.ts`):**
    - *Gejala:* pada beberapa model mobil, kepala karakter (atau topi) menembus/muncul keluar atap kabin saat adegan naik mobil.
    - *Akar masalah & target perbaikan:* audit **`seatY` vs tinggi atap kabin + tinggi total kepala/topi** untuk seluruh **11 model kendaraan** (`pickup_retro`, `kei_car`, `suv`, `hatchback`, `sedan`, `wagon`, `convertible`, `coupe`, `campervan`, `van`, `muscle_classic`). Turunkan `seatY`/posisi duduk karakter (`hipY` & tekukan kaki rapi di dalam kabin) atau naikkan tinggi pilar & atap kabin dengan *headroom clearance* minimal **`>= 0.14m` di atas puncak rambut/topi** (kecuali `convertible` yang atapnya memang terbuka `openTop`). Wajib lolos uji visual screenshot samping & 3/4 semua 11 mobil.
30. [ ] **BUG #2 — Adegan di Kereta & Dalam Ruangan Tidak Ada Wallpaper (`src/vclip/setpieces/{trainSunset,bedroomWindow,nightCafe,warmLibrary,neonKonbini}.ts`, `src/vclip/actions/duoBatch7Props.ts`, `src/engine/vclip/vclipStage.ts`):**
    - *Gejala:* saat masuk adegan kereta (`duo_train_ride` / `train_sunset`) maupun ruangan dalam (`bedroom_window`, `night_cafe`, `warm_library`, `neon_konbini`), wallpaper langit hilang/tertutup tembok atau lukisan palsu.
    - *Target perbaikan:* terpadu dengan **15D** — hapus seluruh bidang langit/bokeh palsu (`sunsetBack`, `winGlow`, `winBack`, `doorWin`, `sky` hardcoded), lubangi dinding jendela asli + kaca transparan tipis, dan **pastikan `skyWallpaperHost` + ambient langit tetap aktif & terlihat** di `vclipStage.ts` saat `setpieceActive && isInterior`.
31. [ ] **BUG #3 — Adegan Terlalu Banyak Berdiri (`src/sim/vclip/sceneSelector.ts`, `src/vclip/actions/*/manifest.json`):**
    - *Gejala:* hasil acak One-Click terasa didominasi adegan berdiri diam/ayun di tempat.
    - *Target perbaikan:* tambahkan klasifikasi **`posture / motionType`** (`standing | walking | running | driving | riding | sitting | leaning | performance | dramatic_prop`) pada seleksi *weighted roulette* di `sceneSelector.ts` + **penalti anti-berdiri berturut-turut** (maks `1–2` slot berdiri berturut-turut; seimbangkan porsi adegan dinamis: jalan, lari, mobil/kendaraan, duduk, naik wahana, aksi properti dramatis, dan panggung/instrumen) + unit test distribusi postur lintas 60 lagu!
32. [ ] **BUG #4 — Adegan Naik Tangga Kaki Tidak Nempel Tangga (`src/vclip/actions/climb_rooftop_stairs/index.ts`, `src/vclip/actions/soloBatch10Props.ts`):**
    - *Gejala:* saat `climb_rooftop_stairs` dimainkan, telapak kaki karakter melayang / menembus anak tangga.
    - *Target perbaikan:* baca dimensi asli tiap anak tangga dari `soloBatch10Props.ts` (`rStairs`: tinggi trap `stepH`, kedalaman trap `stepD`, jumlah `5` trap, posisi `z0` & `y0`) → sinkronkan **`root.position.y`, `root.position.z`, siklus angkat lutut, dan tinggi telapak kaki** secara eksak memakai `localSec` (`[SEKALI]`, dilarang looping!) sehingga setiap kaki menapak persis di permukaan atas trap `i` sebelum pindah ke trap `i+1`. Verifikasi close-up samping di frame `0%`, `25%`, `50%`, `75%`, `100%`.
33. [ ] **BUG #5 — Adegan Naik Kuda Hancur & Tidak Realistis (`src/vclip/actions/duo_horse_ride/index.ts`, `src/vclip/actions/duoStaging.ts`, `src/vclip/actions/duoPropsHost.ts`):**
    - *Gejala:* visual kuda & posisi dua karakter di `duo_horse_ride` tampak rusak/tidak proporsional dan tidak realistis.
    - *Target perbaikan:* **ganti total** model kuda primitif dengan **rig hewan asli `src/entities/animals/horse/`** (skala proporsional terhadap tinggi manusia!), tambahkan pelana (*saddle*) + tali kekang terhubung ke tangan depan + animasi langkah/derap kaki kuda nyata (`4` kaki fase trotting/gallop + anggukan kepala/ekor), serta perbaiki duduk *straddle* kedua karakter (`duoStaging.ts`: paha mengapit badan kuda, betis turun di sisi samping, pinggul menempel di atas pelana, tidak menembus perut/leher kuda, maju bergerak dengan *scroll `-Z`*!). Verifikasi visual close-up samping & depan (`16:9` & `9:16`).

---

### 15I. Catatan Ide Tambahan (Opsional / Parkir untuk Diskusi Lanjutan)
> *Item di bawah ini **bukan prioritas utama Fase 15** — disimpan sebagai catatan bila nanti masih dibutuhkan setelah 15A–15H selesai.*
- [ ] **Mode `Atmospheric Scenery` (tanpa karakter):** khusus variasi video klip *ambient/lo-fi* yang fokus langit video + tanah + objek hidup + lirik.
- [ ] **Auto *Visual DNA* Lirik & Title Card per User (Skala 500 User):** posisi/font/warna lirik & gaya *intro title* / *ending slate* otomatis beda deterministik per `hash(userId/brand)` agar tidak selalu teks kuning tengah bawah.
- [ ] **Variasi *Overlay* EQ & Bingkai:** bar titik EQ bawah opsional/acak (bersih / *ring* / *bars*), *letterbox* opsional (*full `16:9`* / *`2.39:1`*).
- [ ] **Variasi Proporsi/Siluet Karakter & *Pacing* BPM:** beda tinggi/bahu/rambut/*silhouette-only*, serta ritme cut `8–12 dtk` (*ballad*) vs `2–4 dtk` (*upbeat*).
- [ ] **Suntikan Aset Klien Nyata (*Hybrid Media*):** folder auto-index B-roll / cover lagu / logo brand klien untuk disisipkan otomatis saat batch.

---

## Ringkasan File Kunci untuk Agent Pengganti (Peta Cepat)

| Area | File Penting | Catatan |
|---|---|---|
| Filter blacklist & entity/map pool | `src/sim/vclip/worldCatalog.ts` | Tambah `physics_ball`, `ring_gate`, `trampoline`, `swing_gate`, `wobble_bridge`, `ramp`; pisah kendaraan universal vs khusus |
| Daftar seluruh 31 map | `src/maps/registry.generated.ts` | 4 map `kind: "kids"` = `parade_warna`, `tanjakan_bola`, `kebun_traktor`, `pantai_pesawat` (plus `taman_dino`, `mega_ramp`) |
| Auto-index wallpaper | `scripts/sync-wallpapers.mjs`, `vite.config.ts` | Tambah `.mp4/.webm/.mov`, `statSync` (jangan `readFileSync` full video), event `add/change/unlink` + debounce |
| Logika pemilihan wallpaper | `src/sim/vclip/wallpapers.ts` | Tambah `kind: 'image' \| 'video'`, fallback jika `wallpaperId` yang di-lock sudah dihapus |
| Render sky wallpaper & video | `src/vclip/skies/skyHost.ts`, `src/vclip/skies/seamlessSky.ts` | Cabang `THREE.VideoTexture` + mirror UV shader + sync `currentTime` (*scrub === MP4*) + LRU cache |
| UI wallpaper | `src/components/vclip/VClipWallpaperPanel.tsx` | Filter gambar/video, badge tipe, upload `.mp4/.webm` lokal |
| Builder tanah & gerak | `src/vclip/stages/realMapBuilder.ts`, `realMapHost.ts`, `realMapMotion.ts`, `src/sim/vclip/motion.ts` | Scatter pemanis terkontrol + exclusion radius + scroll `-Z` |
| Spot & ratusan angle map | `src/sim/vclip/mapSpots.ts`, `src/sim/vclip/mapSpotsMath.ts`, `src/sim/vclip/angleProfiles.ts`, `src/vclip/cameras/` | Prioritas #1 sejajar wallpaper: azimuth `0°–360°`, 7 kelas framing (`1.6m`–`36m`, FOV `24°–58°`), *rule of thirds*, anti-radius sama berturut-turut |
| Rumah & setpiece jendela | `src/props/buildings/house/model.ts`, `src/vclip/setpieces/{bedroomWindow,nightCafe,warmLibrary,trainSunset,neonKonbini}.ts` | Ubah dinding solid + lukisan jendela palsu menjadi **lubang jendela asli + kaca bening tipis** |
| Ambient hidup (hewan/udara/kendaraan) | `src/vclip/vehicles/cameoHost.ts` → pecah ke `src/vclip/ambient/` | Tambah `hot_air_balloon`, kepak sayap burung, jalan/animasi kaki hewan darat, tampil meski interior (terlihat lewat jendela) |
| Banner iklan klien | `src/vclip/ads/index.ts` | Sembunyikan jika kosong (**dilarang** `ADVERTISE HERE` di export final) |
| Acak sesi & warna | `src/sim/vclip/randomRoll.ts`, `src/sim/vclip/batchAdapter.ts`, `src/sim/vclip/chaosDirector.ts` | *Shuffle-bag* independen per lapisan (`4/8/12/16/20/24` dtk) + random warna baju, aksesoris & kendaraan per sesi (patuh *lock*) |
| Storyboard per sesi | `src/components/vclip/tabs/VClipStoryboardTab.tsx`, `src/sim/vclip/storyboard.ts`, `src/sim/vclip/types.ts` | `segment.overrides?` opsional per kartu + filter aksi cepat + tombol Reset/Acak/Kunci/Terapkan ke Semua |
| Bug mobil / tangga / kuda / postur | `src/vclip/vehicles/buildVehicle.ts`, `src/vclip/actions/climb_rooftop_stairs/index.ts`, `src/vclip/actions/soloBatch10Props.ts`, `src/vclip/actions/duo_horse_ride/index.ts`, `src/vclip/actions/duoStaging.ts`, `src/vclip/actions/duoPropsHost.ts`, `src/sim/vclip/sceneSelector.ts` | Clearance kap mobil (`seatY` vs roof), foot-contact tangga `rStairs`, remake `duo_horse_ride` pakai rig asli `src/entities/animals/horse/`, dan anti-berdiri berturut-turut |
| Orkestrasi stage | `src/engine/vclip/vclipStage.ts` | Hubungkan 3 lapisan + sync `scrollZ`, `timeSec`, `skyWallpaperHost` saat interior, dan `ambientHost` |

---

# Rumus Director Adegan (Everything is Plugin)

## Prinsip yang Tidak Diubah
- Rumus durasi acak kelipatan 4 detik (`4 / 8 / 12 / 16 / 20 / 24` detik) di `resolveChaosCutWindow` tetap utuh.
- Koleksi peta universal (**`25`** dari `31` setelah filter `kids`/mainan; aset asli di `src/maps/` **tidak dihapus**), **`14` setpiece**, dan seluruh wallpaper gambar/video di `public/vclip-wallpapers/` tetap utuh.
- Prinsip **Everything is Plugin**: setiap adegan adalah plugin mandiri dengan `manifest.json` (`<= 150` baris soft cap / `<= 250` baris hard cap, pure sim terpisah dari 3D & UI).
- Aturan selingan wajib **`memory_duo`** (1–2× per lagu, tidak pernah berurutan, *flashback veil* saat solo) tetap utuh.

## Rumus Pemilihan Adegan per Slot
```text
skor(adegan) = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang
```
- **Anchor / Netral:** ~30–35%
- **Memori 1 Orang:** ~30–35%
- **Memori 2 Orang — Selingan Wajib:** ~15–20%
- **Ledakan Emosi / Panggung Reaktif Musik:** ~12–18% (melonjak saat *Chorus* / energi tinggi)
- **Pemilihan Kandidat:** *weighted random roulette* deterministik per `seed` sehingga seluruh **`168` aksi / `22` kamera (`248` plugin)** tampil adil.
