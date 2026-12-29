# FLOW-ANIMATION — Roadmap Baru (Mode Game Tempur: Level, Naik Pangkat & Kampanye Map)

> ## ⚠️ Catatan Wajib Arsitektur Jangka Panjang (Siap Migrasi ke **Unity**)
> Setiap fitur baru yang dibangun mulai sekarang **WAJIB** dirancang agar kelak saat riset konten tembus dan dipindahkan ke **Unity (Android APK)**, **tidak mulai dari nol**:
> 1. **Pisahkan Data & Aturan Game dari UI/Three.js (`src/sim/` murni):** Semua stat tank/kendaraan, damage senjata, kurva XP, pangkat, harga upgrade, struktur stage/wave, dan target bintang disimpan sebagai **data & fungsi TypeScript murni** (mudah diekspor ke JSON / diporting ke **C#**) — *jangan* di-hardcode di dalam komponen React atau `SimulatorViewport.tsx`.
> 2. **Konvensi Skala & Arah 3D Konsisten:** Semua model 3D memakai satuan meter (`1 unit = 1m`), dasar ban/track tepat di `y = 0`, menghadap depan konsisten, serta penamaan sub-grup bersih (mis. `tank_turret`, roda di `rig.wheels`) agar siap diekspor ke **`.glb` (Three.js `GLTFExporter`) → Unity (`glTFast`)** tanpa bongkar ulang.
> 3. **Aset Audio Terpusat & Modular:** Semua suara aksi/edukasi/UI tetap berada di `public/sfx/` & `public/music/` dengan penamaan terstruktur (`manifest.json`) agar tinggal *drag-and-drop* ke folder `Assets/Audio/` Unity.
> 4. **Abstraksi Penyimpanan Save (`GameSaveData` JSON):** Skema progres pemain (level, XP, koin, bintang, unlock, upgrade) memakai 1 format JSON berversi (`version: 1`) sehingga mudah berpindah dari `localStorage` → **Cloudflare D1 / Firebase / Unity PlayerPrefs / Cloud Save**.
> 5. **Hindari Ketergantungan Browser-Only di Logika Game:** Jangan taruh logika gameplay inti di `window`, `document`, atau TTS OS; jaga agar semua aturan game bersifat deterministik & bisa di-test (`node:test`).
> 6. **Siap Ekosistem Mobile Unity:** Jangan paksa WebView/Capacitor untuk rilis Play Store serius karena game 3D berat di HP kentang — **Tahap 2 APK langsung ke Unity** (dukungan resmi **AdMob**, **Photon PUN/Fusion**, **Firebase Auth/Firestore**, **Google Play Games**, dan **IAP**).

---

Tujuan utama: mengaktifkan **Mode Tempur** yang sudah ada menjadi **real playable game** lengkap dengan **kampanye level berbasis map, sistem XP/naik level, pangkat, koin, bintang 1–3, unlock tank/senjata, dan upgrade garasi** — **tanpa membuang atau merusak Mode Auto Studio YouTube** (`Auto-Director`, rekam `9:16`/`16:9`, `Batch 5× Short`, dan loop otomatis).

> *(Isi `ROADMAP.md` sebelumnya — Migrasi Audio Hybrid Pengganti TTS — telah dipindahkan ke [`filtur.md`](./filtur.md) bagian 14F, dan daftar fitur aktual ada di [`filtur.md`](./filtur.md).)*

---

## Prinsip Desain Utama (Dual Mode)

- **Strategi Bisnis & Riset Pasar:**
  - **Tahap 1 (Sekarang — Rp 0):** Deploy statis di **Cloudflare Pages (gratis, unlimited bandwidth)** + simpan progres lokal (`localStorage` + Export/Import `.json`). Dipakai untuk **validasi lewat konten YouTube / Shorts** terlebih dahulu.
  - **Tahap 2 (Jika Respon Bagus):** Migrasi terukur ke **Unity (Android APK / Play Store)** menggunakan ekspor aset **`.glb`**, folder audio `public/sfx/`, dan port logika/data murni `src/sim/` → **C#**. *(WebView tidak dipakai untuk rilis utama karena berat di HP Android murah/menengah.)*
- **Mode Studio YouTube (Tetap Utuh):** Semua alur auto-tempur, `Auto-Director`, `1-Klik Rekam Short`, `Batch 5× Short`, dan overlay rekaman tetap berfungsi persis seperti sekarang.
- **Mode Game Playable (*Iron Arena / Operasi Tempur*):** Pemain memegang kendali manual penuh (`WASD` gerak, bidik & tembak manual, kamera *third-person chase*, HUD bersih tanpa panel editor/rekam).
- **Manfaatkan Aset yang Sudah Ada:** 21 map, 6 mode tempur (`FFA/Team/Boss/Chase/Derby/Zone`), `WaveConfig`, `Air Drop`, `Cover HP`, `Combo/Evolve`, `Sniper`, `Minimap HUD`, serta **33 aktor/kendaraan + 4 tank realistis baru** (`M1A2 Abrams`, `Leopard 2A7+`, `T-90M Proryv`, `Merkava Mk.4M`).

---

## Fase 1 — Core Playable & Kampanye Stage (Berbasis Map)

- [ ] **Pemisahan Mode Game vs Mode Studio YouTube:**
  - Tombol masuk cepat ke **Mode Game** tanpa mengubah atau menghapus alur Mode YouTube.
  - HUD bersih khusus bermain (HP bar, Armor/Wave, XP bar, kompas/radar mini, tombol keluar ke menu).
- [x] **Kontrol Manual Pemain di Mode Tempur (Auto vs Manual):**
  - Toggle **Auto (YT) / Manual (Main)** langsung di panel **Mode Tempur** yang sudah ada — pakai kendaraan/karakter, senjata, map & lawan yang sudah tersedia.
  - Saat **Manual**: gerak penuh (`WASD` / Panah + `Space` lompat/terbang) & tembak manual (`E` / tombol tembak), tanpa AI mengambil alih hero; musuh tetap aktif menyerang.
- [ ] **Kampanye 6 Stage Awal (Unlock Progresif):**
  - **Stage 1 · Padang Rumput** (`padang`): Tutorial & skirmish campuran **Roblox**, **Motor Gank** & **Tank Mini**.
  - **Stage 2 · Gurun Ngarai** (`gurun_ngarai`): Konvoi **Truk Monster**, **Motor Raider**, **T-90M** & **Merkava Mk.4M**.
  - **Stage 3 · Pelabuhan Kontainer** (`pelabuhan_kontainer`): Taktik cover vs **Ninja**, **Truk Dump** & **Leopard 2A7+**.
  - **Stage 4 · Kota Terbengkalai** (`kota_terbengkalai`): Urban chaos vs **RoboCop**, **Mobil Polisi**, **Roblox** & Tank.
  - **Stage 5 · Gunung Berapi / Salju** (`gunung_berapi` / `salju`): Meteor aktif + **Boss Monster Raksasa** + pasukan campuran.
  - **Stage 6 · Kota Cyberpunk** (`kota_cyberpunk`): Final vs **Cyber Titan**, **Satria Bintang**, **Aventador SVJ** & Tank Elite.
- [ ] **Aturan Menang / Kalah & Target Bintang (1–3):**
  - Bintang 1: Selesaikan stage (kalahkan seluruh wave/boss).
  - Bintang 2: Sisa HP ≥ 50%.
  - Bintang 3: Selesai di bawah target waktu stage.

---

## Fase 2 — Sistem XP, Naik Level, Pangkat & Simpan Progres

- [ ] **Sumber XP & Koin:**
  - Kill musuh, kill sniper/jarak jauh, combo beruntun, hancurkan boss, selesai stage tanpa tumbang, dan bonus bintang pertama kali.
- [ ] **Level Pemain (`Lv 1 → Lv 50+`) & Pangkat (Rank):**
  - *Recruit → Corporal → Sergeant → Captain → Major → Colonel → General*.
  - Kurva XP progresif dan efek visual/audio saat **Level Up**.
- [ ] **Layar Hasil Tempur (Win / Lose):**
  - Ringkasan waktu, kill, akurasi/combo, bintang yang didapat, XP masuk (bar animasi), koin, dan tombol **Lanjut Level / Ulangi / Garasi**.
- [ ] **Persistensi Progres Pemain (Rp 0, Siap Cloudflare Pages):**
  - Simpan level, XP, koin, bintang per stage, stage terbuka, kendaraan terbuka, dan level upgrade di **`localStorage`** + tombol **Export/Import Save (`.json`)**.
  - Nol server, nol kuota, bisa offline/PWA; **Mode YouTube tetap 100% bebas semua tank terbuka**.

---

## Fase 3 — Garasi, Unlock Tank/Senjata & Skill Aktif

- [ ] **Unlock Bertahap 33 Unit Lintas Kategori (Karakter, Monster, Tank, Mobil/Truk, Udara/Laut):**
  - Starter gratis: **Karakter Roblox**, **Tank Mini**, dan **Mobil Sport**.
  - Bisa filter & buka bertahap semua 33 unit: **Ninja Katana**, **Satria Bintang**, **RoboCop Cyber**, **Superhero Petir**, **Monster Raksasa**, **Truk Monster**, **Truk Dump**, **Mobil Polisi**, **Aventador SVJ**, **T-90M**, **Merkava Mk.4M**, **Leopard 2A7+**, **M1A2 Abrams**, **Helikopter**, **Jet Ringan**, **Kapal Laut**, dll.
- [ ] **Upgrade Statistik via Koin:**
  - **Armor (Max HP)**
  - **Firepower (Damage Meriam)**
  - **Reload (Cooldown Senjata)**
  - **Mobility (Kecepatan & Handling)**
- [ ] **Slot Skill Aktif (`Q` / `R` / `T`):**
  - *Repair Kit* (pulihkan HP).
  - *APS Shield / Smoke* (tahan serangan sementara ala sistem Trophy APS).
  - *Air Strike* (panggil hujan rudal ke area target).
- [ ] **Reward Override Senjata:**
  - Stage tinggi/bintang tertentu membuka opsi pasang senjata lintas kendaraan.

---

## Fase 4 — Variasi Mode, Replayability & Opsi Online

- [ ] **Mode *Endless Survival*:** Wave tanpa batas dengan rekor skor/wave tertinggi.
- [ ] **Misi Harian / Tantangan Khusus:** Bonus XP & koin untuk variasi gaya main (mis. menang pakai tank tertentu atau tanpa kena boss telegraph).
- [ ] **Polish Game Feel:** Hit-stop ringan, screen shake terukur, indikator arah musuh tertembak, efek level up & badge pangkat di HUD.
- [ ] **Kesiapan Migrasi ke Unity APK (Pasca-Validasi):**
  - Sediakan utilitas **export model 3D ke `.glb`** (4 tank realistis, kendaraan, karakter, props map) untuk diimpor ke **Unity** lewat **glTFast**.
  - Sediakan ekspor **data balancing ke `.json`** (stat tank, senjata, kurva XP, definisi stage/wave) agar mudah diporting ke **C#** (hemat waktu, tidak mulai dari nol).
  - Salin langsung 235+ file audio `public/sfx/` & musik ke project Unity.
  - Rancang UI HUD Mode Game berpola **mobile-first landscape** (joystick kiri + tombol tembak/sniper/skill kanan) sehingga langsung jadi referensi *prefab* Canvas Unity.
  - Integrasi mobile lanjutan di Unity: **AdMob** (iklan resmi), **Photon PUN/Fusion** (multiplayer jika perlu), **Firebase Auth/Firestore** / **Google Play Games**, dan **IAP**.
- [ ] *(Opsional Web)* **Cloud Save & Leaderboard Web (Rp 0 Starter):** **Cloudflare Workers + D1** (satu ekosistem Cloudflare Pages) atau **Firebase gratis** jika versi web sudah ramai.

---

## Keputusan yang Sudah Dicatat

1. **Hosting & Biaya (Tahap 1):** **Cloudflare Pages Static (gratis)** — `localStorage` + Export/Import Save `.json` berversi (tanpa backend dulu).
2. **Alur Unlock:** Terkunci berdasarkan level/koin **hanya di Mode Game**; **Mode YouTube tetap 100% bebas** semua tank & map terbuka.
3. **Target Riset → Unity APK (Tahap 2):** Bangun & rekam konten gameplay asli dulu untuk tes respon penonton; jika ramai, **port terukur ke Unity** (export `.glb` + audio + data JSON/C#), bukan WebView.
4. **Kunci Arsitektur:** Semua fitur baru wajib mengikuti aturan **Siap Migrasi Unity** di bagian atas dokumen ini.
