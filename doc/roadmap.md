# Roadmap Eksekusi VClip Studio — Fase 16: Wallpaper-First Stage (66% Tanah / 34% Wallpaper)

> **Catatan Arsip:** Seluruh fitur yang sudah `[x]` selesai telah dipindahkan ke **`doc/filtur.md`**:
> - **Fase 1–5** (`127` plugin / `81` aksi, `12` ekspresi, `50` paket 3D) → **`doc/filtur.md` Bagian 13**.
> - **Fase 6–14** (`248` plugin / `168` aksi, `22` kamera, `31` ekspresi, `31` peta) → **`doc/filtur.md` Bagian 14**.
> - **Fase 15A–15H + Audit + Rasio `16:9 / 9:16 / 21:9`** (`65` wallpaper ter-index, 7 kelas framing, scatter pemanis, jendela tembus, ambient hidup, perbaikan bug mobil/kereta/tangga/kuda/meteor) → **`doc/filtur.md` Bagian 15**.

---

## Aturan Lama yang TETAP Berlaku (TIDAK Dihapus!)

> Seluruh aturan lama tetap tersimpan utuh di dokumen aslinya dan **tetap wajib dipatuhi bersama Fase 16**:
> - **`doc/WASIAT.md` (8 Prioritas Tertinggi):** framing ideal YouTube Shorts `9:16`, anti-pola & wajib unik, pakai map yang sudah ada & acak saat looping, banner reklame selalu ada (jangan spam), buat serealistis mungkin, plus hook/closing untuk mode kuis.
> - **`doc/goldenrules.md` (Arsitektur Nano-Modular):** `1 file = 1 fungsi`, soft cap `<= 150` / hard ceiling `<= 250` baris, pure sim (`src/sim/vclip/`) terpisah dari Three.js (`src/vclip/`), deny-by-default manifest & unit test `node:test`.
> - **`doc/filtur.md` Bagian 13–15 (Fase 1–15H):**
>   - **Rumus lama tetap utuh:** `sceneSelector.ts` (2-stage roulette `168/168`), `storyArcTemplates.ts`, durasi cut `4/8/12/16/20/24` dtk, rasio solo/duo, dan exact `1×` shot billboard reklame.
>   - **14 Setpiece + 31 Map Asli tetap dipakai:** adegan non-mobil (rumah, kamar, perpustakaan, balkon, kereta, halte, kafe, minimarket, panggung, taman, dermaga, pantai, rooftop) **TIDAK boleh dilempar ke jalan raya** — lihat **`doc/mapping-lokasi.md`**.
>   - **Jendela tembus & Living Ambient (15D–15E):** wallpaper image/video asli (`34%` atas) tetap tampil di balik jendela setpiece/langit (bukan langit hardcode template lama).
>   - **Blacklist anak/edukasi (15A):** blok `ABC`, angka `123`, & 4 map `kids` tetap diblokir dari VClip; khusus bola warna, ayunan, & kursi hanya boleh di bahu tanah jalan (bukan aspal).

---

## 7 Aturan Baku Fase 16 — Khusus Adegan Jalan Raya / Naik Mobil (`66/34`)

1. **Rasio Tanah vs Wallpaper = `66%` Tanah (Bawah) · `34%` Wallpaper (Atas):**
   - Area tanah lebih luas agar jauh lebih kaya & unik (bisa diisi hewan, mobil, bola warna, ayunan, kursi, batu, pohon, lampu, dll.).
   - Wallpaper **image & video asli (`21:9` maupun ukuran lain)** mengisi `34%` bagian atas layar sebagai latar langit/panorama hidup yang bersih (tanpa gunung, salju, atau laut 3D yang menutupi).
2. **Jalan Beraspal = HANYA Adegan Naik Mobil & HARAM Objek Penghalang:**
   - **Stage jalan aspal (`none`) HANYA dipakai untuk adegan naik mobil** (`drive_cruise`, `car_window_view`, `roll_car_window`, `duo_road_trip`, `car_bass_trunk` — lihat `doc/mapping-lokasi.md`). Adegan lain (surat, paket, gitar, kopi, jalan kaki, lari, payung, sepeda, kuda, dll.) **wajib memakai setpiece/lokasi aslinya**.
   - **Dilarang keras** ada batu, pohon, bola, ayunan, kursi, hewan, semak, atau properti liar apa pun di atas jalur aspal. Di atas aspal **hanya boleh** mobil utama yang sedang dikendarai.
3. **Semua Objek Lain Wajib di Samping Jalan Aspal (Area Bahu/Tanah):**
   - Batu, pohon, hewan darat, bola warna, ayunan, kursi, lampu jalan, pagar rendah, dan kendaraan parkir/pemanis **hanya boleh** ditempatkan di luar lebar aspal (`|lateralOffset| > roadHalfWidth + margin`).
4. **Setiap Part / Segmen Wajib Random & Acak (Anti-Pola YouTube):**
   - Setiap pergantian segmen/jendela (`4/8/12/16/20/24` dtk) wajib mengacak kombinasi objek samping jalan (mobil, batu, hewan, bola warna, ayunan, kursi, pohon, dll.) serta jenis kelokan jalan dan tekstur tanah — tidak boleh ada komposisi yang terasa berpola/kembar.
5. **Objek Udara Bebas di Area Wallpaper (`34%` Atas):**
   - **Burung, balon udara, pesawat, helikopter, lentera terbang, dan meteor** boleh melayang/melintas di atas tanah tepat di zona wallpaper (`34%` atas) agar wallpaper makin hidup dan unik.
6. **Papan Reklame (`ADVERTISE HERE` / Sponsor) = Gantry Tengah Jalan, Kaki di Luar Aspal:**
   - Papan reklame dibentangkan **melintang di atas tengah jalan aspal** (model *overhead gantry / portal*), sedangkan **kaki-kaki tiang penyangganya wajib menancap di luar jalan aspal** (area tanah kiri & kanan).
   - Kemunculannya **di-random** (kadang ada di suatu segmen, kadang tidak ada) agar natural — dan fallback `ADVERTISE HERE` tetap wajib tersedia sebagai sumber penghasilan.
7. **Tepat `1×` Shot Reklame per Video (Zoom In / Zoom Out / Orbit Memutari):**
   - Setiap video **wajib memiliki TEPAT `1×`** momen kamera sinematik **zoom in, zoom out, atau orbit memutari** ke arah papan reklame.
   - **Tidak boleh kurang (`0×`) dan tidak boleh lebih (`>= 2×`)** — pas sekali agar sponsor tampil berkelas dan tidak terasa spam!

---

## Konteks Teknis & Aturan Wajib Tambahan

- **Hapus Gunung, Salju & Laut 3D KHUSUS di VClip:** file peta asli di `src/maps/` **tidak dihapus** agar mode game/edukasi utama tetap aman. Di VClip, seluruh elevasi gunung tinggi, gundukan siluet cakrawala (*silhouette mounds*), area salju, dan bidang laut 3D dilepas agar menyatu bersih ke wallpaper foto/video.
- **Wallpaper Image & Video TIDAK BOLEH Gepeng (*Aspect-Lock Native*):** wajib mempertahankan rasio asli media (`naturalWidth / naturalHeight` atau `videoWidth / videoHeight`) menggunakan kalkulasi *cover-crop* dinamis — mau dirender ke **`21:9`**, **`16:9`**, **`9:16` Shorts**, atau ukuran kustom berapa pun, **nol distorsi/gepeng**.
- **Pergerakan (`move`) Dilarang Merusak Wallpaper:** seluruh gerak maju (`scrollZ`), belokan kurva jalan, *pan/tilt/zoom/orbit* kamera wajib menjaga wallpaper tetap utuh tanpa memperlihatkan celah hitam, tepi silinder, potongan *top cap*, sambungan kasar, atau lompatan *mirror*.
- **Modular & Hard Cap:** pure sim (`src/sim/vclip/`) terpisah dari Three.js (`src/vclip/`) & UI (`src/components/`). Hard cap **`<= 250` baris** per file (`<= 150` soft cap). Deterministik berbasis `seed` (*scrub === export MP4*).

---

## Fase 16 — Wallpaper-First Stage (Tanah `66%` Berkelok, Aspect-Lock & Gantry Reklame `1×`)

### 16A. Sistem Wallpaper Aspect-Lock Anti-Gepeng (`21:9`, `16:9`, `9:16` & Custom)
> **Tujuan:** wallpaper gambar & video selalu proporsional asli di segala rasio output dan tidak pernah rusak saat kamera/karakter bergerak.

1. [x] **Kalkulator *Cover-Crop* Asli (`src/sim/vclip/wallpaperFraming.ts` + unit test):**
   - Hitung UV `repeat` & `offset` berdasarkan rasio asli media (`srcAspect = natW / natH`) dibanding rasio *plane/frustum* layar (`dstAspect = viewW / viewH`) dengan mode **`cover` murni** (nol stretch/squish!).
   - Sediakan margin **overscan horizontal & vertikal** (mis. `+18%` horizontal, `+10%` vertikal saat tersedia) khusus ruang gerak *parallax*, goyang kamera halus, dan *zoom in/out* agar tepi gambar/video **tidak pernah terlihat putus**.
   - Acak titik fokus crop horizontal (`panX`) berbasis `seed` agar saat `21:9` dipotong ke `9:16` Shorts, tiap video mengambil sudut pemandangan yang berbeda (anti-pola!).
2. [x] **Horizon Lock `66%` Tanah / `34%` Wallpaper (`src/vclip/skies/wallpaperBand.ts`, `src/vclip/cameras/wallpaperCamera.ts`):**
   - Tambah mode **Backdrop Screen-Aligned / Curved Panorama Aspect-Locked** yang mengunci garis horizon media tepat di batas atas zona tanah (`~34%` dari atas layar).
   - **Pengaman *Move* & Kamera:**
     - Kunci batas *pitch* & *zoom* kamera saat mode Wallpaper-First aktif supaya sudut kamera tidak mendongak melewati tepi atas wallpaper atau menukik hingga tanah menutupi `100%` wallpaper.
     - Saat karakter/mobil melaju di jalur berkelok, geser *parallax UV* `uOffset` halus di dalam batas margin *overscan* (di-clamp aman — tidak pernah keluar batas `0..1` atau memicu sambungan kasar).
     - Saat kamera berputar/orbit (termasuk *shot* reklame `1×`), putar background secara terukur dengan *soft cross-mirror/feather* hanya jika melewati margin *overscan* agar tetap mulus `0` celah hitam.
     - Untuk video looping: sinkronkan `currentTime = (timeSec + startOffset) % duration` secara deterministik (*preview === export MP4*).

### 16B. Penghapusan Gunung, Salju & Laut 3D di VClip + Tanah `66%` Datar Bertekstur
> **Tujuan:** tidak ada gundukan gunung/salju/laut 3D palsu yang menutupi wallpaper asli, sekaligus tiap part tetap unik lewat variasi tekstur tanah datar.

3. [x] **Strip Gunung, Salju, Laut & *Silhouette Mounds* di VClip (`src/engine/vclip/vclipStage.ts`, `vclipWallpaperOrchestrator.ts`):**
   - Nonaktifkan render `waterMesh`, `silhouette mounds` cakrawala, dan kompres elevasi gunung tinggi menjadi bidang tanah datar yang luas & bersih (khusus VClip; aset asli di `src/maps/` tetap utuh untuk mode game utama!).
   - Pertahankan *horizon fog skirt* tipis (`fogBlend`) tepat di sambungan belakang tanah (`66%`) ↔ wallpaper (`34%`) agar batas tampak menyatu alami.
4. [x] **Pool Tekstur Tanah Datar & *Auto Color-Bridge* (`src/sim/vclip/groundPool.ts`, `src/vclip/stages/curvedRoadMesh.ts`):**
   - Variasi permukaan tanah samping jalan (acak per part): rumput segar, rumput kering hangat, tanah pasir, kerikil pedesaan, taman paving, tanah gelap malam basah (tanpa tekstur salju/gunung/laut).
   - Ambil warna horizon dominan dari image/video wallpaper untuk menyelaraskan tint tanah, kabut tipis, dan cahaya lampu/matahari agar mobil, karakter, & objek benar-benar menyatu dengan wallpaper.

### 16C. Generator Jalan Aspal Berkelok (Mix Lurus & Berbagai Tipe Tikungan)
> **Tujuan:** jalan tidak kaku lurus terus-menerus; semua pergerakan & penempatan objek mengikuti **satu fungsi kurva matematika tunggal**.

5. [x] **Pure Sim Kurva Jalan (`src/sim/vclip/roadCurve.ts` + unit test):**
   - Satu *source of truth* deterministik per `(seed, slotIndex)`:
     - `getRoadCenterX(z)` — posisi tengah aspal pada kedalaman `z`.
     - `getRoadTangentAngle(z)` — sudut singgung arah jalan (`atan2(dx/dz)`).
     - `getRoadHalfWidth(z)` — lebar setengah aspal (dengan variasi bahu tanah organik di pinggir).
   - **5+ Tipe Jalur yang Di-Mix Acak per Part:**
     1. **`straight`** — lurus santai (bagus untuk *intro*, *dolly push*, & *gantry billboard*).
     2. **`sweep_left`** — lengkung panjang ke kiri.
     3. **`sweep_right`** — lengkung panjang ke kanan.
     4. **`s_curve`** — kurva S halus sinematik.
     5. **`winding`** — kelok ganda (*chicane*) dinamis untuk *chorus* / tempo cepat.
     6. *(Bonus)* **`gentle_bend_pair`** — kombinasi lurus → tikungan → lurus agar terasa seperti jalan dunia nyata.
6. [x] **Mesh Jalan Aspal & Bahu Mengikuti Kurva (`src/vclip/stages/curvedRoadMesh.ts`):**
   - Bangun pita aspal (`Ribbon BufferGeometry`), garis marka putus-putus, & pembatas tepi rendah (trotoar/guardrail tipis opsional) mengikuti `roadCurve` dengan UV-scroll mulus saat `scrollZ > 0`.
   - Karakter/mobil yang berjalan, berlari, atau melaju otomatis mengikuti `getRoadCenterX(0)` dan `getRoadTangentAngle(0)` sehingga selalu tepat di jalur aspal dan tidak pernah keluar ke rumput!

### 16D. Hukum Zona Bersih Aspal & Scatter Acak Objek Samping (Wajib Unik per Part!)
> **Tujuan:** menerapkan Aturan Permanen #2, #3, #4, dan #5 secara matematis & teruji otomatis oleh unit test!

7. [x] **Validator & Generator Zona (`src/sim/vclip/shoulderScatter.ts` + `src/vclip/stages/shoulderPropsHost.ts` + unit test):**
   - **Hukum Aspal Bersih (Aturan #2):** fungsi `isInsideAsphalt(x, z, curve, margin)` memblokir keras **semua** objek selain hero vehicle / hero character agar **0%** pernah jatuh ke atas jalan aspal.
   - **Pool Objek Samping Jalan (Aturan #3 & #4):** susun ulang acak per part di kedua sisi tanah (`|x - centerX(z)| >= roadHalfWidth + safetyMargin`), memanfaatkan aset yang sudah ada di repo:
     - **Kendaraan samping/parkir/melintas bahu** (`src/entities/vehicles/` universal).
     - **Hewan darat hidup** (kucing, anjing, domba, kuda, bebek, dll. berjalan/beraktivitas di area tanah samping — *nol diam mematung!*).
     - **Bola warna-warni (`physics_ball`), ayunan (`sit_swing` prop), kursi/bangku (`park bench` / kursi santai), batu (`rock_cluster`), pohon (`oak_tree`/`pine_tree`), tiang lampu, semak rendah.**
   - **Anti-Pola & Random Wajib per Part:** tiap part/segmen wajib mengganti jenis, jumlah terkontrol, posisi `(z, sisi kiri/kanan)`, skala, dan warna aksen sehingga tidak ada 2 part berurutan dengan susunan samping yang sama.
   - *(Revisi Aturan #4 vs Fase 15A lama)*: aktifkan kembali aset **`physics_ball`** (bola warna), **ayunan**, dan **kursi** **khusus di zona tanah samping jalan** sesuai keputusan baru pengguna — tetapi **tetap blokir** balok huruf `ABC`, angka `123`, & map `kids` agar visual tetap dewasa/universal & tidak nyampah!
8. [x] **Layer Udara di Zona Wallpaper `34%` Atas (Aturan #5):**
   - Burung (`songbird`/`crow`/`owl` mengepak sayap), **balon udara (`hot_air_balloon`)**, **pesawat/jet/heli**, dan lentera/meteor melintas di atas tanah tepat di band **`34%` atas wallpaper** tanpa menutupi papan reklame atau wajah karakter.

### 16E. Papan Reklame Gantry Tengah Jalan & Tepat `1×` Shot Kamera per Video
> **Tujuan:** monetisasi tetap hadir secara natural, megah, dan tidak spam (Aturan Permanen #6 & #7).

9. [x] **Gantry / Portal Billboard Melintang Aspal (`src/vclip/ads/gantryBillboard.ts`):**
   - Bentangkan papan reklame horizontal (`ADVERTISE HERE` / kampanye sponsor aktif) **tepat di atas tengah jalan aspal** mengikuti sudut `getRoadTangentAngle(z)` pada ketinggian aman di atas atap mobil/kepala karakter (clearance `>= 3.4m`).
   - **Kaki-kaki tiang penyangga WAJIB di luar lebar jalan aspal** (`x = centerX(z) ± (roadHalfWidth + footingOffset)`), dilengkapi fondasi beton kecil menancap rapi ke tanah.
   - **Kemunculan Di-Random:** diaktifkan secara acak di sebagian segmen/part (kadang ada, kadang tidak), dengan **minimal 1 segmen wajib memiliki gantry billboard** agar *camera beat* #10 selalu punya target nyata!
10. [x] **Penjadwal *Exact-Once* (`1×`) Camera Beat Reklame (`src/sim/vclip/billboardShotPlanner.ts` + unit test):**
    - Pilih **TEPAT `1` slot/momen** per lagu/video (dipastikan `count === 1`, tidak pernah `0` dan tidak pernah `>= 2` — teruji lewat unit test lintas 100 seed!).
    - Acak gaya pergerakan kameranya dari 3 varian sinematik:
      1. **`gantry_zoom_in`** — *push-in* halus mendekati papan reklame sambil menjaga jalan & karakter tetap terlihat di bawahnya.
      2. **`gantry_zoom_out`** — mulai dekat ke papan reklame lalu tarik mundur (*pull-back*) memperlihatkan jalan berkelok, tanah `66%`, dan wallpaper `34%`.
      3. **`gantry_orbit`** — *arc orbit* halus `~60°–110°` memutari gantry billboard sambil menjaga wallpaper tetap aman tanpa celah hitam.
    - Integrasikan dengan `adProofOfPlay.ts` untuk menangkap frame MRC *best shot* untuk laporan sponsor.

### 16F. Ide Tambahan Realisme & Anti-Duplikat YouTube
11. [x] **Guardrail / Trotoar / Patok Bahu Rendah Opsional:** pembatas tipis pinggir aspal (atau batu tepi alami) agar batas aspal ↔ tanah samping terlihat realistis & tidak seperti potongan cat datar.
12. [x] **Parallax Yaw Halus saat Jalan Berkelok:** saat kurva berbelok kiri/kanan, geser `panX` wallpaper sedikit berlawanan arah dalam batas *overscan* supaya terasa kamera benar-benar menoleh mengikuti jalan.
13. [x] **Bayangan Kontak (*Contact Shadow*) & Refleksi Tanah Basah Tipis:** bayangan lembut di bawah mobil, hewan, bola warna, ayunan, kursi, dan kaki gantry billboard supaya tidak satu pun objek tampak melayang.
14. [x] **Verifikasi Visual Otomatis Wajib (`16:9`, `9:16`, `21:9`):**
    - Pastikan rasio tanah **`~66%`** / wallpaper **`~34%`** konsisten di ketiga format.
    - Pastikan wallpaper image & video **nol gepeng** (cek rasio render vs `natW/natH`).
    - Pastikan **0** objek/kaki gantry menembus ke dalam aspal, dan **tepat `1×`** shot zoom/orbit ke billboard reklame per video.
    - Pastikan saat bergerak (`walk` / `run` / `drive`) pada kelokan kiri, kanan, S-curve, dan winding, **0** celah hitam/kerusakan wallpaper.

---

## Item Lama yang Masih Terparkir (`[ ]`)

- [x] **8e — Verifikasi Visual Anti-Radius:** render screenshot `16:9` & `9:16` dari 1 map yang sama dalam 6 slot berurutan (setelah Fase 16 berjalan, langsung verifikasi bersama `16F`!).
- [x] **15I — Ide Opsional Lanjutan:**
  - [x] Mode `Atmospheric Scenery` (tanpa karakter, fokus wallpaper + tanah `66%` + objek hidup + lirik).
  - [x] Auto *Visual DNA* lirik & title card per user (skala 500 user).
  - [x] Variasi overlay EQ & proporsi siluet karakter + pacing BPM.
  - [x] Suntikan aset klien nyata (*Hybrid Media* B-roll / cover lagu / logo).

---

## Peta File Kunci (Fase 16)

| Area | File Baru / Terkait | Peran |
|---|---|---|
| Aspect-lock & horizon `66/34` | `src/sim/vclip/wallpaperFraming.ts`, `src/vclip/skies/skyHost.ts`, `src/vclip/skies/videoSky.ts` | Kalkulasi *cover-crop* asli, *overscan* anti-rusak saat `move`, & *horizon lock* `34%` atas |
| Kurva jalan berkelok | `src/sim/vclip/roadCurve.ts`, `src/vclip/stages/curvedRoadMesh.ts` | 5+ tipe jalur (lurus, lengkung kiri/kanan, S-curve, winding) & UV-scroll |
| Strip gunung/salju/laut VClip | `src/vclip/stages/realMapBuilder.ts`, `realMapHost.ts`, `src/sim/vclip/groundPool.ts` | Hapus gunung/salju/laut/mounds hanya di VClip + tekstur tanah datar & *color-bridge* |
| Hukum aspal & scatter samping | `src/sim/vclip/shoulderScatter.ts`, `src/vclip/stages/sceneryScatterHost.ts` | Nol objek di aspal, random wajib per part (mobil, batu, hewan, bola warna, ayunan, kursi, pohon) |
| Sky traffic (`34%` atas) | `src/vclip/ambient/livingAmbientHost.ts` | Burung, balon udara, pesawat melintas bebas di zona wallpaper |
| Gantry billboard & `1×` shot | `src/vclip/ads/gantryBillboard.ts`, `src/sim/vclip/billboardShotPlanner.ts`, `src/vclip/cameras/index.ts` | Papan reklame tengah jalan dengan kaki di luar aspal + tepat `1×` zoom in/out/orbit per video |
| Orkestrasi stage | `src/engine/vclip/vclipStage.ts` | Hubungkan kurva, scatter bahu, wallpaper aspect-lock, gantry billboard, & *camera beat* `1×` |
