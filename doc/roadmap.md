# Roadmap Eksekusi VClip Studio (Khusus Item Belum Selesai)

> **Catatan:** Seluruh item yang sudah `[x]` selesai (Fase 1–5: `127` plugin / `81` aksi, `12` ekspresi wajah, `39/39` Memori 1 Orang, `34/34` Memori 2 Orang, dan `50` paket properti 3D) telah dipindahkan ke **`doc/filtur.md` Bagian 13**.
> Dokumen ini **hanya menyimpan item yang BELUM dieksekusi (`[ ]`)**.
>
> **Aturan Baku Setiap Adegan:**
> - **Nol Hardcode:** semua adegan wajib bebas ganti map, warna baju, aksen, topi, sepatu, rambut, serta warna properti/kendaraan (`propColor`/`carColor`) pilihan pengguna.
> - **Satu Paket (`[PAKET: ...]`):** adegan yang membutuhkan properti atau wahana/kendaraan **wajib membawa paket 3D lengkap** di dalam adegan tersebut dan menyembunyikan properti pribadi yang duplikat (mis. gitar/payung di badan/tangan).
> - **Mode Animasi (`[SEKALI]` vs `[LOOP]`):** adegan aksi dramatis atau perubahan keadaan **wajib `[SEKALI]` (DILARANG LOOPING)** memakai waktu lokal segmen (`localSec`), lalu berhenti rapi di pose tenang/akhir — tidak boleh mengulang-ulang dalam 1 slot.

---

## Fase 6 — Pemerataan Acak Direktur (Target 81/81 Adegan Aktif) — **SELESAI**
> **Hasil Terverifikasi (60 lagu / 960 slot / 4 mood):** **81/81 adegan aktif (`0` mati)**, `anchor: 32.0%`, `memory_solo: 35.3%`, `memory_duo: 18.6%`, `emotion_burst: 14.1%`, `sceneSelector.ts` `229` baris, `27/27` unit test lulus, `VCLIP_TSC_OK`.

1. [x] **Ganti *Argmax* ke *Weighted Random Roulette* (`src/sim/vclip/sceneSelector.ts`):** memakai *2-stage hierarchical weighted roulette* deterministik berbasis `seed` (tahap 1 pilih `role`, tahap 2 pilih adegan di dalam `role`) sehingga proporsi peran tetap stabil meski jumlah plugin tiap kategori berbeda.
2. [x] **Seimbangkan Dominasi 5 *Anchor* (`src/sim/vclip/sceneSelector.ts`):** bobot `anchor: 0.36`, `memory_solo: 0.33`, `memory_duo: 0.19`, `emotion_burst: 0.12` (chorus boost `1.6×` burst / `0.8×` anchor), nol dominasi (>10%).
3. [x] **Perkuat Variasi & *Anti-Repeat* Tanpa `maxPerSong` (`src/sim/vclip/sceneSelector.ts`):** `USAGE_DECAY_PER_PICK = 1.65`, `SAME_ROLE_PENALTY = 0.28`, dan `ROULETTE_SHARPNESS = 1.0`.
4. [x] **Audit Tag Emosi & Durasi 21 Adegan Terlewat (`src/vclip/actions/*/manifest.json`):** seluruh manifest ternyata sudah memiliki tag emosi yang sehat — akar masalah murni *strict argmax* + dominasi jumlah pool.
5. [x] **Unit Test Distribusi 81/81 Adegan (`src/sim/vclip/sceneSelector.test.ts`):** test simulasi 60 lagu lintas 4 mood lulus (`27/27`), `0` adegan mati, deterministik per `seed`, aturan `memory_duo` & durasi `4/8/12/16/20/24` dtk utuh.

---

## Fase 7 — Full Random (Alur, Gaya, Teks, Transisi, Memori, Kain, Sepatu, Baju, Mobil) & Perkayaan Aset — **SELESAI**
> **Hasil Terverifikasi:** `npm run vclip:sync` → **`144` plugin** (+6 baju, +4 sepatu, +7 mobil), **`10` setpiece**, **`10` kain**, **`8` tipografi**, **`8` transisi**, **`7` alur cerita**, **`28/28` unit test lulus**, `VCLIP_TSC_OK`, `compile_applet` sukses, seluruh file `<= 250` baris.

6. [x] **Masukkan Alur (`storyArcId`), Baju (`outfitId`), & Sepatu (`shoeId`) ke Random (`randomRoll.ts`, `VClipStudioView.tsx`, `batchAdapter.ts`):** ikutkan *Alur*, *Baju*, *Sepatu*, *Topi*, dan *Prop* saat **Acak Unik** & *Batch*, sambil menjaga durasi `4/8/12/16/20/24` dtk.
7. [x] **Opsi Kunci Pilihan Pengguna (*Lock*, Nol Hardcode):** saklar *lock* per kategori (`Alur`, `Baju`, `Sepatu`, `Topi`, `Prop`, `Mobil`) di `VClipDirectorTab.tsx` agar acak tidak menimpa item/warna favorit pengguna.
8. [x] **Perkaya Aset Baju (`src/vclip/outfits/` · 4 → 10 model):** `sweater`, `flannel`, `blazer`, `cardigan`, `varsity`, dan `trench`.
9. [x] **Perkaya Aset Sepatu (`src/vclip/shoes/` · 4 → 8 model):** `oxford_high`, `sandals`, `hightop`, dan `ankle_boots`.
10. [x] **Perkaya Aset Kain (`wardrobePatternsExtra.ts`, `directorOptions.ts` · 5 → 10 pola):** `polkadot`, `sakura_floral`, `tiedye_sunset`, `batik_geo`, dan `herringbone`.
11. [x] **Perkaya Aset Teks (`typographyExtra.ts`, `directorOptions.ts` · 4 → 8 gaya):** `film_yellow`, `neon_outline`, `typewriter`, dan `karaoke_minimal`.
12. [x] **Perkaya Aset Transisi (`transitions.ts`, `directorOptions.ts`, `chaosDirector.ts` · 4 → 8 gaya):** `cross_dissolve`, `zoom_blur`, `film_burn`, dan `glitch_soft`.
13. [x] **Perkaya Template Alur (`storyArcTemplates.ts` · 3 → 7 alur):** `old_reunion`, `heartbreak_rise`, `summer_holiday`, dan `sunset_confession`.
14. [x] **Perkaya Setpiece Memori / Flashback (`setpieceCatalog.ts`, `src/vclip/setpieces/` · 6 → 10 setpiece):** `bus_stop_rain`, `night_park`, `sunset_pier`, dan `apartment_balcony`.
15. [x] **Ikutkan `vehicleId` & `carColor` ke Random Lagu / Batch (`randomRoll.ts`, `batchAdapter.ts`):** mode non-chaos & *Batch* ikut merotasi mobil + warna (patuh *lock*).
16. [x] **Perkaya Aset Mobil Bawaan (`src/vclip/vehicles/` · 4 → 11 model):** `convertible` (atap terbuka `openTop`), `hatchback`, `pickup_retro`, `muscle_classic`, `wagon`, `campervan`, dan `kei_car`.
17. [x] **Opsi Toggle *Campur Kendaraan Dunia* (`entityVehicleId`, `chaosDirector.ts`, `VClipDirectorTab.tsx` · 21 unit):** default *off* (menjaga test `vclip.test.ts` tetap hijau), saat *on* ikut mencampur 21 kendaraan dunia nyata.
18. [x] **Verifikasi Visual Browser Fase 7 (`16:9` & `9:16`):** lulus — VClip Studio tampil normal dengan seluruh aset Fase 7 (11 kendaraan, 10 baju, 8 sepatu, 5 topi, 5 prop, & grading aktif), **`0` console error** (`willReadFrequently` warning minor di `seamlessSky.ts`).

---

## Fase 8 — Uji Aksi Intro, Random Mood, & Perkayaan Peta / Set / Aksi / Cuaca / Warna / Kamera — **SELESAI**
> **Hasil Terverifikasi:** `npm run maps:sync` → **`31` peta** (`27` standar + `4` kids, `186` ad slot, `31` lane); `npm run vclip:sync` → **`163` plugin** (`8` mood, `14` setpiece + `none` = 15 opsi, `89` aksi, `11` cuaca, `10` color grade, `16` kamera); **`37/37` unit test lulus**; nol error TS di VClip/`src/maps/`; `compile_applet` sukses; cek browser **`16:9` & `9:16`** **`0` console error**.

19. [x] **Panel *Uji Aksi Intro* (`VClipIntroTestPanel.tsx`, `introTest.ts`, `VClipDirectorTab.tsx`):** kunci & putar 1 aksi dari seluruh `89` aksi (+ `16` kamera & `15` opsi setpiece) di slot `Intro` dengan *bypass* *Acak Dinamis*, filter `Semua` / `[SEKALI]` / `[LOOP]` / `Solo` / `Duo`, serta tombol `Putar di Intro` & `Lepas Kunci`.
20. [x] **Perkaya Koreografi & Ekspresi `Intro` (`storyboard.ts`, `storyArc.ts`):** lepas kunci ekspresi `'sad'` pada `intro` — adaptasi ke `moodId` lagu; buka pool kamera intro (`wide_establishing`, `crane_reveal`, `dolly_push`, `over_shoulder`, `car_side_rig`, dll.).
21. [x] **Masukkan Mood ke Random Lagu / Batch (`randomRoll.ts`, `batchAdapter.ts`, `VClipDirectorTab.tsx`):** acak lintas seluruh `8` mood + saklar *lock* `Mood` (`Kunci Acak` kini `7` tombol: `Mood`, `Alur`, `Baju`, `Sepatu`, `Topi`, `Prop`, `Mobil`).
22. [x] **Perkaya Preset Mood (`presetsExtra.ts`, `presets.ts`, `sceneSelector.ts` · 4 → 8 mood):** `fajar_damai` (*Fajar Damai*), `midnight_ballad` (*Midnight Ballad*), `summer_roadtrip` (*Summer Roadtrip*), dan `city_pop_90s` (*City Pop 90an*).
23. [x] **Perkaya Aset Peta (`src/maps/` · 25 → 31 peta):** `perempatan_shibuya`, `jembatan_senja`, `stasiun_pedesaan`, `gang_chinatown`, `danau_kabut`, dan `tebing_laut` (`186` ad slot, `31` lane).
24. [x] **Perkaya Set / Setpiece (`setpieceCatalog.ts`, `src/vclip/setpieces/` · 10 → 14 setpiece + `none`):** tambah `neon_konbini`, `warm_library`, `beach_campfire`, dan `string_light_park` (melengkapi `bus_stop_rain` & `apartment_balcony` dari Fase 7).
25. [x] **Perkaya Aksi Intro & Transisi (`src/vclip/actions/` · 81 → 89 aksi):** `open_gate`, `wipe_fog_window`, `stand_rain_busstop`, `tie_shoelaces`, `turn_on_desk_lamp`, `exit_tunnel_light`, `roll_car_window`, dan `duo_rail_lean` (lengkap dengan `soloBatch8Props.ts` & `duoBatch8Props.ts`).
26. [x] **Perkaya Aset Cuaca (`src/vclip/weather/` · 6 → 11 cuaca):** `heavy_storm` (dengan kilat `PointLight`), `morning_mist`, `autumn_leaves`, `fireflies_night`, dan `sunshower` (hujan + debu emas).
27. [x] **Perkaya Color Grade (`presetsExtra.ts`, `chaosDirector.ts`, `sponsor.ts` · 5 → 10 grading):** `teal_orange`, `golden_honey`, `pastel_mint`, `emerald_mist`, dan `sepia_warm`.
28. [x] **Perkaya Gaya Kamera (`src/vclip/cameras/extraCameras.ts` · 10 → 16 gaya):** `dolly_zoom`, `pedestal_rise`, `silhouette_backtrack`, `rack_focus_closeup`, `topdown_drone`, dan `low_wheel_chase` (termasuk override FOV dinamis).
29. [x] **Unit Test & Verifikasi Visual Fase 8 (`fase8.test.ts`, `vclip.test.ts`, `maps.test.ts`):** `37/37` test lulus, nol error TS VClip/`src/maps/`, `compile_applet` sukses, dan uji visual browser `16:9` & `9:16` (termasuk kunci `open_gate` + `dolly_zoom` + `neon_konbini` di mode potret) tampil bersih dengan `0` console error.

---

## Fase 9 — Multi-Spot & Arah Hadap Dinamis per Map (1 Map = Puluhan–Ratusan Lokasi) — **SELESAI**
> **Hasil Terverifikasi:** generator multi-zona `mapSpots.ts` (`164` baris) + `mapSpotsMath.ts` (`150` baris), builder rotasi 8 kompas & kedalaman `9–120m` `realMapBuilder.ts` (`209` baris) + `realMapHost.ts` (`185` baris), **`41/41` unit test lulus**, `VCLIP_MAPS_TSC_OK`, `compile_applet` sukses, dan cek browser **`16:9` & `9:16`** **`0` console error** (spot acak bergeser lokasi/arah hadap, tanpa pita jalan di adegan non-mobil, pita jalan muncul saat filter `Jalur` aktif).

30. [x] **Generator *Spot Anchor* Multi-Zona (`src/sim/vclip/mapSpots.ts`, `mapSpotsMath.ts`):** pindai `terrain.size`, `waterLevel`, kemiringan, objek *scenic*, dan jalur untuk puluhan titik aman (*tengah, tepi utara/selatan/timur/barat, sudut, tepi air, dekat pohon/gedung, & jalur*).
31. [x] **Arah Hadap Kamera & Latar Acak (`headingRotY` / 8 Kompas):** putar patch terrain, air, prop *midground*, prop *distant*, dan siluet cakrawala terhadap `yaw` teracak (`U/TL/T/TG/S/BD/B/BL`) di `realMapBuilder.ts`.
32. [x] **Pisahkan Tipe Spot & Pita Jalan Berdasarkan Adegan:** adegan **mobil** / filter `Jalur` → spot jalur (+ pita jalan); adegan **alam/duduk/pantai/emosional** → spot lapang/tepi air/sudut (**tanpa** pita jalan abu-abu).
33. [x] **Random `(mapId, spotId, yawIndex, localOffset)` Anti-Ulang:** ganti `% 11` dengan `hashMapSpotKey(seed, slotIndex, mapId)` + `pickSpotShuffleIndex` deterministik lintas slot dan `spotOffset`.
34. [x] **Perluas Kedalaman Latar (`9–120m`):** patch `240×240m`, *sky dome* `168m`, `camera.far = 240`, *midground* (`9–58m`, maks `22`), *distant* (`58–120m`, maks `14`), plus siluet cakrawala `86–118m` saat prop jauh tipis.
35. [x] **Opsi Pilih/Kunci *Spot* Manual di Storyboard (`VClipStoryboardTab.tsx`):** dropdown *Auto Acak*, *Tepi Air*, *Tengah*, *Sudut*, *Tepi*, *Dekat Pohon/Gedung*, *Jalur* + tombol **Acak Spot Berikutnya** (`Geser Spot #N`).
36. [x] **Unit Test & Verifikasi Visual Fase 9 (`fase9.test.ts`):** `41/41` test lulus, deterministik & anti-ulang teruji, nol error TS VClip/`src/maps/`, cek browser `16:9` (perbandingan sebelum/sesudah klik *Acak Spot Berikutnya*) & `9:16` (filter `Jalur`) **`0` console error**.

---

## Fase 10 — Custom Wallpaper Langit / Panorama 360° Seamless — **SELESAI**
> **Aset Terpasang:** `11` wallpaper `1280×720` (`1.png`–`11.png`) diekstrak dari `flowork-os/buang` ke **`public/vclip-wallpapers/`** dan ter-index otomatis ke `src/vclip/wallpapers.generated.ts` + `public/vclip-wallpapers/index.json` via `scripts/sync-wallpapers.mjs` (plus live Vite watcher: tambah/hapus file langsung ikut berubah!).

37. [x] **Folder Khusus Wallpaper + Auto-Index (`public/vclip-wallpapers/`, `scripts/sync-wallpapers.mjs`, `vite.config.ts`):** tambah/hapus gambar otomatis memperbarui index & pool acak (`predev`/`prebuild`, `npm run wallpapers:sync`, & watcher saat dev).
38. [x] **Auto-Seamless Wrap (360° Equirectangular & Foto 16:9) (`src/vclip/skies/seamlessSky.ts`):** rasio `1.9–2.15` (`~2:1`) → `SphereGeometry`; foto `16:9` / biasa → silinder *mirror-tiled* (`[gambar | flip-horizontal]`) + *feather seam blend* agar nol patahan saat pan kiri–kanan.
39. [x] ***Horizon Fog Skirt* (Lumer Tanah ↔ Wallpaper) (`src/vclip/skies/skyHost.ts`):** gradasi `fogHex` di pita bawah cakrawala agar terrain menyatu natural.
40. [x] ***Auto-Tint* Cahaya + Paralaks Lembut (`src/vclip/skies/skyHost.ts`, `vclipStage.ts`):** sampel warna langit gambar ke `hemiLight` (tetap menghormati `colorGrade`), sky dome mengikuti `camera.position.x/z`.
41. [x] **Upload Custom Wallpaper, *Lock*, & Slider Penyesuaian (`VClipWallpaperPanel.tsx`):** upload PNG/JPG/WebP + dropdown auto-index + tombol *Kunci* + slider *Rotasi*, *Elevasi*, dan *Kabut*.
42. [x] **Random Deterministik *Sky Wallpaper* (`src/sim/vclip/wallpapers.ts`):** *shuffle-bag* deterministik berbasis `seed` & `slotIndex` yang otomatis mengikuti daftar terbaru di `public/vclip-wallpapers/` (mode `Auto Acak` / `Gradasi Klasik` / pilih manual / upload custom).
43. [x] **Verifikasi Visual Browser Fase 10 (`16:9` & `9:16`):** terverifikasi langsung seamless wrap `360°` (`rotasi 180°` nol patahan) & kontras pencahayaan wallpaper (`wp_1`, `wp_3`) pada map 3D di VClip Studio (`0` console error, `0` warning `willReadFrequently`).

---

## Fase 11 — Ekspansi 19 Emosi Wajah Tersisa (`src/sim/vclip/expressions.ts` · 12 → 31 Ekspresi) — **SELESAI**
> *12 ekspresi yang sudah `[x]` selesai ada di `doc/filtur.md` (`neutral`, `happy`, `sad`, `singing`, `angry`, `fear`, `surprise`, `shy`, `crying`, `determined`, `longing`, `relieved`). Item `#44`–`#62` berisi **19** emosi baru (`1 + 6 + 6 + 6 = 19`), total **31** ekspresi di `VCLIP_EXPRESSION_LIST` & `VCLIP_EXPRESSION_SPECS`:*

### Emosi Dasar (Inti) — Sisa 1
44. [x] **Jijik / Tidak Suka (`disgust`)** — kerut alis dalam, mata menyipit asimetris, mulut miring turun.

### Emosi Romantis & Hangat — Sisa 6
45. [x] **Cinta (`love`)** — senyum lembut, alis santai, tatapan hangat.
46. [x] **Kagum / Takjub (`awe`)** — mata melebar berbinar, alis terangkat tinggi, mulut sedikit terbuka.
47. [x] **Penuh Harap (`hopeful`)** — alis terangkat lembut, senyum tipis optimis, mata fokus ke atas/depan.
48. [x] **Bangga (`proud`)** — dagu terangkat ringan, alis mantap, senyum miring yakin.
49. [x] **Syukur (`grateful`)** — mata hampir terpejam lembut, senyum teduh.
50. [x] **Semangat / Euforia (`excited`)** — mata besar cerah, senyum lebar terbuka.

### Emosi Melankolis & Galau — Sisa 6
51. [x] **Patah Hati (`heartbroken`)** — alis dalam naik tajam, mata sayu turun, bibir bergetar terbuka tipis.
52. [x] **Kecewa (`disappointed`)** — kelopak mata berat setengah tertutup, mulut datar turun.
53. [x] **Kesepian (`lonely`)** — tatapan kosong jauh, alis miring lembut sedih.
54. [x] **Menyesal (`regretful`)** — alis melengkung cemas ke dalam, pandangan merunduk.
55. [x] **Hampa / Lelah Batin (`empty`)** — mata datar redup, tanpa senyum, kedip lambat.
56. [x] **Melamun / Nostalgia (`nostalgic`)** — senyum tipis sendu, pandangan melayang.

### Emosi Konflik & Tegang — Sisa 6
57. [x] **Cemas / *Overthinking* (`anxious`)** — alis tegang rapat naik di tengah, mulut rapat tegang, kedip cepat.
58. [x] **Cemburu (`jealous`)** — alis menyipit miring tajam, mulut menipis ke samping.
59. [x] **Curiga (`suspicious`)** — satu alis turun lebih dalam, mata menyipit fokus menyamping.
60. [x] **Bingung (`confused`)** — alis asimetris (satu naik satu datar), mulut sedikit miring.
61. [x] **Frustrasi (`frustrated`)** — alis turun rapat, mata tegang terpejam sebagian, mulut terbuka menahan emosi.
62. [x] **Tertekan (`overwhelmed`)** — alis tinggi rapat, mata melebar lelah, napas berat.

63. [x] **Sambungkan 19 Ekspresi Baru ke `storyArc.ts` & `sceneSelector.ts` + Unit Test:** dipetakan lewat `src/sim/vclip/actionExpressions.ts` (seluruh 89 aksi + 8 mood, override `intro` tidak lagi dipaksa `'sad'`), `fase11.test.ts` lulus (`46/46` test hijau), bug oklusi `hairCap`/`bangs` menutupi mata & alis diperbaiki di `buildCharacterCore.ts` dan diverifikasi close-up (`rack_focus_closeup`) pada `duo_jealous` & `look_sky`.

---

## Fase 12 — Ekspansi Besar Katalog Adegan Baru (Semua Kategori) — **SELESAI**
> **SELESAI:** `59` plugin baru (`34` duo + `25` solo) + `3` adegan yang sudah ada sebelumnya (`tie_shoelaces` #56, `roll_car_window` #60, `exit_tunnel_light` #62) = **`148` total aksi** (`222` total plugin VClip). Seluruh item mematuhi `[PAKET: ...]`, menyembunyikan prop duplikat, membedakan **`[SEKALI]`** vs **`[LOOP]`**, dan terhubung ke ekspresi Fase 11 + `sceneSelector`.

### A. Memori (2 Orang) — Wahana & Aktivitas Seru Baru
1. [x] **Naik kincir angin / bianglala raksasa bareng (`duo_ferris_ride`)** — `[PAKET: kabin gondola kaca + rangka bianglala berputar + lampu warna]` · **`[LOOP]`** *(duduk di dalam gondola naik-turun melihat pemandangan, beda dari `duo_amusement_park` yang berdiri di bawah; rangka ikut `propColor`)*
2. [x] **Naik *roller coaster* bareng (`duo_roller_coaster`)** — `[PAKET: rel lengkung naik-turun + gerbong kursi berdua + palang pengaman + ekspresi excited/fear]` · **`[LOOP]`** *(gerbong meluncur di jalur berliku dengan kemiringan & tangan terangkat; bodi ikut `carColor`)*
3. [x] **Naik komidi putar / *carousel* bareng (`duo_carousel`)** — `[PAKET: atap kanopi lampu + tiang emas + 2 kuda/kursi naik-turun berputar]` · **`[LOOP]`** *(kanopi ikut `propColor`)*
4. [x] **Naik balon udara bareng (`duo_hot_air_balloon`)** — `[PAKET: keranjang anyam + 4 tali + balon besar + burner api lembut]` · **`[LOOP]`** *(kain balon ikut `propColor`)*
5. [x] **Naik sepeda tandem bareng (`duo_tandem_bike`)** — `[PAKET: sepeda 2 sadel + roda berputar + keranjang depan]` · **`[LOOP]`** *(rangka ikut `propColor`)*
6. [x] **Naik kapal feri / *cruise* di dek luar (`duo_ferry_deck`)** — `[PAKET: pagar dek besi + haluan kapal + angin/buih air]` · **`[LOOP]`** *(dua karakter bersandar menatap laut)*
7. [x] **Main layang-layang bareng (`duo_fly_kite`)** — `[PAKET: layang-layang di udara + gulungan benang + tali terhubung]` · **`[LOOP]`** *(layang-layang ikut `propColor`)*
8. [x] **Main salju / seluncur es / lempar bola salju (`duo_snow_play`)** — `[PAKET: gundukan salju + manusia salju kecil]` · **`[LOOP]`** *(dua karakter tertawa saling melempar salju lembut)*
9. [x] **BBQ / masak mie malam bareng (`duo_night_bbq`)** — `[PAKET: panggangan portabel + bara api + asap + 2 kursi lipat]` · **`[LOOP]`**
10. [x] **Main *arcade* / mesin capit boneka (`duo_claw_machine`)** — `[PAKET: kabinet mesin capit bercahaya + joystick + cakar bergerak]` · **`[SEKALI]` — DILARANG LOOPING** *(tarik tuas sekali → boneka terangkat & sorak)*
11. [x] **Belanja / jalan di pasar malam lampion (`duo_night_market`)** — `[PAKET: gerobak/tenda kain + untaian lampu + 2 kantong belanja]` · **`[LOOP]`**
12. [x] **Karaoke bareng di panggung kecil (`duo_karaoke`)** — `[PAKET: 2 mikrofon + layar lirik kecil + lampu sorot]` · **`[LOOP]`**
13. [x] **Naik skuter listrik / *skateboard* berdua (`duo_skating_pair`)** — `[PAKET: 2 skateboard/skuter + roda berputar]` · **`[LOOP]`**

### B. Memori (2 Orang) — Romantis & Manis Baru
14. [x] **Saling tukar satu sisi *earphone* (`duo_share_earphone`)** — `[PAKET: kabel + 2 earphone + sembunyikan headphone pribadi]` · **`[SEKALI]` — DILARANG LOOPING** *(dipasang sekali → mendengarkan musik berdampingan)*
15. [x] **Menulis / menggantung gembok cinta di pagar (`duo_love_lock`)** — `[PAKET: pagar besi + gembok emas]` · **`[SEKALI]` — DILARANG LOOPING** *(kunci dikaitkan sekali lalu tersenyum)*
16. [x] **Mengikat pita harapan di pohon (`duo_wish_ribbon`)** — `[PAKET: cabang pohon + 2 pita warna propColor]` · **`[SEKALI]` — DILARANG LOOPING**
17. [x] **Berdansa di bawah untaian lampu *string* (`duo_string_dance`)** — `[PAKET: 2 tiang kayu + lengkung lampu string hangat]` · **`[LOOP]`**
18. [x] **Menonton hujan meteor / bintang jatuh (`duo_meteor_shower`)** — `[PAKET: selimut tikar + garis meteor melintas langit]` · **`[LOOP]`**
19. [x] **Menyeka rintik hujan / rambut pasangan (`duo_wipe_rain`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(sentuh lembut sekali lalu tersenyum malu)*
20. [x] **Berbagi jaket saat kedinginan (`duo_share_jacket`)** — `[PAKET: jaket luar ikut accentColor]` · **`[SEKALI]` — DILARANG LOOPING** *(disampirkan sekali ke bahu pasangan)*
21. [x] **Menulis nama di pasir pantai bareng (`duo_draw_sand`)** — `[PAKET: bidang pasir + ranting kayu + simbol hati]` · **`[SEKALI]` — DILARANG LOOPING**
22. [x] **Melepas lampion berdua (`duo_release_lantern`)** — `[PAKET: 1 lampion besar hangat dipegang berdua → melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**

### C. Memori (2 Orang) — Konflik & Drama Baru
23. [x] **Menahan tangan sebelum salah satu pergi (`duo_grab_hand`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(satu melangkah → tangan tertahan → berhenti saling menatap)*
24. [x] **Melempar cincin / gelang kenangan ke meja (`duo_throw_ring`)** — `[PAKET: meja kayu + cincin emas memantul tipis]` · **`[SEKALI]` — DILARANG LOOPING** *(dilempar sekali lalu berbalik)*
25. [x] **Menutup pintu memisahkan dua sisi (`duo_door_apart`)** — `[PAKET: kusen pintu + daun pintu menutup pelan ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING**
26. [x] **Berpapasan & bahu bersenggolan lalu terdiam (`duo_brush_past`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(lewat sekali → berhenti → menoleh samar)*
27. [x] **Bertengkar di bawah hujan lalu membisu (`duo_rain_argue`)** — `[PAKET: payung jatuh miring di tengah hujan ikut propColor]` · **`[LOOP]`**
28. [x] **Mematikan lampu ruangan lalu pergi (`duo_turn_off_light`)** — `[PAKET: lampu lantai + saklar]` · **`[SEKALI]` — DILARANG LOOPING** *(cahaya redup sekali → karakter keluar frame)*

### D. Memori (2 Orang) — Dukungan & Perpisahan Baru
29. [x] **Janji kelingking (*pinky promise*) (`duo_pinky_promise`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(kait tangan sekali lalu tersenyum mantap)*
30. [x] **Menarik pasangan ke dalam kereta sebelum pintu tutup (`duo_pull_train`)** — `[PAKET: pintu gerbong kereta geser]` · **`[SEKALI]` — DILARANG LOOPING**
31. [x] **Mengantar sampai pagar rumah (`duo_walk_gate`)** — `[PAKET: pagar/gerbang rumah ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang → lambaian tenang)*
32. [x] **Duduk di tangga darurat saat lelah (`duo_stairs_rest`)** — `[PAKET: 3 anak tangga beton + lampu temaram]` · **`[LOOP]`**
33. [x] **Melepas balon / surat bersama (`duo_release_balloon`)** — `[PAKET: 2 balon warna propColor melayang ke langit]` · **`[SEKALI]` — DILARANG LOOPING**
34. [x] **Tos / bersandar punggung kompak (`duo_back_lean`)** — `[POSE]` · **`[LOOP]`**

### E. Memori (1 Orang) — Melankolis, Rindu & Merenung Baru
35. [x] **Duduk di halte hujan melihat bus lewat (`wait_bus_rain`)** — `[PAKET: bangku halte + atap halte + siluet bus melintas]` · **`[LOOP]`**
36. [x] **Menulis nama di kaca jendela berembun (`foggy_window_write`)** — `[PAKET: jendela kaca buram + goresan jari]` · **`[SEKALI]` — DILARANG LOOPING**
37. [x] **Menatap laut dari ujung tebing berangin (`cliff_watch`)** — `[PAKET: batu tebing + pagar kayu tipis + ombak jauh]` · **`[LOOP]`**
38. [x] **Menunggu panggilan ponsel di sofa (`wait_phone_call`)** — `[PAKET: sofa + ponsel menyala di tangan]` · **`[LOOP]`**
39. [x] **Memegang gelas dingin di meja kosong (`cold_glass_bar`)** — `[PAKET: meja bar/kayu + gelas kaca berisi es]` · **`[LOOP]`**
40. [x] **Melihat kalender dengan tanggal dilingkari (`look_calendar`)** — `[PAKET: papan kalender meja + lingkaran merah]` · **`[SEKALI]` — DILARANG LOOPING**
41. [x] **Berdiri di tengah jembatan malam berembun (`bridge_night_stand`)** — `[PAKET: pagar jembatan besi + 2 lampu jalan]` · **`[LOOP]`**

### F. Memori (1 Orang) — Emosi Meledak & Konflik Batin Baru
42. [x] **Melempar ponsel ke kasur / sofa (`toss_phone_bed`)** — `[PAKET: kasur/sofa + ponsel terlempar & diam]` · **`[SEKALI]` — DILARANG LOOPING**
43. [x] **Mendorong kursi sampai jatuh (`push_chair`)** — `[PAKET: kursi kayu yang terguling sekali lalu diam]` · **`[SEKALI]` — DILARANG LOOPING**
44. [x] **Meremas kertas lirik lalu membuangnya (`crumple_paper`)** — `[PAKET: lembar kertas → bola kertas jatuh ke lantai]` · **`[SEKALI]` — DILARANG LOOPING**
45. [x] **Menjatuhkan bingkai foto ke lantai (`drop_photo_frame`)** — `[PAKET: bingkai foto jatuh miring + 4 serpihan kaca tipis]` · **`[SEKALI]` — DILARANG LOOPING**
46. [x] **Berlutut kehabisan tenaga di hujan (`kneel_exhausted`)** — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(turun berlutut sekali → menunduk bernapas berat)*
47. [x] **Menggenggam erat pagar besi di angin kencang (`grip_fence_rain`)** — `[PAKET: pagar kawat/besi]` · **`[LOOP]`**

### G. Memori (1 Orang) — Tenang, Lembut & Nostalgia Baru
48. [x] **Memutar piringan hitam / *vinyl* (`play_vinyl`)** — `[PAKET: meja + turntable vinyl berputar + lengan jarum]` · **`[SEKALI]` — DILARANG LOOPING** *(turunkan jarum sekali → nikmati musik)*
49. [x] **Menyeduh kopi *pour-over* (`brew_pourover`)** — `[PAKET: meja + dripper + teko leher angsa + uap]` · **`[LOOP]`**
50. [x] **Menyalakan lilin aromaterapi (`light_candle`)** — `[PAKET: meja + lilin kaca + korek + nyala hangat]` · **`[SEKALI]` — DILARANG LOOPING**
51. [x] **Membaca buku di *hammock* / ayunan gantung (`read_hammock`)** — `[PAKET: 2 tiang + kain hammock ayun + buku terbuka]` · **`[LOOP]`**
52. [x] **Menerbangkan layang-layang sendirian (`fly_kite_solo`)** — `[PAKET: layang-layang ikut propColor + benang]` · **`[LOOP]`**
53. [x] **Memberi makan kucing / burung di taman (`feed_stray_cat`)** — `[PAKET: mangkuk makan + hewan cameo duduk makan]` · **`[SEKALI]` — DILARANG LOOPING**
54. [x] **Mencelupkan kaki di tepi sungai / pantai (`dip_feet_water`)** — `[PAKET: tepi batu/dermaga rendah + riak air meluas]` · **`[LOOP]`**

### H. Memori (1 Orang) — Bangkit, Harapan & Perjalanan Baru
55. [x] **Membuka pagar / gerbang keluar rumah (`open_gate_out`)** — `[PAKET: pagar + gerbang berengsel ikut propColor]` · **`[SEKALI]` — DILARANG LOOPING** *(buka gerbang sekali → melangkah keluar)*
56. [x] **Mengikat tali sepatu siap berlari (`tie_shoelaces`)** *(sudah ada)* — `[POSE]` · **`[SEKALI]` — DILARANG LOOPING** *(jongkok ikat sekali → berdiri tegap)*
57. [x] **Naik tangga menuju cahaya atap (`climb_rooftop_stairs`)** — `[PAKET: tangga beton 5 trap + pintu cahaya atas]` · **`[SEKALI]` — DILARANG LOOPING**
58. [x] **Menempel stiker tiket baru di koper (`tag_suitcase`)** — `[PAKET: koper ikut propColor + tag warna]` · **`[SEKALI]` — DILARANG LOOPING**
59. [x] **Berdiri di haluan kapal menghadap horizon (`stand_boat_bow`)** — `[PAKET: haluan kapal + pagar + buih ombak]` · **`[LOOP]`**
60. [x] **Menurunkan kaca mobil menghirup angin (`roll_car_window`)** *(sudah ada)* — `[PAKET: pintu/kaca mobil ikut carColor]` · **`[SEKALI]` — DILARANG LOOPING** *(kaca turun sekali → wajah tersenyum kena angin)*
61. [x] **Menyalakan lampu meja kerja baru (`turn_on_lamp`)** — `[PAKET: meja + lampu belajar + cahaya hangat menyala]` · **`[SEKALI]` — DILARANG LOOPING**
62. [x] **Keluar dari terowongan menuju cahaya pagi (`exit_tunnel_light`)** *(sudah ada)* — `[PAKET: lengkung terowongan gelap + cahaya terang depan]` · **`[SEKALI]` — DILARANG LOOPING**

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

## Fase 14 — Gerak Nyata (Mobil/Jalan/Lari Maju) & Variasi *Angle* Benda Sekeliling
> **Catatan Masalah Saat Ini:** Pada *real map*, pergerakan kamera terlalu terpaku di pusat objek; saat adegan **mobil**, **jalan kaki**, atau **berlari**, karakter/mobil terasa *diem di tempat* karena terrain/objek sekitar belum ikut bergeser maju (hanya garis jalan *fallback* yang scrolling), dan kamera belum punya *foreground reveal* dari benda sekitar.

1. [ ] **Gerak Maju Nyata Saat Mengemudi (`drive_cruise`, `car_window_view` di `vclipStage.ts`, `realMapHost.ts`):** geser/scroll patch lingkungan, marka jalan, lampu, dan prop sekitar secara nyata berlawanan arah laju mobil (atau gerakkan mobil maju di sepanjang *lane* panjang) sementara kamera *tracking* tetap fokus mengunci mobil & penumpang utama.
2. [ ] **Gerak Maju Nyata Saat Berjalan & Berlari (`isMovingVClipAction` di `vclipStage.ts`, `realMapHost.ts`):** karakter benar-benar melangkah/berlari maju melintasi map & prop sekeliling (kecepatan selaras stride kaki agar nol *foot-sliding*), bukan diam di tempat sambil mengayun kaki.
3. [ ] ***Foreground / Object Reveal Camera* (`src/vclip/cameras/`):** tambahkan gaya kamera baru yang **mengambil *angle* dari benda sekeliling terlebih dahulu** (mis. gelas kopi di meja, lampu jalan, ranting/bunga, pagar, tiang, sudut mobil, atau objek di dekat karakter) lalu melakukan *pan / dolly / rack-focus* halus menuju objek/tokoh utama.
4. [ ] **Perluas Variasi *Move View* & *Framing* Saat Bergerak (`src/vclip/cameras/`):** tambahkan *low chase side-pan*, *through-object peek*, *pull-back environment reveal*, *diagonal leading-line track*, dan *over-shoulder moving follow* agar *shot* jalan/lari/mobil terasa hidup seperti MV sinematik (bukan kamera statis nempel ke pusat objek).
5. [ ] **Unit Test & Verifikasi Visual Fase 14:** uji deterministik pergerakan `scrollZ`/posisi objek per `localSec` (`preview === export MP4`), pastikan nol *clipping* kamera ke benda sekitar, & cek visual `16:9` / `9:16`.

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
