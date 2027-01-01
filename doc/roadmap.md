# Roadmap Eksekusi VClip Studio (Khusus Item Belum Selesai)

> **Catatan:** Seluruh item yang sudah `[x]` selesai (Fase 1–5: `127` plugin / `81` aksi, `12` ekspresi wajah, `39/39` Memori 1 Orang, `34/34` Memori 2 Orang, dan `50` paket properti 3D) telah dipindahkan ke **`doc/filtur.md` Bagian 13**.
> Dokumen ini **hanya menyimpan item yang BELUM dieksekusi (`[ ]`)**.
>
> **Aturan Baku Setiap Adegan:**
> - **Nol Hardcode:** semua adegan wajib bebas ganti map, warna baju, aksen, topi, sepatu, rambut, serta warna properti/kendaraan (`propColor`/`carColor`) pilihan pengguna.
> - **Satu Paket (`[PAKET: ...]`):** adegan yang membutuhkan properti atau wahana/kendaraan **wajib membawa paket 3D lengkap** di dalam adegan tersebut dan menyembunyikan properti pribadi yang duplikat (mis. gitar/payung di badan/tangan).
> - **Mode Animasi (`[SEKALI]` vs `[LOOP]`):** adegan aksi dramatis atau perubahan keadaan **wajib `[SEKALI]` (DILARANG LOOPING)** memakai waktu lokal segmen (`localSec`), lalu berhenti rapi di pose tenang/akhir — tidak boleh mengulang-ulang dalam 1 slot.

---

## Fase 6 — Pemerataan Acak Direktur (Target 81/81 Adegan Aktif)
> **Temuan Simulasi (60 lagu / 960 slot):** semua 81 plugin sudah masuk pool, tetapi hanya **60/81** yang pernah terpilih dan **21 adegan belum pernah muncul (`0x`)**: `check_watch`, `cover_face`, `read_letter`, `smash_guitar`, `sweep_desk`, `water_plant`, `write_letter`, `duo_argue`, `duo_awkward_meet`, `duo_cafe_date`, `duo_chase_stay`, `duo_cinema`, `duo_comfort`, `duo_give_flower`, `duo_hug`, `duo_jealous`, `duo_make_up`, `duo_picnic`, `duo_quiet_bench`, `duo_share_scarf`, `duo_train_ride`. Sementara 5 *anchor* mendominasi (`drive_cruise` 92×, `sway_sing` 83×, `walk_normal` 72×, disusul `look_sky` 53×).

1. [ ] **Ganti *Argmax* ke *Weighted Random Roulette* (`src/sim/vclip/sceneSelector.ts`):** jangan selalu ambil skor #1; pilih secara acak berbobot deterministik berbasis `seed` dari kandidat skor tertinggi supaya ke-81 adegan tetap bisa muncul sesuai mood.
2. [ ] **Seimbangkan Dominasi 5 *Anchor* (`src/sim/vclip/sceneSelector.ts`):** turunkan bobot berlebih `anchor` (`0.40`) atau longgarkan penalti `sameRolePenalty` untuk `memory_solo`/`emotion_burst`, plus *soft cap* per lagu.
3. [ ] **Perkuat Variasi & *Anti-Repeat* Tanpa `maxPerSong` (`src/sim/vclip/sceneSelector.ts`):** beri *cooldown* / peluruhan pemakaian lebih tajam pada adegan non-`maxPerSong` (`look_sky`, `play_guitar_solo`, `stretch_sunrise`, dan 5 *anchor*).
4. [ ] **Audit Tag Emosi & Durasi 21 Adegan Terlewat (`src/vclip/actions/*/manifest.json`):** cek apakah tag emosi terlalu sempit dibanding `MOOD_EMOTIONS` lalu perhalus tanpa mengunci map/warna/karakter.
5. [ ] **Unit Test Distribusi 81/81 Adegan (`src/sim/vclip/sceneSelector.test.ts`):** uji simulasi 60 lagu (4 mood) agar **seluruh 81 adegan** muncul (`0` adegan mati), deterministik per `seed`, serta aturan `memory_duo` dan durasi `4/8/12/16/20/24` dtk tetap utuh.

---

## Fase 7 — Full Random (Alur, Gaya, Teks, Transisi, Memori, Kain, Sepatu, Baju, Mobil) & Perkayaan Aset
> **Audit Saat Ini:** *Gaya* (`6`), *Transisi* (`4`), *Teks* (`4`), *Kain* (`5`), *Memori* (`6` setpiece + `81` adegan), dan **Mobil bawaan** (`4`: `sedan`, `coupe`, `suv`, `van` + `10` warna `carColor` di `chaosDirector.ts`) **sudah** masuk random; **Alur (`storyArcId`)**, **Sepatu (`shoeId`)**, **Baju (`outfitId`)**, *topi*, dan *prop* **belum** masuk random. Mode non-chaos / *Batch* belum merandom `vehicleId` & `carColor`, dan `entityVehicleId` (`21` unit dunia nyata) sengaja dikosongkan di mode acak dinamis.

6. [ ] **Masukkan Alur (`storyArcId`), Baju (`outfitId`), & Sepatu (`shoeId`) ke Random (`director.ts`, `VClipStudioView.tsx`, `batchAdapter.ts`):** ikutkan *Alur*, *Baju*, *Sepatu*, *Topi*, dan *Prop* saat **Acak Unik** & *Batch*, sambil menjaga durasi `4/8/12/16/20/24` dtk.
7. [ ] **Opsi Kunci Pilihan Pengguna (*Lock*, Nol Hardcode):** sediakan saklar *lock* per kategori agar acak tidak menimpa item/warna favorit pengguna.
8. [ ] **Perkaya Aset Baju (`src/vclip/outfits/` · 4 → 10 model):** *sweater rajut*, *kemeja flannel*, *blazer santai*, *cardigan panjang*, *jaket varsity*, dan *trench coat*.
9. [ ] **Perkaya Aset Sepatu (`src/vclip/shoes/` · 4 → 8 model):** *pantofel kulit tinggi*, *sandal kasual/pantai*, *high-top kanvas*, dan *ankle boots*.
10. [ ] **Perkaya Aset Kain (`director.ts` · 5 → 10 pola):** *polkadot halus*, *floral sakura*, *tie-dye senja*, *batik geometris modern*, dan *herringbone wol*.
11. [ ] **Perkaya Aset Teks (`director.ts` · 4 → 8 gaya):** *subtitle film kuning*, *neon outline*, *typewriter mesin tik*, dan *karaoke minimalis*.
12. [ ] **Perkaya Aset Transisi (`director.ts`, `chaosDirector.ts` · 4 → 8 gaya):** *cross-dissolve lembut*, *zoom blur*, *film burn*, dan *glitch halus*.
13. [ ] **Perkaya Template Alur (`storyArc.ts` · 3 → 7 alur):** *reuni lama*, *patah hati ke bangkit*, *liburan musim panas*, dan *pengakuan senja*.
14. [ ] **Perkaya Setpiece Memori / Flashback (`worldCatalog.ts` · 6 → 10 setpiece):** *halte hujan*, *taman kota malam*, *dermaga senja*, dan *balkon apartemen*.
15. [ ] **Ikutkan `vehicleId` & `carColor` ke Random Lagu / Batch (`director.ts`, `batchAdapter.ts`):** agar mode non-chaos & *Batch* ikut merotasi mobil + warna (patuh *lock*).
16. [ ] **Perkaya Aset Mobil Bawaan (`src/vclip/vehicles/` · 4 → 10+ model):** *convertible / roadster atap terbuka*, *hatchback kompak*, *pickup retro*, *muscle car klasik*, *wagon / estate keluarga*, *campervan / minibus senja*, dan *city / kei car imut* (ikut `carColor`, kabin jernih).
17. [ ] **Opsi Toggle *Campur Kendaraan Dunia* (`entityVehicleId`, `worldCatalog.ts` · 21 unit):** opsional bila ingin kendaraan dari katalog utama ikut masuk rotasi acak (jaga test `vclip.test.ts`).
18. [ ] **Unit Test & Verifikasi Visual Fase 7:** seluruh kategori deterministik per `seed`, `npm run vclip:sync` hijau, lolos build & cek browser (`16:9` & `9:16`).

---

## Fase 8 — Uji Aksi Intro, Random Mood, & Perkayaan Peta / Set / Aksi / Cuaca / Warna / Kamera
> **Audit Saat Ini:** **Peta** (`25` `MAP_IDS` + `10` stage fallback), **Set** (`6`, `22%` non-mobil), **Aksi** (`81`, lihat Fase 6), **Cuaca** (`6`), **Warna** (`5` grading), dan **Kamera** (`10`) **sudah** random per slot di `chaosDirector.ts`. **Mood** (`galau_hujan`, `senja_nostalgia`, `night_drive_neon`, `ceria_musim_semi`) **belum** random; **Uji Aksi Intro** belum ada (slot `Intro` ditimpa mode acak, ekspresi intro terkunci `'sad'`).

19. [ ] **Panel *Uji Aksi Intro* (Preview Cepat 81+ Aksi):** kunci & putar 1 aksi pilihan (+ kamera & setpiece) di slot `Intro` tanpa terpotong *Acak Dinamis*, dengan filter `[SEKALI]` / `[LOOP]` / Solo / Duo.
20. [ ] **Perkaya Koreografi & Ekspresi `Intro` (`storyboard.ts`, `storyArc.ts`):** lepas kunci ekspresi `'sad'` pada `intro` — sesuaikan mood lagu; buka pool kamera intro (`wide_establishing`, `crane_reveal`, `dolly_push`, `over_shoulder`, `car_side_rig`).
21. [ ] **Masukkan 4 Mood ke Random Lagu / Batch (`director.ts`, `batchAdapter.ts`):** plus saklar *lock* & sinkronkan pool aksi `presets.ts` agar memakai seluruh 81+ aksi.
22. [ ] **Perkaya Preset Mood (`presets.ts` · 4 → 8 mood):** *Fajar Damai / Morning Acoustic*, *Midnight Ballad*, *Summer Roadtrip*, dan *City Pop 90an*.
23. [ ] **Perkaya Aset Peta (`MAP_IDS` · 25 → 30+ peta):** *perempatan Shibuya malam hujan*, *jembatan layang senja*, *stasiun pedesaan*, *gang lampion Chinatown*, *danau kabut pagi*, dan *tebing laut senja*.
24. [ ] **Perkaya Set / Setpiece (`worldCatalog.ts` · 6 → 12 setpiece):** *halte bus hujan*, *balkon malam*, *minimarket neon 24 jam*, *perpustakaan hangat*, *pantai api unggun senja*, dan *taman lampu string*.
25. [ ] **Perkaya Aksi Intro & Transisi (`src/vclip/actions/`):** *membuka pagar/gerbang*, *menyeka kaca berembun*, *berdiri di halte hujan*, *mengikat tali sepatu*, *menyalakan lampu meja*, *keluar terowongan ke cahaya*, *menurunkan kaca mobil*, dan *duo bersandar di pagar kota*.
26. [ ] **Perkaya Aset Cuaca (`src/vclip/weathers/` · 6 → 11 cuaca):** *hujan deras + kilat jauh*, *kabut pagi tipis*, *daun gugur oranye*, *kunang-kunang malam*, dan *sunshower* (patuh `allowOutdoorWeather`).
27. [ ] **Perkaya Color Grade (`presets.ts` · 5 → 10 grading):** *Teal & Orange Cinema*, *Golden Hour Honey*, *Pastel Mint Pagi*, *Emerald Forest Mist*, dan *Sepia Kenangan Hangat*.
28. [ ] **Perkaya Gaya Kamera (`presets.ts` · 10 → 16 gaya):** *dolly zoom (vertigo)*, *pedestal rise*, *silhouette back-track*, *rack focus close-up*, *top-down drone drift*, dan *chase cam rendah roda mobil*.
29. [ ] **Unit Test & Verifikasi Visual Fase 8:** *Uji Aksi Intro* terisolasi, random deterministik chaos & non-chaos/Batch, lolos build & cek browser (`16:9` & `9:16`).

---

## Fase 9 — Multi-Spot & Arah Hadap Dinamis per Map (1 Map = Puluhan–Ratusan Lokasi)
> **Temuan Audit:** `pickWorldLaneOrigin` cuma loncat di titik `lanes.json`, `mapVariantSeed` dibatasi `% 11`, `headingRotY` belum memutar terrain/latar di `realMapHost.ts`, `laneStrip` abu-abu selalu di tengah untuk semua adegan, dan patch cuma `40×40m` (radius `9–64m`, maks `22` prop).

30. [ ] **Generator *Spot Anchor* Multi-Zona (`src/sim/vclip/mapSpots.ts`):** pindai `terrain.size`, `waterLevel`, kemiringan, dan objek untuk puluhan–ratusan titik aman (*tengah, tepi utara/selatan/timur/barat, sudut, dekat air, dekat pohon/gedung, & jalur*).
31. [ ] **Arah Hadap Kamera & Latar Acak (`headingRotY` / 8 Kompas):** putar patch terrain & objek terhadap `yaw` teracak di `realMapHost.ts`.
32. [ ] **Pisahkan Tipe Spot & Pita Jalan Berdasarkan Adegan:** adegan **mobil** → spot jalur (+ pita jalan); adegan **alam/duduk/pantai/emosional** → spot lapang/tepi air/sudut (**tanpa** pita jalan abu-abu).
33. [ ] **Random `(mapId, spotId, yawIndex, localOffset)` Anti-Ulang:** ganti `% 11` dengan `hash(seed, slotIndex, mapId)` + `pickShuffleBag`.
34. [ ] **Perluas Kedalaman Latar (`9–120m`):** pisahkan *midground* & *distant silhouette* agar pindah sisi map benar-benar mengganti latar jauh.
35. [ ] **Opsi Pilih/Kunci *Spot* Manual di Storyboard:** *Auto Acak*, *Tepi Air*, *Tengah*, *Sudut*, *Acak Spot Berikutnya*.
36. [ ] **Unit Test & Verifikasi Visual Fase 9:** puluhan kombinasi `(spot, arah)` aman per map, deterministik, lolos cek browser (`16:9` & `9:16`).

---

## Fase 10 — Custom Wallpaper Langit / Panorama 360° Seamless
37. [ ] **Plugin *Sky Wallpaper* (`src/vclip/skies/` + `npm run vclip:sync`):** bawaan (*Pegunungan Salju*, *Lembah Senja*, *Cityline Malam*, *Aurora Utara*, *Awan Pastel*, *Milky Way*, *Kabut Hutan*, *Pantai Tropis*) + mode *Gradasi Klasik*.
38. [ ] **Auto-Seamless Wrap (360° Equirectangular & Foto 16:9):** rasio ~`2:1` → `SphereGeometry`; foto biasa → silinder *mirror-tiled* (`[gambar | flip-horizontal]`) + *feather seam blend* agar nol patahan saat pan kiri–kanan.
39. [ ] ***Horizon Fog Skirt* (Lumer Tanah ↔ Wallpaper):** gradasi `fogHex` di pita bawah cakrawala agar terrain menyatu natural.
40. [ ] ***Auto-Tint* Cahaya + Paralaks Lembut:** sampel warna langit/cakrawala gambar ke `hemiLight`/`fog` (tetap menghormati `colorGrade`), sky dome ikut kamera.
41. [ ] **Upload Custom Wallpaper & *Lock*:** upload PNG/JPG/WebP + slider *offset rotasi*, *elevasi cakrawala*, dan *blend kabut*.
42. [ ] **Random Deterministik *Sky Wallpaper* (`chaosDirector.ts`, `director.ts`):** `pickShuffleBag` serasi gelap/terang dengan `colorGrade`.
43. [ ] **Unit Test & Verifikasi Visual Fase 10:** uji seam wrap `360°` & cek browser (`16:9` & `9:16`).

---

## Fase 11 — Ekspansi 18 Emosi Wajah Tersisa (`src/sim/vclip/expressions.ts` · 12 → 30 Ekspresi)
> *12 ekspresi yang sudah `[x]` selesai ada di `doc/filtur.md` (`neutral`, `happy`, `sad`, `singing`, `angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, `relieved`). Di bawah ini seluruh emosi yang BELUM ada:*

### Emosi Dasar (Inti) — Sisa 1
44. [ ] **Jijik / Tidak Suka (`disgust`)** — kerut alis dalam, mata menyipit asimetris, mulut miring turun.

### Emosi Romantis & Hangat — Sisa 6
45. [ ] **Cinta (`love`)** — senyum lembut, alis santai, tatapan hangat.
46. [ ] **Kagum / Takjub (`awe`)** — mata melebar berbinar, alis terangkat tinggi, mulut sedikit terbuka.
47. [ ] **Penuh Harap (`hopeful`)** — alis terangkat lembut, senyum tipis optimis, mata fokus ke atas/depan.
48. [ ] **Bangga (`proud`)** — dagu terangkat ringan, alis mantap, senyum miring yakin.
49. [ ] **Syukur (`grateful`)** — mata hampir terpejam lembut, senyum teduh.
50. [ ] **Semangat / Euforia (`excited`)** — mata besar cerah, senyum lebar terbuka.

### Emosi Melankolis & Galau — Sisa 6
51. [ ] **Patah Hati (`heartbroken`)** — alis dalam naik tajam, mata sayu turun, bibir bergetar terbuka tipis.
52. [ ] **Kecewa (`disappointed`)** — kelopak mata berat setengah tertutup, mulut datar turun.
53. [ ] **Kesepian (`lonely`)** — tatapan kosong jauh, alis miring lembut sedih.
54. [ ] **Menyesal (`regretful`)** — alis melengkung cemas ke dalam, pandangan merunduk.
55. [ ] **Hampa / Lelah Batin (`empty`)** — mata datar redup, tanpa senyum, kedip lambat.
56. [ ] **Melamun / Nostalgia (`nostalgic`)** — senyum tipis sendu, pandangan melayang.

### Emosi Konflik & Tegang — Sisa 6
57. [ ] **Cemas / *Overthinking* (`anxious`)** — alis tegang rapat naik di tengah, mulut rapat tegang, kedip cepat.
58. [ ] **Cemburu (`jealous`)** — alis menyipit miring tajam, mulut menipis ke samping.
59. [ ] **Curiga (`suspicious`)** — satu alis turun lebih dalam, mata menyipit fokus menyamping.
60. [ ] **Bingung (`confused`)** — alis asimetris (satu naik satu datar), mulut sedikit miring.
61. [ ] **Frustrasi (`frustrated`)** — alis turun rapat, mata tegang terpejam sebagian, mulut terbuka menahan emosi.
62. [ ] **Tertekan (`overwhelmed`)** — alis tinggi rapat, mata melebar lelah, napas berat.

63. [ ] **Sambungkan 18 Ekspresi Baru ke `storyArc.ts` & `sceneSelector.ts` + Unit Test:** petakan tiap adegan ke ekspresi paling akurat (dan hapus override `intro` selalu `'sad'`), lalu verifikasi visual close-up wajah.

---

## Fase 12 — Ekspansi Besar Katalog Adegan Baru (Semua Kategori)
> **Seluruh adegan di bawah ini belum dibuat.** Setiap adegan WAJIB memenuhi aturan `[PAKET: ...]` (ikut `propColor`/`carColor`, sembunyikan prop duplikat) dan mematuhi **`[SEKALI]` (DILARANG LOOPING)** vs **`[LOOP]`**.

### A. Memori (2 Orang) — Wahana & Aktivitas Seru Baru
1. [ ] **Naik kincir angin / bianglala raksasa bareng (`duo_ferris_ride`)** — `[PAKET: kabin gondola kaca + rangka bianglala berputar + lampu warna]` · **`[LOOP]`** *(duduk di dalam gondola naik-turun melihat pemandangan, beda dari `duo_amusement_park` yang berdiri di bawah; rangka ikut `propColor`)*
2. [ ] **Naik *roller coaster* bareng (`duo_roller_coaster`)** — `[PAKET: rel lengkung naik-turun + gerbong kursi berdua + palang pengaman + ekspresi excited/fear]` · **`[LOOP]`** *(gerbong meluncur di jalur berliku dengan kemiringan & tangan terangkat; bodi ikut `carColor`)*
3. [ ] **Naik komidi putar / *carousel* bareng (`duo_carousel`)** — `[PAKET: atap kanopi lampu + tiang emas + 2 kuda/kursi naik-turun berputar]` · **`[LOOP]`** *(kanopi ikut `propColor`)*
4. [ ] **Naik balon udara bareng (`duo_hot_air_balloon`)** — `[PAKET: keranjang anyam + 4 tali + balon besar + burner api lembut]` · **`[LOOP]`** *(kain balon ikut `propColor`)*
5. [ ] **Naik sepeda tandem bareng (`duo_tandem_bike`)** — `[PAKET: sepeda 2 sadel + roda berputar + keranjang depan]` · **`[LOOP]`** *(rangka ikut `propColor`)*
6. [ ] **Naik kapal feri / *cruise* di dek luar (`duo_ferry_deck`)** — `[PAKET: pagar dek besi + haluan kapal + angin/buih air]` · **`[LOOP]`** *(dua karakter bersandar menatap laut)*
7. [ ] **Main layang-layang bareng (`duo_fly_kite`)** — `[PAKET: layang-layang di udara + gulungan benang + tali terhubung]` · **`[LOOP]`** *(layang-layang ikut `propColor`)*
8. [ ] **Main salju / seluncur es / lempar bola salju (`duo_snow_play`)** — `[PAKET: gundukan salju + manusia salju kecil]` · **`[LOOP]`** *(dua karakter tertawa saling melempar salju lembut)*
9. [ ] **BBQ / masak mie malam bareng (`duo_night_bbq`)** — `[PAKET: panggangan portabel + bara api + asap + 2 kursi lipat]` · **`[LOOP]`**
10. [ ] **Main *arcade* / mesin capit boneka (`duo_claw_machine`)** — `[PAKET: kabinet mesin capit bercahaya + joystick + cakar bergerak]` · **`[SEKALI]` — DILARANG LOOPING** *(tarik tuas sekali → boneka terangkat & sorak)*
11. [ ] **Belanja / jalan di pasar malam lampion (`duo_night_market`)** — `[PAKET: gerobak/tenda kain + untaian lampu + 2 kantong belanja]` · **`[LOOP]`**
12. [ ] **Karaoke bareng di panggung kecil (`duo_karaoke`)** — `[PAKET: 2 mikrofon + layar lirik kecil + lampu sorot]` · **`[LOOP]`**
13. [ ] **Naik skuter listrik / *skateboard* berdua (`duo_skating_pair`)** — `[PAKET: 2 skateboard/skuter + roda berputar]` · **`[LOOP]`**

### B. Memori (2 Orang) — Romantis & Manis Baru
14. [ ] **Saling tukar satu sisi *earphone* (`duo_share_earphone`)** — `[PAKET: kabel + 2 earphone + sembunyikan headphone pribadi]` · **`[SEKALI]` — DILARANG LOOPING** *(dipasang sekali → mendengarkan musik berdampingan)*
15. [ ] **Menulis / menggantung gembok cinta di pagar (`duo_love_lock`)** — `[PAKET: pagar besi + gembok emas]` · **`[SEKALI]` — DILARANG LOOPING** *(kunci dikaitkan sekali lalu tersenyum)*
16. [ ] **Mengikat pita harapan di pohon (`duo_wish_ribbon`)** — `[PAKET: cabang pohon + 2 pita warna propColor]` · **`[SEKALI]` — DILARANG LOOPING**
17. [ ] **Berdansa di bawah untaian lampu *string* (`duo_string_dance`)** — `[PAKET: 2 tiang kayu + lengkung lampu string hangat]` · **`[LOOP]`**
18. [ ] **Menonton hujan meteor / bintang jatuh (`duo_meteor_shower`)** — `[PAKET: selimut tikar + garis meteor melintas langit]` · **`[LOOP]`**
19. [ ] **Menyeka rintik hujan / rambut pasangan (`duo_wipe_rain`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(sentuh lembut sekali lalu tersenyum malu)*
20. [ ] **Berbagi jaket saat kedinginan (`duo_share_jacket`)** — `[PAKET: jaket luar ikut accentColor]` · **`[SEKALI]` — DILARANG LOOPING** *(disampirkan sekali ke bahu pasangan)*
21. [ ] **Menulis nama di pasir pantai bareng (`duo_draw_sand`)** — `[PAKET: bidang pasir + ranting kayu + simbol hati]` · **`[SEKALI]` — DILARANG LOOPING**
22. [ ] **Melepas lampion berdua (`duo_release_lantern`)** — `[PAKET: 1 lampion besar hangat dipegang berdua → melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**

### C. Memori (2 Orang) — Konflik & Drama Baru
23. [ ] **Menahan tangan sebelum salah satu pergi (`duo_grab_hand`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(satu melangkah → tangan tertahan → berhenti saling menatap)*
24. [ ] **Melempar cincin / gelang kenangan ke meja (`duo_throw_ring`)** — `[PAKET: meja kayu + cincin emas memantul tipis]` · **`[SEKALI]` — DILARANG LOOPING** *(dilempar sekali lalu berbalik)*
25. [ ] **Menutup pintu memisahkan dua sisi (`duo_door_apart`)** — `[PAKET: kusen pintu + daun pintu menutup pelan ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING**
26. [ ] **Berpapasan & bahu bersenggolan lalu terdiam (`duo_brush_past`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(lewat sekali → berhenti → menoleh samar)*
27. [ ] **Bertengkar di bawah hujan lalu membisu (`duo_rain_argue`)** — `[PAKET: payung jatuh miring di tengah hujan ikut propColor]` · **`[LOOP]`**
28. [ ] **Mematikan lampu ruangan lalu pergi (`duo_turn_off_light`)** — `[PAKET: lampu lantai + saklar]` · **`[SEKALI]` — DILARANG LOOPING** *(cahaya redup sekali → karakter keluar frame)*

### D. Memori (2 Orang) — Dukungan & Perpisahan Baru
29. [ ] **Janji kelingking (*pinky promise*) (`duo_pinky_promise`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(kait tangan sekali lalu tersenyum mantap)*
30. [ ] **Menarik pasangan ke dalam kereta sebelum pintu tutup (`duo_pull_train`)** — `[PAKET: pintu gerbong kereta geser]` · **`[SEKALI]` — DILARANG LOOPING**
31. [ ] **Mengantar sampai pagar rumah (`duo_walk_gate`)** — `[PAKET: pagar/gerbang rumah ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang → lambaian tenang)*
32. [ ] **Duduk di tangga darurat saat lelah (`duo_stairs_rest`)** — `[PAKET: 3 anak tangga beton + lampu temaram]` · **`[LOOP]`**
33. [ ] **Melepas balon / surat bersama (`duo_release_balloon`)** — `[PAKET: 2 balon warna propColor melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**
34. [ ] **Tos / bersandar punggung kompak (`duo_back_lean`)** — `[POSE]` · **`[LOOP]`**

### E. Memori (1 Orang) — Melankolis, Rindu & Merenung Baru
35. [ ] **Duduk di halte hujan melihat bus lewat (`wait_bus_rain`)** — `[PAKET: bangku halte + atap halte + siluet bus melintas]` · **`[LOOP]`**
36. [ ] **Menulis nama di kaca jendela berembun (`foggy_window_write`)** — `[PAKET: jendela kaca buram + goresan jari]` · **`[SEKALI]` — DILARANG LOOPING**
37. [ ] **Menatap laut dari ujung tebing berangin (`cliff_watch`)** — `[PAKET: batu tebing + pagar kayu tipis + ombak jauh]` · **`[LOOP]`**
38. [ ] **Menunggu panggilan ponsel di sofa (`wait_phone_call`)** — `[PAKET: sofa + ponsel menyala di tangan]` · **`[LOOP]`**
39. [ ] **Memegang gelas dingin di meja kosong (`cold_glass_bar`)** — `[PAKET: meja bar/kayu + gelas kaca berisi es]` · **`[LOOP]`**
40. [ ] **Melihat kalender dengan tanggal dilingkari (`look_calendar`)** — `[PAKET: papan kalender meja + lingkaran merah]` · **`[SEKALI]` — DILARANG LOOPING**
41. [ ] **Berdiri di tengah jembatan malam berembun (`bridge_night_stand`)** — `[PAKET: pagar jembatan besi + 2 lampu jalan]` · **`[LOOP]`**

### F. Memori (1 Orang) — Emosi Meledak & Konflik Batin Baru
42. [ ] **Melempar ponsel ke kasur / sofa (`toss_phone_bed`)** — `[PAKET: kasur/sofa + ponsel terlempar & diam]` · **`[SEKALI]` — DILARANG LOOPING**
43. [ ] **Mendorong kursi sampai jatuh (`push_chair`)** — `[PAKET: kursi kayu yang terguling sekali lalu diam]` · **`[SEKALI]` — DILARANG LOOPING**
44. [ ] **Meremas kertas lirik lalu membuangnya (`crumple_paper`)** — `[PAKET: lembar kertas → bola kertas jatuh ke lantai]` · **`[SEKALI]` — DILARANG LOOPING**
45. [ ] **Menjatuhkan bingkai foto ke lantai (`drop_photo_frame`)** — `[PAKET: bingkai foto jatuh miring + 4 serpihan kaca tipis]` · **`[SEKALI]` — DILARANG LOOPING**
46. [ ] **Berlutut kehabisan tenaga di hujan (`kneel_exhausted`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(turun berlutut sekali → menunduk bernapas berat)*
47. [ ] **Menggenggam erat pagar besi di angin kencang (`grip_fence_rain`)** — `[PAKET: pagar kawat/besi]` · **`[LOOP]`**

### G. Memori (1 Orang) — Tenang, Lembut & Nostalgia Baru
48. [ ] **Memutar piringan hitam / *vinyl* (`play_vinyl`)** — `[PAKET: meja + turntable vinyl berputar + lengan jarum]` · **`[SEKALI]` — DILARANG LOOPING** *(turunkan jarum sekali → nikmati musik)*
49. [ ] **Menyeduh kopi *pour-over* (`brew_pourover`)** — `[PAKET: meja + dripper + teko leher angsa + uap]` · **`[LOOP]`**
50. [ ] **Menyalakan lilin aromaterapi (`light_candle`)** — `[PAKET: meja + lilin kaca + korek + nyala hangat]` · **`[SEKALI]` — DILARANG LOOPING**
51. [ ] **Membaca buku di *hammock* / ayunan gantung (`read_hammock`)** — `[PAKET: 2 tiang + kain hammock ayun + buku terbuka]` · **`[LOOP]`**
52. [ ] **Menerbangkan layang-layang sendirian (`fly_kite_solo`)** — `[PAKET: layang-layang ikut propColor + benang]` · **`[LOOP]`**
53. [ ] **Memberi makan kucing / burung di taman (`feed_stray_cat`)** — `[PAKET: mangkuk makan + hewan cameo duduk makan]` · **`[SEKALI]` — DILARANG LOOPING**
54. [ ] **Mencelupkan kaki di tepi sungai / pantai (`dip_feet_water`)** — `[PAKET: tepi batu/dermaga rendah + riak air meluas]` · **`[LOOP]`**

### H. Memori (1 Orang) — Bangkit, Harapan & Perjalanan Baru
55. [ ] **Membuka pagar / gerbang keluar rumah (`open_gate_out`)** — `[PAKET: pagar + gerbang berengsel ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang sekali → melangkah keluar)*
56. [ ] **Mengikat tali sepatu siap berlari (`tie_shoelaces`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(jongkok ikat sekali → berdiri tegap)*
57. [ ] **Naik tangga menuju cahaya atap (`climb_rooftop_stairs`)** — `[PAKET: tangga beton 5 trap + pintu cahaya atas]` · **`[SEKALI]` — DILARANG LOOPING**
58. [ ] **Menempel stiker tiket baru di koper (`tag_suitcase`)** — `[PAKET: koper ikut propColor + tag warna]` · **`[SEKALI]` — DILARANG LOOPING**
59. [ ] **Berdiri di haluan kapal menghadap horizon (`stand_boat_bow`)** — `[PAKET: haluan kapal + pagar + buih ombak]` · **`[LOOP]`**
60. [ ] **Menurunkan kaca mobil menghirup angin (`roll_car_window`)** — `[PAKET: pintu/kaca mobil ikut carColor]` · **`[SEKALI]` — DILARANG LOOPING** *(kaca turun sekali → wajah tersenyum kena angin)*
61. [ ] **Menyalakan lampu meja kerja baru (`turn_on_lamp`)** — `[PAKET: meja + lampu belajar + cahaya hangat menyala]` · **`[SEKALI]` — DILARANG LOOPING**
62. [ ] **Keluar dari terowongan menuju cahaya pagi (`exit_tunnel_light`)** — `[PAKET: lengkung terowongan gelap + cahaya terang depan]` · **`[SEKALI]` — DILARANG LOOPING**

---

## Fase 13 — Adegan Reaktif Musik: Panggung, Club, Konser & *Audio Spectrum / EQ* 3D
> **Catatan Teknis:** mesin sudah punya `audioBands` (`bass`, `mid`, `treble`) & `beatPulse01` di `src/sim/vclip/audioBands.ts` (deterministik *scrub* === *MP4*). Nama "indikator musik" yang dimaksud adalah **Audio Spectrum / Graphic Equalizer (EQ) / VU Meter** — seluruh tiang lampu, speaker, *subwoofer*, laser, lantai dansa, & kerumunan bergerak fisik mengikuti dentuman musik asli.
>
> **Upgrade Inti (Opsional):** perluas `audioBands.ts` dari 3 pita (`4 Hz`) ke **8–16 bar spektrum FFT / *filterbank* deterministik** agar gerakan tiang *EQ tower* 3D naik-turun tajam dan realistis per frekuensi.

### A. Fondasi & Setpiece Reaktif Musik
1. [ ] **Ekspansi Spektrum Multi-Bar Deterministik (`src/sim/vclip/audioBands.ts`):** tambah kurva `spectrum8` / `spectrum16` (pure PCM, nol DOM) agar semua adegan panggung/club/EQ bisa membaca tinggi bar per frekuensi secara identik saat *preview* & *export MP4*.
2. [ ] **Hook `audioBands` + `beatPulse01` ke Paket Properti Aksi (`actionPropsHost.ts`, `duoPropsHost.ts`):** oper pita frekuensi ke seluruh plugin adegan musik sehingga bukan cuma kamera/cahaya global yang berdenyut, tetapi *mesh* 3D ikut memompa.

### B. Adegan Club, DJ & Lantai Dansa (6 Plugin)
3. [ ] **Di Dalam Club / Lantai Dansa LED (`club_dance_floor`)** — `[PAKET: grid lantai LED warna-warni + pilar EQ neon + bola disko berputar]` · **`[LOOP]`** · *Trigger: `bass` memompa ubin lantai & pilar bawah; `treble` memicu kilau bola disko; `beatPulse` memicu sapuan lampu.*
4. [ ] **DJ Booth & *Turntable* Club (`dj_booth_drop`)** — `[PAKET: meja DJ + 2 deck piringan + mixer VU meter LED + backdrop speaker]` · **`[LOOP]`** · *Trigger: `bass` menggetarkan cone speaker; `mid` menggerakkan jarum/bar VU meter; tangan mengayun sesuai BPM; trim ikut `propColor`.*
5. [ ] **Duo Joget di Tengah Club (`duo_club_dance`)** — `[PAKET: lantai dansa neon + 2 sorot lampu bergerak + partikel bokeh]` · **`[LOOP]`** · *Trigger: gerak bahu/kepala sinkron `beatPulse`; warna sorot ikut `propColor`.*
6. [ ] **Menatap Dinding *Equalizer* 3D Raksasa (`eq_wall_stage`)** — `[PAKET: dinding 16 tiang Audio Spectrum 3D melengkung + refleksi lantai]` · **`[LOOP]`** · *Trigger: tiap tiang mengikuti tinggi `spectrum16` (bass kiri, mid tengah, treble kanan).*
7. [ ] **Lorong Neon Berdenyut (`neon_eq_tunnel`)** — `[PAKET: 10 cincin gerbang neon berjajar ke dalam]` · **`[LOOP]`** · *Trigger: `bass` memperbesar radius cincin bergelombang dari belakang ke depan; karakter berjalan mengikuti tempo.*
8. [ ] **Bagasi Mobil Audio *Subwoofer* (`car_bass_trunk`)** — `[PAKET: mobil ikut `carColor` + 2 speaker subwoofer raksasa bergetar + bar LED EQ]` · **`[LOOP]`** · *Trigger: `bass` memompa membran subwoofer & gelombang cincin udara tipis; lampu neon ikut irama.*

### C. Adegan Panggung & Konser Live (7 Plugin)
9. [ ] **Bernyanyi di Atas Panggung Besar (`stage_lead_vocal`)** — `[PAKET: stand mikrofon + layar EQ panggung + 4 lampu sorot + monitor lantai]` · **`[LOOP]`** · *Trigger: `mid` menggerakkan *lip-sync*/gestur & grafik vokal; `bass` memicu strobo tipis; `beatPulse` menaikkan flare sorot.*
10. [ ] **Nonton Konser dari Barisan Penonton (`concert_crowd_solo`)** — `[PAKET: barisan siluet penonton + panggung jauh bercahaya + puluhan *lightstick*]` · **`[LOOP]`** · *Trigger: seluruh penonton & *lightstick* melompat/melambai sinkron `beatPulse`; layar panggung menampilkan EQ.*
11. [ ] **Nonton Konser Bareng di Festival (`duo_concert_crowd`)** — `[PAKET: pagar barikade + panggung festival + *lightstick* + konfeti]` · **`[LOOP]`** · *Trigger: kedua karakter mengangkat tangan ikut `beatPulse`; `treble` menyalakan kilau kembang api panggung.*
12. [ ] **Duo Duet di Panggung Sorot Akustik/Rock (`duo_stage_spotlight`)** — `[PAKET: panggung kayu + 2 lampu sorot silang + mic + speaker amp + backdrop EQ]` · **`[LOOP]`** · *Trigger: `mid` mengatur intensitas sorot ke penyanyi; `bass` menggetarkan amp.*
13. [ ] **Drop Klimaks *Confetti & Pyrotechnic* (`stage_drop_burst`)** — `[PAKET: panggung + 4 semburan percik emas/api tepi + hujan konfeti]` · **`[SEKALI]` — DILARANG LOOPING** · *Trigger: meledak sekali di puncak awal slot (`localSec`) saat energi tinggi lalu karakter merentangkan tangan.*
14. [ ] **Ruang *Backstage* Sebelum Naik Panggung (`backstage_ready`)** — `[PAKET: tirai panggung tebal + cahaya sorot bocor dari celah + mic di tangan]` · **`[SEKALI]` — DILARANG LOOPING** · *Trigger: melangkah keluar dari balik tirai sekali menuju sorot cahaya.*
15. [ ] **Panggung Atap *Rooftop* DJ Malam (`rooftop_dj_session`)** — `[PAKET: meja DJ + 2 speaker + untaian lampu + EQ ring di belakang]` · **`[LOOP]`** · *Trigger: `bass` membesarkan *EQ ring* dan menggetarkan lampu string.*

### D. Adegan Instrumen Band & Visualizer Artistik (7 Plugin)
16. [ ] **Main Gitar Listrik + *Amp* Bergetar (`play_electric_guitar`)** — `[PAKET: gitar listrik ikut `propColor` + sembunyikan gitar pribadi + *amplifier* & VU meter]` · **`[LOOP]`** · *Trigger: `mid`/`treble` menggerakkan senar/led *amp* & ayunan strumming cepat; `bass` memompa speaker.*
17. [ ] **Main Drum Set Reaktif (`play_drum_set`)** — `[PAKET: kick drum + snare + 2 tom + 2 cymbal + stik di tangan]` · **`[LOOP]`** · *Trigger: `bass` memompa *kick drum*; `mid` memicu pukul *snare*; `treble` menggetarkan *cymbal*.*
18. [ ] **Main Keyboard / Synth LED (`play_synth_keys`)** — `[PAKET: stand keyboard + tuts menyala LED + panel VU bar di belakang]` · **`[LOOP]`** · *Trigger: tuts menyala acak deterministik mengikuti `mid`/`treble`.*
19. [ ] **Duet Gitaris & Drummer / Band Mini (`duo_band_jam`)** — `[PAKET: amp + gitar listrik + drum mini + lampu panggung]` · **`[LOOP]`** · *Trigger: bass/snare/cymbal selaras `audioBands`, gerak tubuh sinkron BPM.*
20. [ ] **Berdiri di Tengah *Circular Audio Spectrum* (`circular_eq_ring`)** — `[PAKET: 24 batang EQ melingkar 360° mengelilingi karakter + lantai refleksi]` · **`[LOOP]`** · *Trigger: setiap batang naik-turun mengikuti `spectrum16` (bagus banget buat shot `9:16` Shorts & `16:9` MV!).*
21. [ ] **Melayang / Berdiri di Depan *Waveform* 3D (`waveform_horizon`)** — `[PAKET: pita gelombang suara 3D raksasa membentang di cakrawala]` · **`[LOOP]`** · *Trigger: bentuk gelombang melengkung real-time mengikuti `mid`/`bass`/`treble`.*
22. [ ] **Studio Rekaman & *VU Meter* Analog (`studio_mic_booth`)** — `[PAKET: mic kondensor + *pop filter* + kaca ruang kontrol + panel 2 *VU meter* jarum]` · **`[LOOP]`** · *Trigger: jarum *VU meter* melompat akurat mengikuti `mid` vokal saat karakter bernyanyi.*

---

# Rumus Director Adegan (Everything is Plugin)

## Prinsip yang Tidak Diubah
- Rumus durasi acak kelipatan 4 detik (`4 / 8 / 12 / 16 / 20 / 24` detik) di `resolveChaosCutWindow` tetap utuh.
- Koleksi 25+ peta/stage & setpiece tetap utuh.
- Prinsip **Everything is Plugin**: setiap adegan adalah plugin mandiri dengan `manifest.json` (`<= 150` baris soft cap / `<= 250` baris hard cap, pure sim terpisah dari 3D & UI).
- Aturan selingan wajib **`memory_duo`** (1–2× per lagu, tidak pernah berurutan, *flashback veil* saat solo) tetap utuh.

## Rumus Pemilihan Adegan per Slot
```text
skor(adegan) = kecocokan_emosi × kecocokan_energi × kecocokan_durasi_slot × penalti_anti_ulang
```
- **Anchor / Netral:** ~30–35%
- **Memori 1 Orang:** ~30–35%
- **Memori 2 Orang — Selingan Wajib:** ~15–20%
- **Ledakan Emosi / Panggung Reaktif Musik:** ~12–18% (melonjak saat *Chorus* / energi tinggi)
- **Pemilihan Kandidat:** *weighted random roulette* deterministik per `seed` (bukan *argmax* skor #1) sehingga seluruh adegan (kini 81, target **160+**) tampil adil.
