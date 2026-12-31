# ROADMAP — Ekspansi Materi Konten YouTube & Shorts

> **Arsip Selesai:** Seluruh fitur yang telah rampung (E1–E7, 30/30 Scene Plugins, Offline Video Generator `VG-1`–`VG-4`, dan **Stunt Crash Race** `CR-1`–`CR-4`) telah dipindahkan ke [`doc/filtur.md`](./filtur.md).
>
> **Prinsip Arsitektur (`doc/goldenrules.md`):**
> - Nano-modular (`<= 150` baris soft cap / `<= 250` baris hard ceiling per file).
> - Simulasi fisika & timeline murni di `src/sim/` (nol import `three`/DOM/React, wajib unit test `node:test`).
> - Maksimalkan aset yang sudah tersedia (51 entitas + `engine.mp3`/`siren.mp3`, 32 prop plugin, 30 scene plugin, 25 peta, Reklame tepi jalan, dan Generator MP4 offline).
> - Aman untuk anak & YouTube Kids: fokus pada aksi mesin, fisika rintangan, penyelamatan, dan edukasi.
>
> **Standar Wajib Semua Mode (Monetisasi & Retensi):**
> 1. **Banner Iklan Wajib Tampil:** Setiap mode wajib menampilkan billboard / spanduk iklan bertekstur (`createAdBillboardRig`) yang jelas terlihat di dalam frame kamera utama (baik live play maupun export MP4). Jika belum ada iklan kustom, wajib fallback ke banner default studio agar sumber pendapatan selalu aktif.
> 2. **Tulisan Besar Tebak Pemenang Sebelum Hitung Mundur:** Sebelum `3-2-1`, tampilkan prompt besar berdurasi ~3.2–3.8 detik:
>    - **2 peserta:** *"Coba tebak mana yang menang? Like jika kanan, komen jika kiri."*
>    - **3 peserta atau lebih:** Berikan 3 pilihan aksi interaksi — **Like / Subscribe / Komen** (mis. *"Coba tebak siapa yang selamat? Like / Subscribe / Komen."*).
> 3. **Wajib Masuk Rekaman & MP4:** Seluruh tulisan prompt, counter skor/jarak, dan hitung mundur `3-2-1` wajib digambar di canvas `recordOverlays` agar selalu ikut terekam di live record maupun render MP4 offline.
> 4. **Tulisan Penutup CTA:** Di akhir ronde/pertandingan wajib tampil tulisan besar: *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.
> 5. **Auto-Loop Wajib Random Map (Anti Duplikat YouTube):** Untuk **semua** mode, saat Auto-Loop aktif dan ronde selesai/diulang, map wajib diacak ke preset **berbeda** (`excludeId`) agar konten YouTube tidak dinilai duplikat atau berpola sama.
> 6. **Mode Dorong Wajib Masuk Jurang:** Pada mode Adu Dorong (`clashStyle === 'push'`), pemenang berhenti di tepi jembatan jurang tinggi dan pihak yang kalah terjun bebas masuk jurang.

---

## Ringkasan Roadmap Aktif

| ID | Ide / Mode Konten | Tipe | Prioritas | Status |
|---|---|---|---|---|
| **CT-1** | **Escape Run — Dikejar Bola / Batu Raksasa** | Aksi & Shorts | Tinggi | `[x]` Selesai *(upgrade CTA & iklan aktif)* |
| **CT-2** | **Adu Kuat & Tarik Tambang (VS / Turnamen)** | Aksi & Seri | Tinggi | `[x]` Selesai *(upgrade CTA & iklan aktif)* |
| **CT-3** | **Domino Chain Reaction Ekstrem** | Aksi & ASMR Fisika | Tinggi | `[x]` Selesai |
| **CT-4** | **Tantangan "Bisa Lewat Nggak?" (Ukuran & Celah Sempit)** | Aksi & Tebak-Tebakan | Sedang | `[ ]` Rencana *(Wajib Iklan + CTA)* |
| **CT-5** | **Jembatan Makin Rapuh / Uji Air & Lumpur Ekstrem** | Aksi & Suspense | Sedang | `[ ]` Rencana *(Wajib Iklan + CTA)* |
| **CT-6** | **Seri "Tim Penyelamat" (Storytelling 3–6 Menit)** | Cerita Anak | Sedang | `[ ]` Rencana *(Wajib Iklan + CTA)* |
| **CT-7** | **Crash Race Edukasi (Tebak Angka / Huruf / Warna)** | Hybrid Aksi + Edu | Tinggi | `[ ]` Rencana *(Wajib Iklan + CTA)* |
| **CT-8** | **Factory Konten Otomatis (Hook 2 dtk + Batch MP4)** | Produksi & Skala | Sedang | `[ ]` Rencana *(Wajib Iklan + CTA)* |
| **VG-5** | **Batch Queue & Streaming RAM Video 1080p Panjang** | Infrastruktur MP4 | Lanjutan | `[ ]` Rencana *(Wajib Bake CTA & Iklan)* |

---

## Detail Rencana Tiap Ide

### CT-1 — Escape Run (Dikejar Bola / Batu Raksasa)
- **Konsep:** 3 kendaraan ngebut di jalur aspal sambil dikejar `physics_ball` / `rock_cluster` raksasa yang menggelinding semakin cepat di belakang; wajib melompati `ramp`, `trampoline`, dan `wobble_bridge` sebelum tergilas.
- **Aset dipakai:** `physics_ball`, `rock_cluster`, `ramp`, `trampoline`, `wobble_bridge`, `barrel_pack`, `ring_gate`, `engine.mp3` + `impact.mp3` + banner iklan tepi jalan.
- **Rencana implementasi:** Pure sim `src/sim/escapeRun/` (jarak boulder mengejar, akselerasi tiap ronde, slow-mo saat mobil tersenggol) → stage 3D & kamera *rear-threat chase* → mode plugin `challenge_escape_run` + driver MP4 offline.
- **Standar wajib monetisasi & retensi:** Banner iklan bertekstur wajib terlihat sepanjang lintasan, intro tebak pemenang **3 pilihan (Like / Subscribe / Komen)** sebelum `3-2-1`, masuk `recordOverlays`/MP4, dan penutup *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.

### CT-2 — Adu Kuat & Tarik Tambang (VS / Turnamen)
- **Konsep:** Duel 1v1 adu dorong / tarik tambang di atas jembatan aspal (`monster_truck` vs `dump_truck` vs `tank_abrams` vs `supercar_svj` dsb.), lengkap dengan mode **Turnamen Gugur** (8 besar → Semi → Final).
- **Aset dipakai:** 21 kendaraan & 5 tank (`tank_abrams`, `tank_leopard`, `tank_t90`, `tank_merkava`, `tank_mini`), `bridge`, efek percikan ban/asap/api, `cheer_01.wav`, banner sponsor di tepi arena.
- **Rencana implementasi:** Pure sim `src/sim/tugOfWar/` (gaya dorong/tarik berbasis bobot & torsi, slip ban, ledakan mesin saat kalah, bagan turnamen otomatis) → tali/bumper *clash* 3D + bar kekuatan tarik → mode plugin + driver MP4.
- **Standar wajib monetisasi & retensi:** Billboard iklan bertekstur wajib menghadap kamera di sisi belakang arena (`+X` menghadap `-X`), intro tebak **2 pilihan (Komen = Kiri / Like = Kanan)** sebelum `3-2-1`, masuk `recordOverlays`/MP4, penutup *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*, **Auto-Loop selalu ganti map random berbeda**, dan **mode Dorong (`push`) menjatuhkan yang kalah masuk jurang** dari jembatan tinggi.

### CT-3 — Domino Chain Reaction Ekstrem
- **Konsep:** Barisan 36–84 `domino_block` raksasa warna-warni berkelok **langsung di atas permukaan peta (bukan di arena melayang)** mengikuti kontur tanah tiap map agar setiap video unik, diakhiri tumpukan `barrel_pack`, `crate`, dan `shape_block`. Satu dorongan kendaraan jagoan memicu reaksi berantai panjang + ledakan klimaks!
- **Aset dipakai:** `domino_block`, `barrel_pack`, `crate`, `physics_ball`, `ramp`, `shape_block`, efek partikel api/asap/konfeti, serta billboard iklan `createAdBillboardRig` di sepanjang jalur.
- **Rencana implementasi:** Pure sim `src/sim/dominoChain/` (jalur kurva S/spiral/zig-zag, propagasi tumbang deterministik, kamera *dynamic follow wave*) → stage langsung mengikuti `sampleTerrainHeight` peta + mode plugin + driver MP4.
- **Standar wajib monetisasi & retensi:** Wajib tampil **di dalam map asli** (tanpa dek arena melayang), wajib **banner iklan bertekstur (`createAdBillboardRig`)** terlihat dari frame awal, sepanjang jalur, dan finale, serta **Auto-Loop wajib ganti map random berbeda**.

### CT-4 — Tantangan "Bisa Lewat Nggak?" (Celah Sempit & Gate)
- **Konsep:** Kendaraan berurutan dari kecil ke raksasa (`tank_mini` → `supercar_svj` → `pickup_raptor` → `suv_g63` → `monster_truck` → `city_bus`) melewati `size_gate`, `swing_gate`, dan celah `barrier` yang makin menyempit. Yang muat lolos sorak; yang nyangkut mental/terbalik slow-mo!
- **Aset dipakai:** `size_gate`, `swing_gate`, `barrier`, `traffic_cone`, kendaraan berbagai ukuran `Box3`, audio sukses/gagal/impact.
- **Rencana implementasi:** Gunakan ukuran `Box3` asli setiap rig kendaraan untuk menentukan muat vs nabrak → overlay checklist ✅/❌ per kendaraan → mode plugin + driver MP4.
- **Kewajiban Monetisasi & Retensi:**
  - Banner iklan `createAdBillboardRig` wajib terpasang di sisi jalur & gerbang celah, jelas terlihat di kamera.
  - Pre-start prompt besar sebelum `3-2-1` (3 pilihan **Like / Subscribe / Komen** untuk menebak berapa kendaraan / mana yang bisa lewat).
  - Prompt, checklist, counter, dan hitung mundur wajib masuk `recordOverlays` & driver MP4.
  - Ending CTA: *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.

### CT-5 — Jembatan Makin Rapuh / Uji Air & Lumpur Ekstrem
- **Konsep:** Kendaraan melintasi jembatan panjang bersegmen (`bridge` / `wobble_bridge`) di atas air dalam atau `mud_puddle` ekstrem di peta air/gunung berapi. Papan jembatan retak/jatuh setelah dilewati, menciptakan ketegangan sampai finis; yang tercebur langsung diselamatkan.
- **Aset dipakai:** `bridge`, `wobble_bridge`, `mud_puddle`, `foam_car_wash`, peta `laut`, `pesisir`, `gunung_berapi`, `teluk_aurora`.
- **Rencana implementasi:** Pure sim ketahanan segmen jembatan + state lumpur/splash → transisi akhir ke `foam_car_wash` bila kendaraan kotor berhasil lolos.
- **Kewajiban Monetisasi & Retensi:**
  - Banner iklan `createAdBillboardRig` wajib berdiri di tiang/ujung jembatan & area car wash, selalu tampak dalam shot utama.
  - Pre-start prompt besar sebelum `3-2-1`: 2 peserta (**Like kanan / Komen kiri**) atau 3+ peserta (**Like / Subscribe / Komen**).
  - Seluruh tulisan prompt, counter progres jembatan, dan hitung mundur wajib masuk `recordOverlays` & driver MP4.
  - Ending CTA: *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.

### CT-6 — Seri "Tim Penyelamat" (Storytelling 3–6 Menit)
- **Konsep:** Episode cerita 3 babak otomatis:
  1. Kecelakaan & kebakaran ringan di lintasan Crash Race.
  2. `fire_truck` (padamkan api dengan semprotan air), `ambulance`, dan `police_car` datang mengamankan jalur.
  3. Kendaraan yang rusak/kotor dibawa masuk ke `foam_car_wash` sampai bersih berkilau.
- **Aset dipakai:** `fire_truck`, `ambulance`, `police_car`, `foam_car_wash`, `RealisticFx` semprotan air/busa/asap, siren `.mp3` asli masing-masing kendaraan.
- **Rencana implementasi:** State-machine 3 babak yang merangkai segmen Crash Race → Rescue → Car Wash menjadi satu alur mulus berdurasi panjang (cocok YouTube Long-Form).
- **Kewajiban Monetisasi & Retensi:**
  - Banner iklan `createAdBillboardRig` wajib tampil di lintasan kecelakaan, jalur darurat, dan atap/tepi `foam_car_wash`.
  - Pre-start prompt besar sebelum `3-2-1`: 3 pilihan **Like / Subscribe / Komen** (mis. tebak mobil penyelamat mana yang paling cepat tiba / selamat).
  - Seluruh subjudul babak, counter, prompt, dan hitung mundur wajib masuk `recordOverlays` & driver MP4.
  - Ending CTA: *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.

### CT-7 — Crash Race Edukasi (Tebak Angka / Huruf / Warna)
- **Konsep:** Varian Crash Race dengan 3 gerbang jawaban (`letter_block`, `number_block`, `shape_block`, atau `color_tunnel`). Mobil yang menabrak jawaban benar mendapat **Turbo Boost**; yang salah menghantam `barrel_pack` dan terbalik *slow-mo*.
- **Aset dipakai:** `letter_block` (A–Z), `number_block` (1–20), `shape_block` (10 bentuk), `color_tunnel`, audio Neural TTS `public/sfx/edu/` (`id` & `en`).
- **Rencana implementasi:** Integrasi bank soal kuis & audio `public/sfx/edu/` ke `src/sim/crashRace/` sebagai mode sub-preset (`crash_edu_race`) agar tetap ringan dan mudah dipelihara.
- **Kewajiban Monetisasi & Retensi:**
  - Banner iklan `createAdBillboardRig` wajib tampil jelas di tepi lintasan & atas gerbang jawaban.
  - Pre-start prompt besar sebelum `3-2-1`: **3 pilihan gerbang (Like / Subscribe / Komen)** agar penonton ikut menebak jawaban & mobil pemenang.
  - Seluruh pertanyaan, prompt tebak, skor/counter, dan hitung mundur wajib masuk `recordOverlays` & driver MP4.
  - Ending CTA: *"Hebat! Jika tebakan kamu benar, ayo subscribe / follow!"*.

### CT-8 — Factory Konten Otomatis (Hook 2 Detik + Batch Preset)
- **Konsep:** Optimasi retensi YouTube & Shorts untuk semua mode otomatis:
  - **Hook Otomatis 2 Detik Pertama:** Sisipkan kilas balik momen klimaks (*slow-mo* hampir terbalik / ledakan) + banner besar *"COBA TEBAK SIAPA YANG MENANG?"* sebelum hitung mundur `3-2-1`.
  - **Template Seri Sekali Klik:** Pilih 1 mode → otomatis hasilkan daftar 5–10 kombinasi unik (beda kendaraan hero, lawan, dan peta dari 25 map).
- **Rencana implementasi:** Tambah opsi `includeHook` di overlay & `VideoGenConfig` serta tombol generator seri di panel `VideoGen`, menggunakan helper bersama `src/sim/showEngagement.ts`.
- **Kewajiban Monetisasi & Retensi:**
  - Wajib mengaktifkan banner iklan fallback studio bila konfigurasi iklan kosong, serta menyematkan template prompt 2 opsi (Like/Komen) atau 3+ opsi (Like/Subscribe/Komen) + ending CTA ke semua preset seri.
  - Semua prompt, counter, dan hitung mundur wajib otomatis ter-bake di canvas `recordOverlays` & pipeline batch MP4.

### VG-5 — Batch Queue & Streaming RAM Video 1080p Panjang
- Antrean generate batch (3–10 video beda map/karakter/seed berurutan) langsung terunduh otomatis.
- Penulisan streaming `FileSystemWritableFileStream` untuk menjaga penggunaan RAM tetap rendah pada video 1080p berdurasi panjang (`> 5 menit`), aman dipakai di Cloudflare Pages.
- **Kewajiban Monetisasi & Retensi:** Setiap video hasil batch wajib membawa banner iklan aktif (`adItems` atau default studio), intro tebak pemenang, hitung mundur, counter, dan ending CTA yang sudah ter-bake permanen ke frame MP4.
