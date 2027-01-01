# Roadmap Eksekusi VClip Studio

> Setiap item diawali angka dan `[ ]`. Ubah menjadi `[x]` setelah selesai dieksekusi, lolos unit test, lolos build, dan diverifikasi di browser.

## Fase 1 — Fondasi Plugin, Sync & Ekspresi Emosi
1. [x] **Perluas Skema Manifest Plugin Adegan (`src/sim/vclip/pluginTypes.ts`):** tambah field `role` (`'anchor' | 'memory_solo' | 'memory_duo' | 'emotion_burst'`), `emotions`, `energy` (`1–5`), `idealDur` (`'short' | 'medium' | 'long'`), `maxPerSong`, `allowedMaps`, `setpiece`, dan `followUp` (tetap backward-compatible dengan plugin aksi lama).
2. [x] **Update Validator & Auto-Indexer (`scripts/sync-vclip.mjs`):** validasi metadata baru di `manifest.json` setiap folder plugin aksi/adegan dan daftarkan otomatis ke `src/vclip/registry.generated.ts` (*drop-in add & drop-out delete safe*).
3. [x] **Perluas Ekspresi Wajah Karakter (`src/vclip/characters/buildCharacterCore.ts` & `src/sim/vclip/storyArc.ts`):** tambah ekspresi berbasis `# Emosi` di luar 4 ekspresi lama (`angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, `relieved`) lengkap dengan alis, mata, mulut, dan kedip natural.

## Fase 2 — Scene Director 4 Faktor & Aturan Selingan 2 Orang
4. [x] **Hapus Paksa *Slot Ganjil = Mobil* (`src/sim/vclip/chaosDirector.ts`):** jadikan `drive_cruise` & `car_window_view` bagian dari pool `anchor` biasa tanpa mengubah rumus durasi `4 / 8 / 12 / 16 / 20 / 24` detik (`resolveChaosCutWindow`) maupun koleksi 30+ map.
5. [x] **Bangun Engine Scoring Adegan (`src/sim/vclip/sceneSelector.ts`):** modul pure TypeScript (`<= 200` baris, nol import `three`/DOM) yang menghitung `skor = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang` dengan proporsi: `anchor` ~40%, `memory_solo` ~25–30%, `memory_duo` **~15–20% (wajib ada, khusus selingan)**, dan `emotion_burst` ~10–15% (naik saat *Chorus* / energi tinggi).
6. [x] **Enforce Aturan Selingan Wajib 2 Orang:** pastikan dalam setiap lagu **minimal ada 1–2× adegan `memory_duo`** (disisipkan otomatis jika belum muncul sampai menjelang akhir lagu), **dilarang 2× berturut-turut** (*cooldown* minimal 1–2 slot non-duo), dan wajib diapit oleh `anchor` atau `memory_solo` (+ filter *flashback* halus bila mode utama karakter adalah solo).
7. [x] **Aktifkan *Mini-Chain* (`followUp`) & `maxPerSong`:** dukung peluang 40–60% transisi adegan natural (mis. *bertengkar* → *jalan menjauh* / *banting gitar*, *flashback manis* → *melamun di jendela*) dan batasi momen ikonik agar tidak berulang dalam 1 lagu.
8. [x] **Unit Test Pure Logic (`src/sim/vclip/sceneSelector.test.ts`):** uji distribusi peran, aturan selingan wajib `memory_duo` (min 1× & tidak pernah berurutan), `maxPerSong`, `followUp`, determinisme per seed (`scrub === MP4`), dan integritas durasi `4/8/12/16/20/24` detik.

## Fase 3 — Plugin Memori 1 Orang (`src/vclip/actions/<id>/`)
9. [x] **Batch 1 — Melankolis & Tenang (5 Plugin):** *menulis surat*, *membaca surat/foto lama*, *melamun di jendela hujan*, *memetik bunga*, *menyeruput kopi/teh sendirian* (lengkap dengan prop socket & pose deterministik terhadap `timeSec`).
10. [x] **Batch 2 — Emosi Meledak & Bangkit (5 Plugin):** *banting gitar* (`maxPerSong: 1`, `short`), *berteriak ke langit*, *menjatuhkan payung di hujan*, *mengepak koper*, *merentangkan tangan menyambut sunrise*.
11. [ ] **Batch 3 — Lanjutan Katalog `# Memori (1 Orang)`:** tambah adegan sisa secara bertahap per batch plugin kecil (`<= 150` baris per file, nol ubah monolit).

## Fase 4 — Plugin Memori 2 Orang / Selingan Wajib (`src/vclip/actions/<id>/`)
12. [x] **Batch 1 — Konflik & Perpisahan (4 Plugin):** *bertengkar/berdebat*, *duduk membelakangi*, *satu berjalan pergi meninggalkan*, *melambaikan tangan berpisah di halte/dermaga*.
13. [x] **Batch 2 — Romantis & Aktivitas Berdua (5 Plugin):** *berbagi payung saat hujan*, *berpegangan tangan*, *nonton bioskop bersama*, *naik kuda bersama*, *memeluk erat saat sedih*.
14. [ ] **Batch 3 — Lanjutan Katalog `# Memori (2 Orang)`:** perluas bertahap per batch plugin kecil (boncengan motor, api unggun, dansa pelan, taman hiburan, dll.).

## Fase 5 — Anti-Duplikat, UI Kontrol & Verifikasi
15. [x] **Integrasi Fingerprint Antar Lagu (`src/sim/vclip/fingerprintHistory.ts`):** simpan urutan `role` dan adegan pembuka/memori ke riwayat agar lagu baru menghindari struktur cerita yang sama.
16. [x] **UI Ringkas Tab Direktur (`src/components/vclip/tabs/VClipDirectorTab.tsx`):** tampilkan emosi/mood dominan lagu, status selingan 2 orang (*Aktif — Selingan Wajib*), serta preview ringkas urutan adegan hasil rumus (tanpa clutter UI).
17. [x] **Adapter Stage 3D & Overlay (`src/engine/vclip/vclipStage.ts`):** sambungkan selector baru + *veil flashback* tipis khusus selingan `memory_duo` pada cast solo (pastikan `dispose()` bersih agar RAM datar saat batch 4K/8K).
18. [ ] **Verifikasi Akhir:** jalankan `npm run vclip:sync`, unit test (`npx --yes tsx --test src/sim/vclip/vclip.test.ts src/sim/vclip/sceneSelector.test.ts`), `compile_applet`, `lint_applet` (khusus area VClip 0 error), dan uji visual di browser (`16:9` & `9:16`).

---

# Emosi

## Emosi Dasar (Inti)
1. [x] Senang (*happy / joy*)
2. [x] Sedih (*sad*)
3. [x] Marah (*angry*)
4. [x] Takut (*fear*)
5. [x] Terkejut (*surprise*)
6. [ ] Jijik / Tidak Suka (*disgust*)
7. [x] Netral / Tenang (*neutral / calm*)

## Emosi Romantis & Hangat
8. [ ] Cinta (*love*)
9. [x] Rindu (*longing*)
10. [x] Malu-malu (*shy / blushing*)
11. [ ] Kagum / Takjub (*awe / amazed*)
12. [ ] Penuh Harap (*hopeful*)
13. [x] Lega (*relieved*)
14. [ ] Bangga (*proud*)
15. [ ] Syukur (*grateful*)
16. [ ] Semangat / Euforia (*excited / euphoric*)

## Emosi Melankolis & Galau
17. [ ] Patah Hati (*heartbroken*)
18. [ ] Kecewa (*disappointed*)
19. [ ] Kesepian (*lonely*)
20. [ ] Menyesal (*regretful*)
21. [ ] Hampa / Lelah Batin (*empty / exhausted*)
22. [ ] Melamun / Nostalgia (*nostalgic*)

## Emosi Konflik & Tegang
23. [ ] Cemas / *Overthinking* (*anxious*)
24. [ ] Cemburu (*jealous*)
25. [ ] Curiga (*suspicious*)
26. [ ] Bingung (*confused*)
27. [ ] Frustrasi (*frustrated*)
28. [ ] Tertekan (*overwhelmed*)
29. [x] Berani / Bertekad (*determined / brave*)

# Memori (2 Orang)

## Romantis & Manis
1. [x] Berbagi payung saat hujan
2. [x] Berpegangan tangan sambil jalan santai
3. [ ] Menatap bintang atau kembang api berdua
4. [ ] Nonton *sunset* / *sunrise* berdampingan
5. [ ] Berdansa pelan bersama
6. [ ] Memakaikan jaket / syal ke pasangan
7. [ ] Memberi bunga atau hadiah kejutan
8. [ ] Foto bareng (*selfie*) / melihat album foto
9. [ ] Piknik berdua di taman
10. [ ] Merayakan ulang tahun (tiup lilin bersama)

## Aktivitas & Jalan-Jalan Bareng
11. [x] Nonton bioskop bersama
12. [x] Naik kuda bersama
13. [ ] Boncengan sepeda / motor
14. [ ] *Road trip* di dalam mobil berdua
15. [ ] Duduk berdampingan di kereta senja
16. [ ] Jalan di tepi pantai / main ombak / naik perahu
17. [ ] Main di taman hiburan (bianglala, ayunan, komidi putar)
18. [ ] Berkemah & duduk di depan api unggun
19. [ ] Main hujan-hujanan sambil tertawa
20. [ ] Masak bareng / ngopi di kafe malam
21. [ ] Bermain musik atau bernyanyi duet

## Konflik & Drama
22. [x] Bertengkar / berdebat panas
23. [x] Diam-diaman / duduk saling membelakangi
24. [x] Satu orang berjalan pergi meninggalkan yang lain
25. [ ] Salah paham / cemburu
26. [ ] Menjatuhkan atau mengembalikan barang kenangan
27. [ ] Bertemu kembali secara canggung
28. [ ] Meminta maaf & berbaikan

## Dukungan & Perpisahan
29. [x] Memeluk erat saat salah satu menangis
30. [ ] Mengusap air mata / menepuk bahu menenangkan
31. [ ] Duduk diam saling menemani tanpa banyak kata
32. [ ] Mengejar yang hendak pergi
33. [x] Melambaikan tangan berpisah di stasiun / halte / dermaga
34. [ ] Saling melambai sambil tertawa lepas

# Memori (1 Orang)

## Melankolis, Rindu & Merenung
1. [x] Menulis surat / buku harian
2. [x] Membaca ulang surat atau pesan lama
3. [ ] Menatap foto lama lalu menyimpannya
4. [ ] Membakar atau merobek foto / surat kenangan
5. [x] Melamun di balik jendela kamar saat hujan
6. [ ] Memeluk lutut di lantai / sudut kamar
7. [x] Menatap langit malam atau bintang sendirian
8. [ ] Berdiri diam di dermaga / jembatan memandang air
9. [ ] Melempar batu kecil ke danau atau laut
10. [ ] Melepas lampion harapan / meniup lilin sendirian
11. [ ] Menunggu lama sambil melihat jam di halte / stasiun

## Emosi Meledak & Konflik Batin
12. [x] Banting gitar / menjatuhkan alat musik
13. [ ] Melempar barang / menyapu isi meja
14. [ ] Memukul dinding atau meja dengan frustrasi
15. [x] Berteriak ke arah langit, bukit, atau laut
16. [ ] Merobek halaman buku harian / kertas sketsa
17. [x] Menjatuhkan atau melempar payung di tengah hujan
18. [x] Lari kencang tanpa arah di malam hari / hujan
19. [ ] Menatap cermin sambil menahan tangis atau marah
20. [ ] Mengacak rambut / menutup wajah karena tertekan

## Tenang, Lembut & Nostalgia
21. [x] Memetik bunga / meniup bunga dandelion
22. [ ] Menyiram tanaman di dekat jendela
23. [x] Menyeruput kopi atau teh hangat sendirian
24. [ ] Bermain gitar, piano, atau biola sendirian
25. [ ] Mendengarkan musik pakai *headphone* sambil memejamkan mata
26. [ ] Memotret pemandangan dengan kamera lama
27. [ ] Melukis atau menggambar sketsa
28. [ ] Duduk di ayunan kosong sambil mengayun pelan
29. [ ] Berjalan menyusuri jalanan sepi atau rel kereta
30. [ ] Menerbangkan pesawat kertas dari atap / bukit
31. [ ] Mengaduk pasir pantai dengan kaki

## Bangkit, Harapan & Perjalanan Baru
32. [x] Mengepak koper / memasukkan barang ke tas
33. [ ] Menutup pintu rumah lalu melangkah pergi
34. [ ] Membuka tirai / jendela menyambut matahari pagi
35. [ ] Meletakkan cincin, kalung, atau barang kenangan di meja
36. [ ] Menyalakan kembang api kecil (*sparkler*) sendirian
37. [x] Merentangkan tangan menyambut angin / *sunrise* di bukit
38. [x] Mengendarai mobil sendirian di jalan malam
39. [ ] Tersenyum lega menatap jalan panjang di depan

# Rumus Director Adegan (Everything is Plugin)

## Prinsip yang Tidak Diubah
- Rumus durasi acak kelipatan 4 detik (`4 / 8 / 12 / 16 / 20 / 24` detik) di `resolveChaosCutWindow` tetap utuh.
- Koleksi 30+ map/stage & setpiece tetap utuh.
- Prinsip **Everything is Plugin**: setiap adegan adalah plugin mandiri dengan `manifest.json` (`<= 150` baris soft cap / `<= 250` baris hard cap, pure sim terpisah dari 3D & UI).
- Hapus aturan paksa *slot ganjil = mobil* di `src/sim/vclip/chaosDirector.ts` (mobil menjadi salah satu `anchor` biasa).

## Skema Metadata Plugin Adegan (`manifest.json`)
- `role`: `'anchor'` (pola inti netral) | `'memory_solo'` | `'memory_duo'` | `'emotion_burst'`
- `emotions`: daftar emosi yang cocok (mis. `['sad', 'longing']`, `['love', 'happy']`, `['angry', 'frustrated']`)
- `energy`: `1` (tenang) sampai `5` (klimaks)
- `idealDur`: `'short'` (`4–8s`) | `'medium'` (`8–16s`) | `'long'` (`16–24s`)
- `maxPerSong`: batas kemunculan per lagu (mis. *banting gitar* = `1`, *jalan kaki* = bebas)
- `allowedMaps` / `setpiece` (opsional): menjaga logika lokasi (*nonton bioskop* indoor, *naik kuda* padang/gunung)
- `followUp` (opsional): daftar adegan lanjutan natural untuk *mini-chain*

## Rumus Pemilihan Adegan per Slot
```text
skor(adegan) = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang
```

### 1. Proporsi Alur (Pola Inti = Napas Video)
- **Anchor / Netral** (jalan, duduk, nyanyi pelan, naik mobil): **~38–42%**
- **Memori 1 Orang** (menulis surat, memetik bunga, melamun di jendela): **~25–30%**
- **Memori 2 Orang — Selingan Wajib** (nonton bioskop, naik kuda, bertengkar, berbagi payung): **~15–20%** (**WAJIB muncul minimal 1–2× per lagu**, tetapi **hanya sebagai selingan**: dilarang 2 slot berurutan, selalu diapit oleh `anchor` atau `memory_solo`, dan tetap bisa tampil sebagai *flashback* meski karakter utama solo)
- **Ledakan Emosi** (banting gitar, teriak ke langit, lari di hujan): **~10–15%** (naik menjadi **~35–40%** saat *Chorus* / energi tinggi)

### 2. Kesesuaian Durasi Slot
- Slot **`4s`** → utamakan cut cepat / klimaks (`emotion_burst`).
- Slot **`8s–12s`** → seimbang antara `anchor`, `memory_solo`, dan `memory_duo` singkat.
- Slot **`16s–24s`** → utamakan adegan naratif (`memory_duo` / `memory_solo` panjang / `anchor` perjalanan).

### 3. Mini-Chain (Alur Cerita Natural)
- Peluang **40–60%** mengikuti `followUp` dari adegan sebelumnya:
  - Contoh: *bertengkar* → *jalan menjauh* / *banting gitar* / *duduk membelakangi*.
  - Contoh: *flashback manis* (*nonton bioskop* / *berbagi payung*) → kembali ke `anchor` realitas (*melamun di jendela* / *duduk sendiri*).

### 4. Anti-Duplikat Dalam Lagu & Antar Lagu
- **Dalam 1 lagu:** *shuffle bag*, penalti `role` sama berurutan, dan hormati `maxPerSong` (momen ikonik tidak berulang).
- **Antar lagu:** catat urutan kategori dan adegan pembuka ke `fingerprintHistory` agar struktur cerita setiap video klip berbeda.
