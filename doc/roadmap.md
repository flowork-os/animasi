# Roadmap Eksekusi VClip Studio

> Setiap item diawali angka dan `[ ]`. Ubah menjadi `[x]` setelah selesai dieksekusi, lolos unit test, lolos build, dan diverifikasi di browser.
>
> **Aturan Baku Setiap Adegan:**
> - **Nol Hardcode:** semua adegan wajib bebas ganti map, warna baju, aksen, topi, sepatu, rambut, serta warna properti/kendaraan pilihan pengguna.
> - **Satu Paket (`[PAKET: ...]`):** adegan yang membutuhkan properti atau kendaraan **wajib membawa paket 3D lengkap** di dalam adegan tersebut dan menyembunyikan properti pribadi yang duplikat (mis. gitar/payung di badan/tangan).
> - **Mode Animasi (`[SEKALI]` vs `[LOOP]`):** adegan aksi dramatis/aksi perubahan keadaan **wajib `[SEKALI]`** menggunakan waktu lokal segmen (`localSec`) lalu lanjut ke pose tenang/santai — **dilarang looping** berulang-ulang di dalam satu slot.

## Fase 1 — Fondasi Plugin, Sync & Ekspresi Emosi
1. [x] **Perluas Skema Manifest Plugin Adegan (`src/sim/vclip/pluginTypes.ts`):** tambah field `role` (`'anchor' | 'memory_solo' | 'memory_duo' | 'emotion_burst'`), `emotions`, `energy` (`1–5`), `idealDur` (`'short' | 'medium' | 'long'`), `maxPerSong`, `allowedMaps`, `setpiece`, dan `followUp` (tetap backward-compatible dengan plugin aksi lama).
2. [x] **Update Validator & Auto-Indexer (`scripts/sync-vclip.mjs`):** validasi metadata baru di `manifest.json` setiap folder plugin aksi/adegan dan daftarkan otomatis ke `src/vclip/registry.generated.ts` (*drop-in add & drop-out delete safe*).
3. [x] **Perluas Ekspresi Wajah Karakter (`src/vclip/characters/buildCharacterCore.ts` & `src/sim/vclip/storyArc.ts`):** tambah ekspresi berbasis `# Emosi` (`angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, `relieved`) lengkap dengan alis, mata, mulut, dan kedip natural.

## Fase 2 — Scene Director 4 Faktor & Aturan Selingan 2 Orang
4. [x] **Hapus Paksa *Slot Ganjil = Mobil* (`src/sim/vclip/chaosDirector.ts`):** jadikan `drive_cruise` & `car_window_view` bagian dari pool `anchor` biasa tanpa mengubah rumus durasi `4 / 8 / 12 / 16 / 20 / 24` detik (`resolveChaosCutWindow`) maupun koleksi 30+ map.
5. [x] **Bangun Engine Scoring Adegan (`src/sim/vclip/sceneSelector.ts`):** modul pure TypeScript (`<= 250` baris, nol import `three`/DOM) yang menghitung `skor = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang` dengan proporsi: `anchor` ~40%, `memory_solo` ~25–30%, `memory_duo` **~15–20% (wajib ada, khusus selingan)**, dan `emotion_burst` ~10–15% (naik saat *Chorus* / energi tinggi).
6. [x] **Enforce Aturan Selingan Wajib 2 Orang:** pastikan dalam setiap lagu **minimal ada 1–2× adegan `memory_duo`** (disisipkan otomatis jika belum muncul sampai menjelang akhir lagu), **dilarang 2× berturut-turut** (*cooldown* minimal 1–2 slot non-duo), dan wajib diapit oleh `anchor` atau `memory_solo` (+ filter *flashback* halus bila mode utama karakter adalah solo).
7. [x] **Aktifkan *Mini-Chain* (`followUp`) & `maxPerSong`:** dukung peluang 40–60% transisi adegan natural dan batasi momen ikonik agar tidak berulang dalam 1 lagu.
8. [x] **Unit Test Pure Logic (`src/sim/vclip/sceneSelector.test.ts`):** uji distribusi peran, aturan selingan wajib `memory_duo`, `maxPerSong`, `followUp`, determinisme per seed, non-looping one-shot, dan integritas durasi `4/8/12/16/20/24` detik.

## Fase 3 — Plugin Memori 1 Orang (`src/vclip/actions/<id>/`)
9. [x] **Batch 1 — Melankolis & Tenang (5 Plugin):** *menulis surat*, *membaca surat/foto lama*, *melamun di jendela hujan*, *memetik bunga* (`[SEKALI]` + paket semak bunga & bunga di tangan), *menyeruput kopi/teh sendirian*.
10. [x] **Batch 2 — Emosi Meledak & Bangkit (5 Plugin):** *banting gitar* (`[SEKALI]` + paket gitar ikut warna prop), *berteriak ke langit*, *menjatuhkan payung di hujan* (`[SEKALI]` + paket payung ikut warna prop), *mengepak koper* (`[SEKALI]` + paket koper tutup sekali), *merentangkan tangan menyambut sunrise*.
11. [x] **Batch 3 — Lanjutan Katalog `# Memori (1 Orang)` (5 Plugin Baru):** *melepas lampion harapan* (`[SEKALI]`), *melempar batu ke air* (`[SEKALI]`), *memeluk lutut di lantai* (`[LOOP]`), *bermain gitar sendirian* (`[LOOP]`), *menerbangkan pesawat kertas* (`[SEKALI]`).
12. [x] **Batch 4 — Lanjutan Katalog `# Memori (1 Orang)` (5 Plugin Baru):** *menatap foto lama* (`[SEKALI]`), *merobek surat kenangan* (`[SEKALI]`), *menyiram tanaman* (`[LOOP]`), *mendengarkan headphone* (`[LOOP]`), *menyalakan sparkler* (`[LOOP]`).
13. [x] **Batch 5 — Lanjutan Katalog `# Memori (1 Orang)` (5 Plugin Baru):** *memotret kamera retro* (`[SEKALI]`), *melukis di kanvas* (`[LOOP]`), *main ayunan sendirian* (`[LOOP]`), *melihat jam menunggu* (`[LOOP]`), *menutup wajah tertekan* (`[LOOP]`).
14. [x] **Batch 6 — Lanjutan Katalog `# Memori (1 Orang)` (5 Plugin Baru):** *menyapu isi meja* (`[SEKALI]`), *memukul meja frustrasi* (`[SEKALI]`), *menatap cermin* (`[LOOP]`), *menutup pintu pergi* (`[SEKALI]`), *meletakkan cincin* (`[SEKALI]`).
15. [x] **Batch 7 — Penutup Katalog `# Memori (1 Orang)` (6 Plugin Baru — 100% Lengkap):** *berdiri diam di dermaga* (`[LOOP]`), *merobek halaman buku harian* (`[SEKALI]`), *menyusuri rel kereta* (`[LOOP]`), *mengaduk pasir pantai* (`[LOOP]`), *membuka tirai pagi* (`[SEKALI]`), *tersenyum lega ke depan* (`[LOOP]`).

## Fase 4 — Plugin Memori 2 Orang / Selingan Wajib (`src/vclip/actions/<id>/`)
16. [x] **Batch 1 — Konflik & Perpisahan (4 Plugin):** *bertengkar/berdebat*, *duduk membelakangi*, *satu berjalan pergi meninggalkan* (`[SEKALI]`), *melambaikan tangan berpisah di halte/dermaga*.
17. [x] **Batch 2 — Romantis & Aktivitas Berdua (5 Plugin):** *berbagi payung saat hujan* (paket payung ikut warna prop), *berpegangan tangan*, *nonton bioskop bersama*, *naik kuda bersama*, *memeluk erat saat sedih*.
18. [x] **Batch 3 — Lanjutan Katalog `# Memori (2 Orang)` (6 Plugin termasuk Motor):** *boncengan motor* (`[LOOP]`, selesai), *api unggun berdua* (`[LOOP]`), *berdansa pelan bersama* (`[LOOP]`), *memberi bunga kejutan* (`[SEKALI]`), *menatap bintang/kembang api berdua* (`[LOOP]`), *meminta maaf & berbaikan* (`[SEKALI]`).
19. [x] **Batch 4 — Lanjutan Katalog `# Memori (2 Orang)` (5 Plugin Baru):** *nonton sunset berdampingan* (`[LOOP]`), *memakaikan syal* (`[SEKALI]`), *piknik berdua* (`[LOOP]`), *ulang tahun tiup lilin* (`[SEKALI]`), *menepuk bahu menenangkan* (`[LOOP]`).
20. [x] **Batch 5 — Lanjutan Katalog `# Memori (2 Orang)` (5 Plugin Baru):** *foto bareng selfie* (`[SEKALI]`), *ngopi di kafe berdua* (`[LOOP]`), *duet musik berdua* (`[LOOP]`), *main hujan-hujanan* (`[LOOP]`), *melambai tertawa lepas* (`[LOOP]`).
21. [x] **Batch 6 — Lanjutan Katalog `# Memori (2 Orang)` (5 Plugin Baru):** *naik perahu berdua* (`[LOOP]`), *mengembalikan kotak kenangan* (`[SEKALI]`), *bertemu kembali canggung* (`[SEKALI]`), *duduk diam menemani* (`[LOOP]`), *mengejar yang pergi* (`[SEKALI]`).
22. [x] **Batch 7 — Penutup Katalog `# Memori (2 Orang)` (4 Plugin Baru — 100% Lengkap):** *road trip mobil berdua* (`[LOOP]`), *kereta senja berdua* (`[LOOP]`), *taman hiburan berdua* (`[LOOP]`), *salah paham / cemburu* (`[LOOP]`).

## Fase 5 — Anti-Duplikat, UI Kontrol & Verifikasi
23. [x] **Integrasi Fingerprint Antar Lagu (`src/sim/vclip/fingerprintHistory.ts`):** simpan urutan `role`, adegan pembuka, dan selingan `memory_duo` pertama ke riwayat.
24. [x] **UI Ringkas Tab Direktur (`src/components/vclip/tabs/VClipDirectorTab.tsx`):** tampilkan emosi dominan lagu, status selingan 2 orang (*Aktif — Wajib*), serta preview ringkas urutan adegan.
25. [x] **Adapter Stage 3D & Overlay (`src/engine/vclip/vclipStage.ts`):** sambungkan `localSec` one-shot, posisi tangan (`handRSocket`), warna dinamis properti/kendaraan, suppression prop duplikat, dan *veil flashback* tipis pada selingan solo.
26. [x] **Verifikasi Akhir:** `npm run vclip:sync`, unit test, `compile_applet`, cek TS VClip, dan uji visual browser (`16:9` & `9:16`).

---

# Daftar Wajib Satu Paket (`[PAKET]` & `[SEKALI]` / `[LOOP]`)

| Adegan | Paket 3D Wajib | Mode | Aturan Anti-Hardcode & Anti-Duplikat |
|---|---|---|---|
| Memetik bunga (`pick_flower`) | Semak bunga (4 kuntum) di tanah + bunga petikan nempel di tangan | `[SEKALI]` | Petik sekali → berdiri kagumi; kaki bersih dari semak |
| Banting gitar (`smash_guitar`) | Gitar akustik 3D di tangan → tergeletak di tanah | `[SEKALI]` | Ikut `propColor` pengguna; sembunyikan gitar pribadi |
| Menjatuhkan payung (`drop_umbrella`) | Payung 3D di tangan → jatuh miring di tanah | `[SEKALI]` | Ikut `propColor` pengguna; sembunyikan payung pribadi |
| Menulis surat (`write_letter`) | Meja kayu + kertas surat + pena bergerak | `[LOOP]` | Ikut map, baju, dan topi pengguna |
| Membaca surat/foto (`read_letter`) | Lembar surat/foto bersegel di depan karakter | `[LOOP]` | Ikut map, baju, dan topi pengguna |
| Menyeruput kopi/teh (`sip_coffee`) | Cangkir kopi/teh + uap panas nempel di tangan | `[LOOP]` | Ikut map, baju, dan topi pengguna |
| Mengepak koper (`pack_suitcase`) | Koper terbuka → tutup koper menutup sekali | `[SEKALI]` | Tetap tertutup sampai ganti slot |
| Melepas lampion (`release_lantern`) | Lampion kertas hangat menyala di tangan → melayang ke langit | `[SEKALI]` | Dilepas sekali lalu karakter menatap ke atas |
| Melempar batu (`throw_stone`) | Batu kecil + 3 cincin riak air meluas | `[SEKALI]` | Dilempar sekali → riak menyebar & karakter mengamati |
| Main gitar solo (`play_guitar_solo`) | Gitar akustik 3D di dada | `[LOOP]` | Ikut `propColor` pengguna; sembunyikan gitar pribadi |
| Pesawat kertas (`paper_plane`) | Pesawat kertas lipat di tangan → meluncur jauh | `[SEKALI]` | Dilempar sekali lalu menatap pesawat melayang |
| Berbagi payung (`duo_umbrella`) | Payung besar transparan di atas dua karakter | `[LOOP]` | Ikut `propColor` pengguna; sembunyikan payung pribadi |
| Nonton bioskop (`duo_cinema`) | Layar bioskop berkedip + ember popcorn + bangku | `[LOOP]` | Dua karakter duduk berdampingan menghadap layar |
| Naik kuda bareng (`duo_horse_ride`) | Kuda 3D dengan kaki berlari + sadel tandem | `[LOOP]` | Dua karakter tandem depan-belakang searah hadap kuda |
| Boncengan motor (`duo_motor_ride`) | Motor 3D (roda berputar, lampu, knalpot) | `[LOOP]` | Warna motor ikut `carColor` pengguna; tandem depan-belakang |
| Satu berjalan pergi (`duo_walk_away`) | Dua karakter (satu diam, satu menjauh) | `[SEKALI]` | Berjalan menjauh sekali → berhenti & menoleh (nol teleport) |
| Api unggun berdua (`duo_campfire`) | Tumpukan kayu + api berkobar dinamis + cahaya hangat | `[LOOP]` | Dua karakter duduk berhadapan menghangatkan diri |
| Memberi bunga kejutan (`duo_give_flower`) | Buket bunga cerah berpindah dari pemberi ke penerima | `[SEKALI]` | Diserahkan sekali → penerima menerima & tersenyum |
| Menatap bintang (`duo_stargaze`) | Kilau bintang/percik cahaya malam lembut di langit atas | `[LOOP]` | Dua karakter duduk berdampingan menatap langit |
| Menatap foto lama (`look_photo`) | Bingkai foto kenangan di depan dada | `[SEKALI]` | Ditatap lalu dipeluk lembut tanpa loop |
| Merobek surat (`tear_letter`) | Surat utuh → terbelah dua + 6 serpihan jatuh | `[SEKALI]` | Robek sekali lalu serpihan jatuh ke lantai |
| Menyiram tanaman (`water_plant`) | Pot tanaman berbunga + teko siram + tetes air | `[LOOP]` | Warna teko ikut `propColor` pengguna |
| Pakai headphone (`listen_headphones`) | Headphone over-ear di kepala | `[LOOP]` | Warna bando ikut `propColor` pengguna |
| Main sparkler (`hold_sparkler`) | Tongkat kembang api + percik emas + cahaya hangat | `[LOOP]` | Terpasang mengikuti tangan kanan karakter |
| Memakaikan syal (`duo_share_scarf`) | Syal rajut hangat berpindah ke bahu pasangan | `[SEKALI]` | Warna syal ikut `propColor` pengguna |
| Piknik berdua (`duo_picnic`) | Tikar garis + keranjang piknik + 2 cangkir | `[LOOP]` | Dua karakter duduk santai saling berhadapan |
| Tiup lilin ulang tahun (`duo_birthday`) | Meja bundar + kue + 3 lilin menyala → asap | `[SEKALI]` | Ditiup sekali lalu lilin padam & bertepuk tangan |
| Memotret kamera retro (`take_photo`) | Kamera retro + flash cahaya | `[SEKALI]` | Warna trim ikut `propColor`; flash menyala sekali |
| Melukis di kanvas (`paint_canvas`) | Easel kayu + kanvas lukisan 2 sisi + kuas | `[LOOP]` | Warna cat/matahari ikut `propColor` |
| Main ayunan (`sit_swing`) | Rangka ayunan kayu + tali + papan dudukan | `[LOOP]` | Gerakan ayunan sinkron dengan pose duduk |
| Melihat jam menunggu (`check_watch`) | Jam tangan di pergelangan kiri | `[LOOP]` | Warna tali jam ikut `propColor` |
| Foto bareng selfie (`duo_selfie`) | Ponsel/kamera + flash cahaya | `[SEKALI]` | Warna casing ikut `propColor`; flash sekali |
| Ngopi di kafe (`duo_cafe_date`) | Meja kafe + 2 kursi + 2 cangkir beruap + lampu | `[LOOP]` | Dua karakter duduk hangat saling berhadapan |
| Duet musik (`duo_duet_music`) | Gitar akustik + stand mikrofon | `[LOOP]` | Gitar ikut `propColor`; sembunyikan gitar pribadi |
| Main hujan-hujanan (`duo_play_rain`) | 4 cincin cipratan air di tanah | `[LOOP]` | Dua karakter bermain ceria di hujan |
| Menyapu isi meja (`sweep_desk`) | Meja kayu + cangkir + buku + kertas | `[SEKALI]` | Cangkir ikut `propColor`; disapu sekali jatuh ke lantai |
| Memukul meja (`pound_table`) | Meja kayu bergetar saat dipukul | `[SEKALI]` | Pukul sekali → berhenti menunduk |
| Menatap cermin (`look_mirror`) | Cermin berbingkai 2 sisi | `[LOOP]` | Refleksi tampak dari dua arah kamera |
| Menutup pintu (`close_door`) | Kusen + daun pintu berengsel + gagang | `[SEKALI]` | Pintu ikut `propColor`; tutup sekali lalu melangkah maju |
| Meletakkan cincin (`place_ring`) | Meja kayu + kotak beludru + cincin emas | `[SEKALI]` | Kotak ikut `propColor`; diletakkan sekali di atas meja |
| Naik perahu berdua (`duo_rowboat`) | Perahu kayu berhaluan runcing + 2 dayung + air | `[LOOP]` | Garis tepi perahu ikut `propColor`; dua karakter duduk searah |
| Mengembalikan kotak kenangan (`duo_return_box`) | Kotak kenangan berpita berpindah tangan | `[SEKALI]` | Pita ikut `propColor`; diserahkan sekali di sisi kamera |
| Berdiri di dermaga (`stand_pier`) | Papan dermaga kayu + pagar + air | `[LOOP]` | Tutup tiang ikut `propColor` |
| Merobek halaman buku (`rip_diary`) | Buku harian terbuka + lembaran & 4 serpihan jatuh | `[SEKALI]` | Sampul ikut `propColor`; robek sekali lalu menunduk |
| Menyusuri rel kereta (`walk_tracks`) | Rel baja ganda + 9 bantalan kayu | `[LOOP]` | Karakter melangkah seimbang di atas rel |
| Mengaduk pasir pantai (`kick_sand`) | Hamparan pasir + 5 percik debu lembut | `[LOOP]` | Gerakan kaki selaras dengan cipratan pasir |
| Membuka tirai pagi (`open_curtain`) | Jendela bercahaya pagi + 2 tirai geser | `[SEKALI]` | Tirai ikut `propColor`; terbuka sekali menyisakan lipatan rapi |
| Road trip mobil (`duo_road_trip`) | Mobil konvertibel atap terbuka + 4 roda berputar + setir | `[LOOP]` | Warna bodi ikut `carColor`; dua karakter duduk berdampingan |
| Kereta senja (`duo_train_ride`) | Kabin jendela senja + tiang melintas + bangku empuk | `[LOOP]` | Warna kursi ikut `propColor`; dua karakter bersandar santai |
| Taman hiburan (`duo_amusement_park`) | Bianglala bercahaya berputar + 8 gondola warna | `[LOOP]` | Rangka lampu ikut `propColor`; dua karakter menatap kagum |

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
1. [x] Berbagi payung saat hujan — `[PAKET: payung besar]` · `[LOOP]`
2. [x] Berpegangan tangan sambil jalan santai — `[POSE]` · `[LOOP]`
3. [x] Menatap bintang atau kembang api berdua — `[PAKET: kilau langit malam]` · `[LOOP]`
4. [x] Nonton *sunset* / *sunrise* berdampingan — `[POSE]` · `[LOOP]`
5. [x] Berdansa pelan bersama — `[POSE]` · `[LOOP]`
6. [x] Memakaikan jaket / syal ke pasangan — `[PAKET: syal]` · `[SEKALI]`
7. [x] Memberi bunga atau hadiah kejutan — `[PAKET: buket bunga]` · `[SEKALI]`
8. [x] Foto bareng (*selfie*) / melihat album foto — `[PAKET: kamera/ponsel/album]` · `[SEKALI]`
9. [x] Piknik berdua di taman — `[PAKET: tikar + keranjang piknik]` · `[LOOP]`
10. [x] Merayakan ulang tahun (tiup lilin bersama) — `[PAKET: kue + lilin]` · `[SEKALI]`

## Aktivitas & Jalan-Jalan Bareng
11. [x] Nonton bioskop bersama — `[PAKET: layar bioskop + popcorn + bangku]` · `[LOOP]`
12. [x] Naik kuda bersama — `[PAKET: kuda 3D tandem]` · `[LOOP]`
13. [x] Boncengan sepeda / motor — `[PAKET: motor 3D warna carColor]` · `[LOOP]`
14. [x] *Road trip* di dalam mobil berdua — `[PAKET: mobil 3D]` · `[LOOP]`
15. [x] Duduk berdampingan di kereta senja — `[PAKET: setpiece kereta]` · `[LOOP]`
16. [x] Jalan di tepi pantai / main ombak / naik perahu — `[PAKET: perahu / air]` · `[LOOP]`
17. [x] Main di taman hiburan (bianglala, ayunan, komidi putar) — `[PAKET: wahana]` · `[LOOP]`
18. [x] Berkemah & duduk di depan api unggun — `[PAKET: api unggun + kayu + cahaya]` · `[LOOP]`
19. [x] Main hujan-hujanan sambil tertawa — `[PAKET: cuaca hujan]` · `[LOOP]`
20. [x] Masak bareng / ngopi di kafe malam — `[PAKET: meja kafe + 2 cangkir]` · `[LOOP]`
21. [x] Bermain musik atau bernyanyi duet — `[PAKET: gitar/mikrofon]` · `[LOOP]`

## Konflik & Drama
22. [x] Bertengkar / berdebat panas — `[POSE]` · `[LOOP]`
23. [x] Diam-diaman / duduk saling membelakangi — `[PAKET: bangku]` · `[LOOP]`
24. [x] Satu orang berjalan pergi meninggalkan yang lain — `[POSE]` · `[SEKALI]`
25. [x] Salah paham / cemburu — `[POSE]` · `[LOOP]`
26. [x] Menjatuhkan atau mengembalikan barang kenangan — `[PAKET: kotak/surat]` · `[SEKALI]`
27. [x] Bertemu kembali secara canggung — `[POSE]` · `[SEKALI]`
28. [x] Meminta maaf & berbaikan — `[POSE]` · `[SEKALI]`

## Dukungan & Perpisahan
29. [x] Memeluk erat saat salah satu menangis — `[POSE]` · `[LOOP]`
30. [x] Mengusap air mata / menepuk bahu menenangkan — `[POSE]` · `[LOOP]`
31. [x] Duduk diam saling menemani tanpa banyak kata — `[PAKET: bangku]` · `[LOOP]`
32. [x] Mengejar yang hendak pergi — `[POSE]` · `[SEKALI]`
33. [x] Melambaikan tangan berpisah di stasiun / halte / dermaga — `[POSE]` · `[LOOP]`
34. [x] Saling melambai sambil tertawa lepas — `[POSE]` · `[LOOP]`

# Memori (1 Orang)

## Melankolis, Rindu & Merenung
1. [x] Menulis surat / buku harian — `[PAKET: meja + kertas + pena]` · `[LOOP]`
2. [x] Membaca ulang surat atau pesan lama — `[PAKET: surat bersegel]` · `[LOOP]`
3. [x] Menatap foto lama lalu menyimpannya — `[PAKET: bingkai foto]` · `[SEKALI]`
4. [x] Membakar atau merobek foto / surat kenangan — `[PAKET: surat + bara/serpihan]` · `[SEKALI]`
5. [x] Melamun di balik jendela kamar saat hujan — `[PAKET: bangku/jendela]` · `[LOOP]`
6. [x] Memeluk lutut di lantai / sudut kamar — `[POSE]` · `[LOOP]`
7. [x] Menatap langit malam atau bintang sendirian — `[POSE]` · `[LOOP]`
8. [x] Berdiri diam di dermaga / jembatan memandang air — `[POSE]` · `[LOOP]`
9. [x] Melempar batu kecil ke danau atau laut — `[PAKET: batu + riak air]` · `[SEKALI]`
10. [x] Melepas lampion harapan / meniup lilin sendirian — `[PAKET: lampion hangat]` · `[SEKALI]`
11. [x] Menunggu lama sambil melihat jam di halte / stasiun — `[PAKET: jam/halte]` · `[LOOP]`

## Emosi Meledak & Konflik Batin
12. [x] Banting gitar / menjatuhkan alat musik — `[PAKET: gitar warna propColor]` · `[SEKALI]`
13. [x] Melempar barang / menyapu isi meja — `[PAKET: meja + barang]` · `[SEKALI]`
14. [x] Memukul dinding atau meja dengan frustrasi — `[PAKET: dinding/meja]` · `[SEKALI]`
15. [x] Berteriak ke arah langit, bukit, atau laut — `[POSE]` · `[LOOP]`
16. [x] Merobek halaman buku harian / kertas sketsa — `[PAKET: buku + kertas]` · `[SEKALI]`
17. [x] Menjatuhkan atau melempar payung di tengah hujan — `[PAKET: payung warna propColor]` · `[SEKALI]`
18. [x] Lari kencang tanpa arah di malam hari / hujan — `[POSE]` · `[LOOP]`
19. [x] Menatap cermin sambil menahan tangis atau marah — `[PAKET: cermin]` · `[LOOP]`
20. [x] Mengacak rambut / menutup wajah karena tertekan — `[POSE]` · `[LOOP]`

## Tenang, Lembut & Nostalgia
21. [x] Memetik bunga / meniup bunga dandelion — `[PAKET: semak bunga + bunga tangan]` · `[SEKALI]`
22. [x] Menyiram tanaman di dekat jendela — `[PAKET: pot tanaman + teko siram]` · `[LOOP]`
23. [x] Menyeruput kopi atau teh hangat sendirian — `[PAKET: cangkir + uap]` · `[LOOP]`
24. [x] Bermain gitar, piano, atau biola sendirian — `[PAKET: gitar warna propColor]` · `[LOOP]`
25. [x] Mendengarkan musik pakai *headphone* sambil memejamkan mata — `[PAKET: headphone]` · `[LOOP]`
26. [x] Memotret pemandangan dengan kamera lama — `[PAKET: kamera retro]` · `[SEKALI]`
27. [x] Melukis atau menggambar sketsa — `[PAKET: easel + kanvas + kuas]` · `[LOOP]`
28. [x] Duduk di ayunan kosong sambil mengayun pelan — `[PAKET: ayunan]` · `[LOOP]`
29. [x] Berjalan menyusuri jalanan sepi atau rel kereta — `[POSE]` · `[LOOP]`
30. [x] Menerbangkan pesawat kertas dari atap / bukit — `[PAKET: pesawat kertas]` · `[SEKALI]`
31. [x] Mengaduk pasir pantai dengan kaki — `[POSE]` · `[LOOP]`

## Bangkit, Harapan & Perjalanan Baru
32. [x] Mengepak koper / memasukkan barang ke tas — `[PAKET: koper tutup sekali]` · `[SEKALI]`
33. [x] Menutup pintu rumah lalu melangkah pergi — `[PAKET: pintu]` · `[SEKALI]`
34. [x] Membuka tirai / jendela menyambut matahari pagi — `[PAKET: tirai/jendela]` · `[SEKALI]`
35. [x] Meletakkan cincin, kalung, atau barang kenangan di meja — `[PAKET: meja + cincin]` · `[SEKALI]`
36. [x] Menyalakan kembang api kecil (*sparkler*) sendirian — `[PAKET: sparkler]` · `[LOOP]`
37. [x] Merentangkan tangan menyambut angin / *sunrise* di bukit — `[POSE]` · `[LOOP]`
38. [x] Mengendarai mobil sendirian di jalan malam — `[PAKET: mobil warna carColor]` · `[LOOP]`
39. [x] Tersenyum lega menatap jalan panjang di depan — `[POSE]` · `[LOOP]`

# Rumus Director Adegan (Everything is Plugin)

## Prinsip yang Tidak Diubah
- Rumus durasi acak kelipatan 4 detik (`4 / 8 / 12 / 16 / 20 / 24` detik) di `resolveChaosCutWindow` tetap utuh.
- Koleksi 30+ map/stage & setpiece tetap utuh.
- Prinsip **Everything is Plugin**: setiap adegan adalah plugin mandiri dengan `manifest.json` (`<= 150` baris soft cap / `<= 250` baris hard cap, pure sim terpisah dari 3D & UI).
- Aturan paksa *slot ganjil = mobil* di `src/sim/vclip/chaosDirector.ts` sudah dihapus.

## Rumus Pemilihan Adegan per Slot
```text
skor(adegan) = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang
```
- **Anchor / Netral:** ~38–42%
- **Memori 1 Orang:** ~25–30%
- **Memori 2 Orang — Selingan Wajib:** ~15–20% (min 1–2× per lagu, tidak pernah berurutan, *flashback veil* tipis saat cast solo)
- **Ledakan Emosi:** ~10–15% (naik saat *Chorus* / energi tinggi)
