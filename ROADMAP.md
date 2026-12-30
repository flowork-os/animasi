# ROADMAP — Sistem Reklame Komersil (Single Source of Truth)

Dokumen ini menjadi **satu-satunya acuan resmi (SSOT)** untuk arsitektur reklame 3D komersil di **FLOW-ANIMATION** agar setiap map lama maupun map baru otomatis mengikuti aturan standar industri yang sama di **semua mode** (Automatic, Manual, dan Edukasi).

---

## Visi & Prinsip Utama

1. **Inventory ≠ Campaign ≠ Policy** — pisahkan total antara titik pasang fisik di peta, materi iklan advertiser, dan tabel aturan penempatan.
2. **Satu Otak Tunggal (Single Resolver)** — tidak boleh ada logika penempatan reklame yang tercecer di masing-masing mode; semua mode memanggil resolver murni yang sama.
3. **Standar *Side-Anchor* Ala Mode Warna** — setiap billboard berdiri rapi di samping objek/jalur, menghadap sedikit ke arah datang kamera/kendaraan, sehingga objek belajar dan iklan sama-sama jelas terbaca.
4. **Aman untuk Advertiser & Nyaman untuk Penonton** — bebas spam, rasio media terkunci, tidak menutupi objek, dan tidak masuk zona branding khusus (`floworkos.com` & `FLOW KIDS TV`).

---

## Arsitektur 3 Lapisan (Standar Industri *In-Game Ads*)

### 1. Lapisan *Ad Inventory* (`AdAnchor` di Setiap Map)
Setiap map (lama maupun baru) cukup mendeklarasikan atau menandai titik pasang standar tanpa perlu tahu siapa advertisernya:
- **`anchorId`**: identitas stabil per slot di peta.
- **`kind`**: tipe titik (`wash_station`, `edu_target`, `checkpoint`, `roadside`, `perimeter`).
- **`position` & `headingRotY`**: posisi dunia dan arah gerak utama yang melewati slot.
- **`objectHalfW` & `localZOffset`**: lebar aman objek agar billboard otomatis menjaga jarak samping.
- **`allowedFormats`**: rasio frame yang diterima slot (`landscape_2_1`, `landscape_16_9`, `portrait_2_3`).
- **`priority`**: urutan prioritas pengisian slot saat kuota kampanye terbatas.
- **`brandingExclusionZones`**: radius steril di sekitar `floworkos.com` dan `FLOW KIDS TV` (selalu dilarang di semua mode).

> **Aturan Otomatis Map Baru:** saat map baru dibuat, sistem cukup membaca tag objek yang sudah ada (`color_tunnel`, `foam_car_wash`, `letter_block`, `shape_block`, `number_block`, hewan, atau titik rute) untuk membangkitkan `AdAnchor` secara otomatis.

### 2. Lapisan *Ad Campaign* (Data Advertiser)
Data komersil terpisah dari struktur peta:
- **`campaignId` & `advertiserName`**: identitas resmi klien.
- **`media`**: teks / gambar / video + dimensi pixel asli (`width × height`) dan `fitMode` (`cover` / `contain`).
- **`aspectContract`**: kontrak rasio baku sesuai tipe slot supaya materi iklan tidak pernah gepeng atau terpotong.
- **`shareOfVoice` / `copies`**: porsi alokasi slot yang dibeli klien.
- **`schedule`**: tanggal mulai/berakhir (`startAt` / `endAt`) dan status (`draft`, `active`, `paused`, `expired`).
- **`targetModes`**: pilihan tampil di semua mode atau mode tertentu saja.
- **`fallbackHouseAd`**: slot kosong otomatis terisi iklan rumah (`ADVERTISE HERE — contact ads@floworkos.com`).

### 3. Lapisan *Ad Policy* (1 Tabel Aturan Global)
Seluruh aturan jarak, frekuensi, dan perilaku dikunci di **satu file konfigurasi tunggal** (bukan `if/else` tersebar):

| Mode | Pola Slot | Ritme / Kelipatan | Jarak Minimum & Batas | Sisi & Orientasi |
|---|---|---|---|---|
| **Warna (`colors`)** | `wash_station` | 1 billboard tiap terowongan | Ikuti tiap booth | Side-anchor, serong ke arah datang (`±0.28 rad`) |
| **Eja Kata (`spell`)** | `edu_target` | 1 billboard tiap huruf | Sesuai jarak antar huruf | Selang-seling kanan → kiri looping |
| **A→Z (`az`)** | `edu_target` | Tiap objek ke-5 (`(i + 1) % 5 === 0`) | Sesuai urutan A→Z | Side-anchor, serong ke arah datang |
| **Shape (`shapes`)** | `edu_target` | Tiap objek ke-5 (`(i + 1) % 5 === 0`) | Sesuai urutan bentuk | Side-anchor, serong ke arah datang |
| **Find It! (`quiz`)** | `edu_target` | 1 ya, 2–3 tidak (loop) | Target ≥ `36m`, billboard ≥ `78m` (floor `62m`), maks `12` | Side-anchor, serong ke arah datang |
| **Manual / Free** | `wash_station` → `roadside` → `perimeter` | Sesuai prioritas slot | Rumus anti-spam psikologis (`90m+`) | Side-anchor menghadap jalur/tengah |

> **Aturan *Opposite-Side Flip* Global:** jika sisi utama masuk zona branding (`floworkos.com` / `FLOW KIDS TV`) atau keluar batas aman peta, resolver otomatis memindahkannya ke sisi seberang; slot hanya dilewati jika **kedua sisi** terblokir.

---

## Standar *Viewability* & Kualitas Komersil (IAB / MRC)

- **Definisi Tayangan Sah (*Viewable Impression*):** ≥ 50% bidang billboard terlihat di kamera selama minimal 1 detik tanpa terhalang objek lain, dengan sudut pandang yang masih terbaca jelas.
- **Anti-*Banner Blindness*:** pertahankan batas jarak psikologis dan batas maksimum plang per map agar slot terasa eksklusif, bernilai jual tinggi, dan tidak membuat penonton lelah.
- **1 Plang = 1 Iklan Tetap:** tidak berkedip atau ganti-ganti materi di plang yang sama selama satu sesi; rotasi dilakukan adil antar slot sesuai *Share of Voice*.
- **Kontrak Ukuran Media Baku:** hanya sediakan 3 format resmi (`Billboard 2.2:1`, `Videotron LED 2:1 / 16:9`, `Totem 2:3 / 9:16`) lengkap dengan validasi otomatis saat upload.

---

## Kebijakan Proteksi Slot Komersil

- **Mode Hiburan / Manual / Bebas:** billboard boleh ditabrak hingga patah & jatuh (atau bangkit lagi jika opsi aktif).
- **Mode Edukasi & Kampanye Sponsor (*Protected Mode*):** sediakan opsi per kampanye/mode agar plang tetap tegak (hanya bergetar/memantul ringan saat tersenggol) supaya logo sponsor selalu utuh sepanjang video atau livestream.
- **Audio Fokus Edukasi:** semua mode edukasi wajib bebas suara perang, tembakan, ledakan, sirene, dan teriakan manusia agar perhatian penonton tetap pada materi belajar dan tampilan brand yang bersih.

---

## Tahapan Eksekusi Roadmap

### Tahap 1 — Kunci Fondasi SSOT Placement
- [x] Satukan seluruh tipe `AdAnchor`, `AdCampaign`, dan `AdPolicy` ke dalam satu modul murni tanpa ketergantungan UI/Three.js (`src/sim/adPlatform.ts`).
- [x] Pindahkan aturan ritme semua mode (`colors`, `spell`, `az`, `shapes`, `quiz`, `manual/free`) ke **1 Mode Policy Table** (`AD_MODE_POLICY_TABLE`).
- [x] Jadikan resolver **side-anchor ala Mode Warna** sebagai standar tunggal untuk semua mode dan semua map (`resolveSideAnchorPlacement`).
- [x] Buat *test suite* deterministik yang memverifikasi seluruh kontrak jarak, ritme kelipatan, zona branding, dan rotasi adil di berbagai ukuran map (`src/sim/adPlatform.test.ts` & `src/sim/adBillboards.test.ts`).

### Tahap 2 — *Auto-Inventory* & Validator Map Baru
- [x] Buat generator `extractMapAdAnchors(objects, route)` agar map baru langsung memiliki slot siap pakai tanpa penempatan manual satu per satu.
- [x] Tambahkan **Map Ad Validator** otomatis (`validateAdPlacements`) yang menandai slot yang terlalu rapat, keluar batas, masuk zona branding, atau melebihi batas mode.
- [ ] Terapkan mode *preview slot kosong* (menampilkan wireframe/penanda slot di editor manual agar kreator mudah memeriksa tata letak).

### Tahap 3 — Manajemen Kampanye & Proteksi Komersil
- [x] Tambahkan pengaturan jadwal tayang (`startAt` / `endAt`), status aktif/pause, target mode, dan bobot *Share of Voice* per kampanye.
- [x] Tambahkan toggle **Protected Sponsor Slot** (tidak roboh saat ditabrak di mode edukasi / konten sponsor — hanya bergoyang ringan).
- [x] Tambahkan peringatan otomatis jika rasio media advertiser tidak cocok dengan kontrak frame slot atau kapasitas file terlalu besar.
- [x] Siapkan impor/ekspor konfigurasi kampanye (`.json`) untuk memudahkan perpindahan antar perangkat atau tim.

### Tahap 4 — *Proof of Play* & Analitik Tayangan
- [x] Tambahkan pelacak **Viewable Impression** berbasis kamera (menghitung berapa kali & total detik tiap `campaignId` benar-benar tampil ≥ 50% di layar selama ≥ 1.0 dtk).
- [x] Catat metrik per sesi/video (`campaignId`, `mode`, `mapId`, `impressions`, `viewableSeconds`).
- [x] Buat tab laporan & ekspor **CSV** sebagai bukti tayang resmi untuk advertiser.

### Tahap 5 — Siap Skala Cloud (Saat Klien Bertambah)
- [ ] Sinkronisasi data kampanye dan media dari server/cloud (menggantikan penyimpanan lokal browser) sehingga update iklan klien otomatis berlaku di semua perangkat tanpa rebuild aplikasi.
- [ ] Dukungan manajemen multi-klien, histori kampanye, dan batas kuota slot global otomatis.
