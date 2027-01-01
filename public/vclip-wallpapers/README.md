# Folder Wallpaper Langit VClip Studio (Auto-Index)

Taruh file gambar `.png`, `.jpg`, `.jpeg`, atau `.webp` di folder ini — **otomatis ter-index** saat dev/build atau jalankan `npm run wallpapers:sync`.

- **Tambah gambar:** cukup copy file ke folder ini (mis. `gunung_senja.png`). Otomatis muncul di pilihan wallpaper & masuk rotasi acak.
- **Hapus gambar:** cukup delete file dari folder ini. Otomatis hilang dari index & rotasi acak.
- **Rasio ideal:**
  - `2:1` (*equirectangular* 360°) → langsung dibungkus penuh ke kubah langit bola.
  - `16:9` / foto biasa → otomatis diubah jadi silinder *seamless mirror-tiled* (`[gambar | balik-horizontal]`) + *feather seam blend* + *horizon fog skirt* agar mulus tanpa patahan saat kamera bergerak ke kiri atau kanan.
