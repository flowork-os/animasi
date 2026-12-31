# Roadmap FLOW-ANIMATION (Belum Dieksekusi)

Dokumen ini khusus menyimpan daftar **fitur & peningkatan yang belum dieksekusi**. Setiap item yang sudah selesai dibangun, diuji, dan diverifikasi wajib dipindahkan ke `/doc/filtur.md`.

---

## 1. Area Pengembangan Berikutnya (Umum & Infrastruktur)

1. **Ekstraksi 4 Grup Prop Hardcoded Tersisa ke `src/props/`:** `ad_billboard`, `branding_sign`, `mystery_garage`, dan `perimeter_tree` masih dibangun di luar registry `src/props/`.
2. **Deployment Static ke Cloudflare Pages:** konfigurasi deploy (`_redirects`, `_headers`, CI/CD) untuk publikasi `dist/`.
3. **Integrasi AI Server-Side (`@google/genai` + `server.ts`):** dependensi sudah terpasang, belum ada route API Express maupun fitur AI.
4. **Relay YouTube Live Chat Real-Time:** saat ini baru *quick-paste* manual & `#operator` berbasis `BroadcastChannel`.
5. **Cloud Sync / Database / Akun (Firebase / SQL):** seluruh data masih tersimpan lokal di browser.
6. **Visual Timeline Editor untuk `DirectorScript`:** UI drag-and-drop kamera/cuaca/event belum tersedia.
7. **Isi Paket Runtime `public/plugins/`:** auto-indexer aktif, tetapi folder belum berisi paket bawaan.
8. **Refactor Modular Lanjutan:** memecah `SimulatorViewport.tsx` dan `App.tsx` ke sub-modul yang lebih ringkas.
9. **Ekspor `.MP4` Universal Lintas Browser:** belum ada transcoder fallback (mis. FFmpeg.wasm) saat browser tidak mendukung H.264 `MediaRecorder`.
10. **Persistensi Upload Musik Lokal ke IndexedDB:** file upload manual masih memakai `URL.createObjectURL` di memori tab.
11. **Preview Wireframe Slot Reklame Kosong & Cloud Kampanye.**
12. **(Opsional) Bahasa SFX Tambahan:** `es`, `de`, `fr`, `pt` pada `public/sfx/edu/`.
13. **(QA Manual) Uji Rekam `9:16` & `16:9`:** keseimbangan volume & jeda *audio stitching* di studio.

---

## 2. Roadmap VClip Studio — Sisa Item Belum Dieksekusi

### VC-11 — Riwayat Persistensi Fingerprint & Pre-Export QC (Aman Kebijakan YouTube)
- Fungsi hitung `buildVClipFingerprint` & `computeVClipUniquenessScore` sudah ada di `src/sim/vclip/director.ts`; sisa pekerjaan:
  - Simpan riwayat *fingerprint* N lagu terakhir di `localStorage`/IndexedDB lintas sesi export.
  - Tampilkan peringatan & tombol auto-acak di modal Pre-Export QC bila terlalu mirip dengan video yang sudah pernah diexport.

### VC-12 — Pabrik Batch VClip & Persistensi Lokal
- **Batch VClip Adapter → `VG-5` `batchQueue.ts`:** impor banyak pasangan `.mp3`/`.wav` + `.LRC`/`.SRT` sekaligus untuk antre export otomatis `16:9` penuh + potongan Shorts `9:16` + CSV/PNG Proof-of-Play.
- **Persistensi IndexedDB:** simpan upload lagu, lirik, dan konfigurasi storyboard agar tidak hilang saat refresh browser.

### VC-13 — Multi-Band Audio Reactivity & Kinetic Lyric
- Perluas `audioAnalysis.ts` dari energi 1Hz menjadi pemisahan pita frekuensi **bass / mid-vokal / treble**: bass untuk *micro-zoom* & denyut cahaya, treble untuk partikel/bokeh, mid-vokal untuk gestur bernyanyi.
- Tambah **Kinetic Lyric Typography** (sorot kata-per-kata ala karaoke halus) dan opsi visualizer *waveform*/ring audio minimalis di overlay.

### VC-14 — Story Arc Templates & Detail Akting Karakter
- **Story Arc Templates:** susun alur otomatis (`Intro` sepi → `Verse` → `Chorus` dramatis / *split-screen* memori → `Outro` resolusi) lengkap dengan *speed ramp*.
- **Detail Akting Karakter:** kedip mata, ekspresi wajah, lip-sync sederhana, dan rambut tertiup angin dinamis.

### VC-15 — Smart Multi-Shorts Musik & AI Director (Opsional)
- **Multi-Window Auto-Shorts:** adaptasi konsep Hook/CTA `seriesFactory.ts` khusus nuansa channel musik (2–3 potongan hook/chorus/bridge berbeda per lagu, *lyric teaser* 1,5 detik di awal, *outro bridge* halus ke full MV + badge sponsor).
- **(Opsional) AI Lyric-to-Storyboard Director:** manfaatkan `@google/genai` + `server.ts` untuk menyusun emosi, lokasi, dan pergantian scene otomatis dari isi lirik.
