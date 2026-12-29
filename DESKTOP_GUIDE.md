# Panduan Versi Desktop — FLOW-ANIMATION (Linux & Windows)

Aplikasi ini bisa dijalankan sebagai **jendela desktop mandiri** (tanpa address bar browser, seperti aplikasi native) di **Linux** maupun **Windows** menggunakan server lokal super ringan (`scripts/desktop-server.mjs`) — tidak butuh Electron berat atau kompilasi ulang!

---

## 1. Syarat Ringan (Cukup Sekali)
- **Node.js v18+** (unduh dari `https://nodejs.org` atau paket Linux `nodejs`).
- **Browser berbasis Chromium** (Google Chrome, Chromium, Brave, atau Microsoft Edge) untuk membuka mode jendela desktop (`--app=...`). Jika tidak ada, launcher otomatis membuka browser bawaan.

---

## 2. Cara Jalan di Linux (One-Click `.desktop`)
1. **Paling Praktis (One-Click):** File **`FLOW-ANIMATION.desktop`** sudah tersedia langsung di folder utama proyek!
   - Di Ubuntu/GNOME: klik kanan **`FLOW-ANIMATION.desktop`** → pilih **Allow Launching** (cukup sekali), lalu klik ganda untuk langsung jalan.
   - Di KDE/XFCE/Cinnamon/Thunar: langsung klik ganda **`FLOW-ANIMATION.desktop`** (tandai *Mark as Executable / Trust* bila diminta pertama kali).
2. **Opsional — Pasang ke Menu Aplikasi & Desktop Linux (lengkap dengan ikon SVG asli):**
   ```bash
   chmod +x start-linux.sh launchers/install-linux-desktop.sh
   ./launchers/install-linux-desktop.sh
   ```
   Shortcut **`FLOW-ANIMATION`** akan muncul di menu aplikasi Linux dan di `~/Desktop`.
3. **Lewat Terminal:**
   ```bash
   ./start-linux.sh
   ```
   *(Jika habis mengubah kode, jalankan `./start-linux.sh --rebuild`.)*

---

## 3. Cara Jalan di Windows
1. Klik ganda **`start-windows.bat`** di folder proyek.
   *(Launcher otomatis menjalankan `npm install` jika pertama kali, memindai folder musik/plugin, mem-build `dist/`, dan membuka jendela desktop!)*
2. Jika habis mengubah kode, jalankan di CMD/PowerShell:
   ```bat
   start-windows.bat --rebuild
   ```
3. **Opsional — Buat Shortcut Desktop Windows:**
   Klik ganda **`launchers\create-windows-shortcut.bat`** untuk membuat ikon **`FLOW-ANIMATION.lnk`** langsung di Desktop.

---

## 4. Tambah Musik & Plugin Tanpa Build Ulang
Server desktop membaca dua folder berikut **secara langsung (live)**:
- **`public/music/`** → Taruh file `.mp3`, `.wav`, `.ogg`, `.m4a`, `.aac`, `.flac`, atau `.webm`, lalu klik **Scan Ulang** di panel **Audio & Musik**.
- **`public/plugins/`** → Taruh aset `.glb`/`.gltf`/`.obj`/`.fbx`/`.zip` atau peta `.json`.

Semua musik yang dipilih **otomatis ikut masuk ke rekaman video** baik untuk **Mode Shorts (`9:16`)** maupun **YouTube Normal (`16:9`)**.

---

## 5. Alternatif 1-Klik: Install PWA
Saat aplikasi sudah terbuka di Chrome / Edge / Brave (baik lewat URL hosted maupun launcher lokal), kamu juga bisa menekan tombol **Install App** di bilah atas atau ikon *Install* di address bar untuk memasang **FLOW-ANIMATION** sebagai aplikasi desktop PWA.
