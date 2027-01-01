# Mapping Lengkap Lokasi Adegan VClip (168 Aksi × 14 Setpiece + Jalan Raya Khusus Mobil)

> **Status:** Tahap **MAPPING SAJA** — belum mengubah kode ataupun rumus lama.
>
> **Revisi Penting Sesuai Arahan Terbaru:**
> - **Jalan raya / aspal (`none`, `66%` tanah / `34%` wallpaper) HANYA untuk adegan NAIK MOBIL (`5` aksi)!**
> - Semua adegan jalan kaki, lari, payung, sepeda, skuter, kuda, bertengkar, terima/tulis surat, paket/kotak, main gitar, kopi, kereta, dll. **dipindahkan ke setpiece/lokasi aslinya masing-masing** (rumah, perpustakaan, balkon/teras, halte hujan, kereta, kafe, minimarket, panggung, taman, pantai/dermaga, rooftop).
> - **Rumus lama TIDAK diubah** (`sceneSelector.ts`, `chaosDirector.ts`, `storyArcTemplates.ts`, durasi cut `4/8/12/16/20/24` dtk, 2-stage roulette `168/168` aksi, rasio solo/duo, dan exact `1×` shot billboard reklame).
> - **Aturan lama TIDAK dihapus** — seluruh aturan `doc/WASIAT.md`, `doc/goldenrules.md`, dan `doc/filtur.md` (Fase 15A–15H) tetap aktif dan kini dipaku ulang di `doc/roadmap.md`.
>
> **Akar Masalah Saat Ini (Kenapa Semua Adegan Nyasar ke Jalan):**
> 1. `src/engine/vclip/vclipStage.ts` mematikan seluruh 14 setpiece (`setpiecesHost.update('none', ...)`) demi mencegah langit lama bocor — akibatnya semua adegan terlempar ke jalan raya.
> 2. Di `src/vclip/actions/*/manifest.json`, **baru 2 dari 168 aksi** yang mencantumkan properti `"setpiece"` (`window_rain` → `bedroom_window`, `stand_rain_busstop` → `bus_stop_rain`).
> 3. Di `chaosDirector.ts`, pemilihan setpiece masih acak `22%` tanpa mencocokkan jenis aksi dengan lokasinya.

---

## Ringkasan 8 Zona Lokasi

| Zona | Setpiece Dipakai (`src/vclip/setpieces/`) | Peran Utama | Jumlah Aksi |
|---|---|---|---|
| **1. Rumah, Kamar & Ruang Dalam** | `bedroom_window`, `apartment_balcony`, `warm_library` | Surat, paket/kotak, cermin, pintu/gerbang, meja, sofa, kopi rumah, lilin, tirai, vinyl, tali sepatu | **44** |
| **2. Stasiun, Kereta & Halte** | `train_sunset`, `bus_stop_rain` | Gerbong kereta, rel kereta, keluar terowongan, halte bus hujan, adegan payung/hujan halte | **11** |
| **3. Kafe, Bioskop & Minimarket** | `night_cafe`, `neon_konbini` | Ngopi/kencan kafe, bar, bioskop, cemburu kafe, karaoke, mesin capit, pasar malam, konbini | **12** |
| **4. Panggung, Studio & Konser** | `acoustic_stage` | Main gitar, drum, synth, DJ, mic studio, konser, EQ wall, lorong neon EQ | **21** |
| **5. Taman, Lampu String & Outdoor Santai** | `night_park`, `string_light_park` | Jalan kaki, lari, sepeda tandem, skuter, ayunan, piknik, kembang api, ulang tahun, kasih bunga, lampion | **47** |
| **6. Dermaga, Pantai & Api Unggun** | `beach_campfire`, `wooden_pier`, `sunset_pier` | Api unggun, kuda pantai, perahu, haluan kapal, pasir pantai, tebing, sunset, BBQ | **15** |
| **7. Rooftop, Langit & Jembatan Malam** | `rooftop_rain` | Hujan di atap, seka hujan, DJ rooftop, tangga atap, teriak langit, hujan meteor, bintang | **13** |
| **8. Jalan Raya / Aspal (`66/34`)** | `none` *(curved asphalt + bahu tanah + gantry reklame `1×`)* | **HANYA ADEGAN NAIK MOBIL** | **5** |

**Total:** `44 + 11 + 12 + 21 + 47 + 15 + 13 + 5 = 168 aksi` (cocok `168/168`).

> **Catatan Konfirmasi (1 item):** `duo_motor_ride` (Boncengan Motor) sementara ditaruh di `neon_konbini` (area depan minimarket malam) agar Zona 8 **murni 100% mobil**. Kalau motor ingin ikut masuk jalan raya bersama mobil, tinggal beri tahu — `5` menjadi `6`.

---

## Detail Pemetaan Semua 168 Aksi

### 1. Rumah, Kamar & Ruang Dalam (44 aksi)

**A. `bedroom_window` — Kamar Tidur / Jendela Rumah (20 aksi)**
- `window_rain` — Melamun di Jendela *(sudah bertag di manifest)*
- `wipe_fog_window` — Menyeka Kaca Berembun
- `foggy_window_write` — Tulis Nama di Kaca Berembun
- `open_curtain` — Membuka Tirai Pagi
- `look_mirror` — Menatap Cermin
- `look_calendar` — Melihat Kalender Bertanda
- `look_photo` — Menatap Foto Lama
- `toss_phone_bed` — Lempar Ponsel ke Sofa
- `wait_phone_call` — Menunggu Panggilan di Sofa
- `pack_suitcase` — Mengepak Koper
- `tag_suitcase` — Tempel Stiker Tiket Koper
- `turn_on_desk_lamp` — Menyalakan Lampu Meja
- `turn_on_lamp` — Nyalakan Lampu Meja Baru
- `light_candle` — Nyalakan Lilin Aromaterapi
- `play_vinyl` — Putar Piringan Hitam Vinyl
- `hug_knees` — Memeluk Lutut
- `cover_face` — Menutup Wajah Tertekan
- `duo_turn_off_light` — Matikan Lampu & Pergi
- `duo_share_earphone` — Berbagi Satu Earphone
- `duo_return_box` — **Mengembalikan Kotak Kenangan / Paket** *(sebelumnya nyasar ke jalan!)*

**B. `warm_library` — Ruang Kerja / Perpustakaan / Meja Surat (11 aksi)**
- `write_letter` — **Menulis Surat** *(sebelumnya nyasar ke jalan!)*
- `read_letter` — **Membaca Surat / Foto** *(sebelumnya nyasar ke jalan!)*
- `tear_letter` — **Merobek Surat**
- `crumple_paper` — Meremas Kertas Lirik
- `rip_diary` — Merobek Halaman Buku
- `sweep_desk` — Menyapu Isi Meja
- `pound_table` — Memukul Meja Frustrasi
- `push_chair` — Mendorong Kursi Jatuh
- `place_ring` — Meletakkan Cincin
- `drop_photo_frame` — Menjatuhkan Bingkai Foto
- `duo_throw_ring` — Lempar Cincin ke Meja

**C. `apartment_balcony` — Balkon / Teras / Pintu Rumah (13 aksi)**
- `water_plant` — Menyiram Tanaman
- `paint_canvas` — Melukis di Kanvas
- `brew_pourover` — Seduh Kopi Pour-Over
- `close_door` — Menutup Pintu Pergi
- `open_gate` — Membuka Pagar / Gerbang
- `open_gate_out` — Buka Gerbang Keluar Rumah
- `tie_shoelaces` — Mengikat Tali Sepatu *(pindah dari jalan → teras rumah)*
- `duo_door_apart` — Pintu Memisahkan Kita
- `duo_walk_gate` — Antar Sampai Gerbang
- `duo_stairs_rest` — Duduk di Tangga Darurat
- `duo_pinky_promise` — Janji Kelingking
- `duo_grab_hand` — Menahan Tangan Pergi *(pindah dari jalan → depan pintu/teras)*
- `duo_argue` — Duo Bertengkar *(pindah dari jalan → teras/halaman rumah)*

---

### 2. Stasiun, Kereta & Halte (11 aksi)

**A. `train_sunset` — Gerbong & Rel Kereta Senja (5 aksi)**
- `duo_train_ride` — Kereta Senja Berdua
- `duo_pull_train` — Tarik Masuk Kereta
- `walk_tracks` — Menyusuri Rel Kereta
- `duo_wave_goodbye` — Melambaikan Tangan Berpisah *(peron/stasiun)*
- `exit_tunnel_light` — Keluar Terowongan Cahaya *(pindah dari jalan → terowongan rel)*

**B. `bus_stop_rain` — Halte Bus Hujan (6 aksi)**
- `stand_rain_busstop` — Berdiri di Halte Hujan *(sudah bertag di manifest)*
- `wait_bus_rain` — Tunggu Bus di Halte Hujan
- `check_watch` — Melihat Jam Menunggu
- `drop_umbrella` — Menjatuhkan Payung *(pindah dari jalan → halte hujan)*
- `duo_umbrella` — Berbagi Payung Hujan *(pindah dari jalan → halte hujan)*
- `duo_rain_argue` — Bertengkar di Hujan *(pindah dari jalan → halte hujan)*

---

### 3. Kafe, Bioskop & Minimarket (12 aksi)

**A. `night_cafe` — Kafe Malam (6 aksi)**
- `sip_coffee` — Menyeruput Kopi / Teh
- `duo_cafe_date` — Ngopi di Kafe Berdua
- `cold_glass_bar` — Gelas Dingin di Meja Kosong
- `duo_cinema` — Nonton Bioskop Bersama
- `duo_awkward_meet` — Bertemu Kembali Canggung
- `duo_jealous` — Salah Paham / Cemburu *(pindah dari jalan → kafe malam)*

**B. `neon_konbini` — Minimarket Neon 24 Jam / Arcade (6 aksi)**
- `duo_claw_machine` — Mesin Capit Boneka Berdua
- `duo_night_market` — Pasar Malam Lampion Berdua
- `duo_karaoke` — Karaoke Panggung Berdua
- `duo_amusement_park` — Taman Hiburan Berdua
- `duo_brush_past` — Berpapasan & Terdiam *(pindah dari jalan → depan konbini neon)*
- `duo_motor_ride` — Boncengan Motor *(catatan: sementara di luar Zona 8 agar Zona 8 murni mobil; konfirmasi jika boleh ikut jalan raya)*

---

### 4. Panggung, Studio & Konser (21 aksi)

**Semua → `acoustic_stage` (Panggung Akustik / Studio / Konser):**
- `play_guitar_solo` — **Main Gitar Solo** *(sebelumnya nyasar ke jalan!)*
- `play_electric_guitar` — **Gitar Listrik & Amp**
- `smash_guitar` — Banting Gitar
- `play_drum_set` — Drum Set Reaktif
- `play_synth_keys` — Keyboard Synth LED
- `studio_mic_booth` — Studio Rekaman VU Meter
- `dj_booth_drop` — DJ Booth & Turntable
- `backstage_ready` — Backstage Naik Panggung
- `stage_lead_vocal` — Vokalis Panggung Besar
- `stage_drop_burst` — Drop Klimaks Konfeti
- `concert_crowd_solo` — Nonton Konser Sendiri
- `duo_concert_crowd` — Konser Festival Berdua
- `duo_band_jam` — Duet Band Mini
- `duo_duet_music` — Duet Musik Berdua
- `duo_stage_spotlight` — Duet Sorot Panggung
- `club_dance_floor` — Lantai Dansa LED Club
- `duo_club_dance` — Joget Club Berdua
- `eq_wall_stage` — Dinding Equalizer 3D
- `circular_eq_ring` — Cincin EQ 360°
- `neon_eq_tunnel` — Lorong Neon Berdenyut *(pindah dari jalan → lorong panggung EQ)*
- `sway_sing` — Nyanyi & Goyang

---

### 5. Taman, Lampu String & Outdoor Santai (47 aksi)

**A. `night_park` — Taman Kota Malam (31 aksi)**
- `walk_normal` — Jalan Santai *(pindah dari jalan → jalur taman)*
- `walk_sad` — Jalan Sedih *(pindah dari jalan → taman malam)*
- `run_dramatic` — Lari Dramatis *(pindah dari jalan → taman malam)*
- `duo_walk` — Duo Jalan Bareng *(pindah dari jalan → taman kota)*
- `duo_walk_away` — Satu Berjalan Pergi *(pindah dari jalan → taman)*
- `duo_chase_stay` — Mengejar Yang Pergi *(pindah dari jalan → taman)*
- `duo_apart` — Duo Berpisah *(pindah dari jalan → taman)*
- `duo_play_rain` — Main Hujan-Hujanan *(pindah dari jalan → taman hujan)*
- `duo_skating_pair` — Skuter / Skate Berdua *(pindah dari jalan → area taman)*
- `duo_tandem_bike` — Sepeda Tandem Berdua *(pindah dari jalan → jalur sepeda taman)*
- `sit_bench` — Duduk Bangku
- `sit_think` — Duduk Termenung
- `sit_swing` — Main Ayunan Sendirian
- `read_hammock` — Baca Buku di Hammock
- `pick_flower` — Memetik Bunga
- `feed_stray_cat` — Beri Makan Kucing Taman
- `fly_kite_solo` — Terbangkan Layang Sendiri
- `duo_fly_kite` — Main Layang-Layang Berdua
- `paper_plane` — Pesawat Kertas
- `throw_stone` — Melempar Batu
- `take_photo` — Memotret Kamera Retro
- `listen_headphones` — Pakai Headphone
- `kneel_exhausted` — Berlutut Kehabisan Tenaga
- `duo_quiet_bench` — Duduk Diam Menemani
- `duo_back_to_back` — Duo Duduk Membelakangi
- `duo_picnic` — Piknik Berdua
- `duo_give_flower` — Memberi Bunga
- `duo_hug` — Memeluk Erat
- `duo_comfort` — Menepuk Bahu Tenang
- `duo_make_up` — Berbaikan
- `duo_carousel` — Naik Komidi Putar Berdua

**B. `string_light_park` — Taman Lampu String (16 aksi)**
- `smile_ahead` — Tersenyum Lega ke Depan *(pindah dari jalan → taman lampu string)*
- `duo_hold_hands` — Berpegangan Tangan *(pindah dari jalan → taman lampu string)*
- `duo_back_lean` — Bersandar Punggung Kompak *(pindah dari jalan → taman lampu string)*
- `hold_sparkler` — Main Kembang Api
- `release_lantern` — Melepas Lampion
- `duo_release_lantern` — Melepas Lampion Berdua
- `duo_release_balloon` — Lepas Balon Bersama
- `duo_string_dance` — Dansa Bawah Lampu String
- `duo_slow_dance` — Berdansa Pelan
- `duo_birthday` — Tiup Lilin Bersama
- `duo_wish_ribbon` — Ikat Pita Harapan
- `duo_love_lock` — Pasang Gembok Cinta
- `duo_selfie` — Foto Bareng Selfie
- `duo_happy_wave` — Melambai Tertawa Lepas
- `duo_share_scarf` — Memakaikan Syal
- `duo_share_jacket` — Berbagi Jaket Hangat

---

### 6. Dermaga, Pantai & Api Unggun (15 aksi)

**A. `beach_campfire` — Pantai / Area Terbuka Api Unggun (6 aksi)**
- `duo_campfire` — Api Unggun Berdua
- `duo_night_bbq` — BBQ Malam Berdua
- `duo_draw_sand` — Menulis di Pasir Pantai
- `kick_sand` — Mengaduk Pasir Pantai
- `dip_feet_water` — Celup Kaki di Tepi Air
- `duo_horse_ride` — Naik Kuda Bersama *(pindah dari jalan → pantai/area terbuka)*

**B. `wooden_pier` — Dermaga Kayu (5 aksi)**
- `stand_pier` — Berdiri Diam di Dermaga
- `duo_rowboat` — Naik Perahu Berdua
- `duo_ferry_deck` — Dek Kapal Feri Berdua
- `stand_boat_bow` — Berdiri di Haluan Kapal
- `cliff_watch` — Menatap Laut dari Tebing

**C. `sunset_pier` — Dermaga Senja (4 aksi)**
- `duo_watch_sunset` — Nonton Sunset Berdua
- `stretch_sunrise` — Menyambut Sunrise
- `duo_snow_play` — Main Salju Berdua *(area terbuka khusus)*
- `duo_ferris_ride` — Naik Bianglala Berdua

---

### 7. Rooftop, Langit & Jembatan Malam (13 aksi)

**Semua → `rooftop_rain` (Atap Gedung / Langit Terbuka):**
- `rooftop_dj_session` — Rooftop DJ Malam
- `climb_rooftop_stairs` — Naik Tangga Menuju Atap
- `bridge_night_stand` — Berdiri di Jembatan Malam
- `duo_rail_lean` — Duo Bersandar Pagar Kota
- `grip_fence_rain` — Menggenggam Pagar di Hujan
- `duo_wipe_rain` — Menyeka Hujan di Rambut *(pindah dari jalan → atap hujan)*
- `shout_sky` — Berteriak ke Langit
- `look_sky` — Menatap Langit
- `duo_stargaze` — Menatap Bintang
- `duo_meteor_shower` — Nonton Hujan Meteor
- `duo_roller_coaster` — Naik Roller Coaster Berdua
- `duo_hot_air_balloon` — Naik Balon Udara Berdua
- `waveform_horizon` — Waveform 3D Cakrawala

---

### 8. Jalan Raya / Aspal — KHUSUS Adegan NAIK MOBIL (5 aksi)

**Stage `none` (jalan aspal berkelok + tanah bahu `66%` + wallpaper `34%` + kendaraan/hewan/bola/ayunan/kursi/pohon samping + gantry reklame `1×`) HANYA dipakai ketika adegannya naik mobil:**
1. `drive_cruise` — Nyetir Mobil
2. `car_window_view` — Tatap Jendela Mobil
3. `roll_car_window` — Menurunkan Kaca Mobil
4. `duo_road_trip` — Road Trip Mobil Berdua
5. `car_bass_trunk` — Bagasi Mobil Subwoofer

---

## Cara Kerja Saat Dieksekusi Nanti (Tanpa Mengubah Rumus Lama!)

1. **Tambahkan tabel pemetaan murni `ACTION_SETPIECE_MAP`** (`src/sim/vclip/actionLocationMap.ts` — pure TS, 0 perubahan pada `sceneSelector.ts`, `storyArcTemplates.ts`, atau durasi cut).
2. **`chaosDirector.ts` hanya mengganti penentuan `setpieceId`:** bukan lagi random `22%` buta, melainkan **mengikuti lokasi asli aksi dari `ACTION_SETPIECE_MAP`** (hanya 5 aksi mobil yang memakai jalan `none`).
3. **`vclipStage.ts` menghidupkan kembali `setpiecesHost` untuk 163 aksi non-mobil**, **TETAPI** tetap merender **wallpaper image/video asli (`34%` atas)** di belakang jendela/langit setpiece (bukan langit hardcode template lama).
4. **Untuk 5 aksi mobil**, stage `none` merender **jalan aspal berkelok `66%` tanah / `34%` wallpaper** lengkap dengan kendaraan/hewan/objek samping yang bergerak maju dan **banner reklame gantry exact `1×` per video**.
