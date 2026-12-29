# Catatan Arsitektur Jangka Panjang (Persiapan Migrasi ke Unity)

Dokumen ini hanya menyimpan panduan migrasi jangka panjang ke **Unity (Android APK / Play Store)** agar ketika nanti pindah dari web (**Cloudflare Pages**) ke Unity, **tidak mulai dari nol**.

> *(Roadmap lama Mode Game / kampanye / garasi terpisah telah dihapus.)*

---

## Aturan Arsitektur (Siap Porting ke Unity)

1. **Pisahkan Data & Aturan Inti dari UI/Three.js (`src/sim/` murni):**
   - Semua stat karakter/kendaraan, damage senjata, dan aturan gameplay disimpan sebagai **data & fungsi TypeScript murni** agar mudah diekspor ke `.json` atau diporting ke **C#**.
2. **Konvensi Skala & Arah 3D Konsisten:**
   - Semua model 3D memakai satuan meter (`1 unit = 1m`), dasar ban/track/kaki tepat di `y = 0`, menghadap depan konsisten, serta penamaan sub-grup bersih (`tank_turret`, `rig.wheels`, dsb.) agar siap diekspor ke **`.glb` (Three.js `GLTFExporter`) → Unity (`glTFast`)**.
3. **Aset Audio Terpusat & Modular:**
   - Semua suara aksi/UI tetap di `public/sfx/` dan `public/music/` agar bisa langsung dipindah ke folder `Assets/Audio/` Unity.
4. **Hindari Ketergantungan Browser-Only di Logika Game:**
   - Jangan taruh logika gameplay inti di `window`, `document`, atau TTS OS; jaga tetap deterministik dan bisa dites (`node:test`).
5. **Ekosistem Mobile Unity (Tahap 2 APK):**
   - Web tetap di **Cloudflare Pages** (statis, gratis) untuk riset & konten YouTube.
   - Jangan paksa WebView/Capacitor untuk rilis Play Store serius — **APK rilis utama langsung ke Unity** agar ringan di HP Android murah/menengah serta mendukung resmi **AdMob**, **Photon PUN/Fusion**, **Firebase Auth/Firestore**, **Google Play Games**, dan **IAP**.

---

## Checklist Persiapan Migrasi (Saat Mulai Porting)

- [ ] Utilitas export model 3D ke **`.glb`** (karakter, kendaraan, tank, pesawat, kapal, props map) untuk diimpor ke Unity lewat **glTFast**.
- [ ] Export data stat & balancing (`src/sim/`) ke **`.json`** untuk diporting ke **C#**.
- [ ] Salin folder audio `public/sfx/` & `public/music/` ke `Assets/Audio/` Unity.
- [ ] Rancang kontrol & HUD mobile landscape (analog gerak kiri + tombol tembak/naik-turun kendaraan kanan) sebagai referensi Canvas Unity.
- [ ] Integrasi lanjutan di Unity: **AdMob**, **Photon PUN/Fusion** (multiplayer jika perlu), **Firebase / Google Play Games**, dan **IAP**.
