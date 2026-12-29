# Checklist Upgrade Semua Senjata (31/31 Selesai — Edisi Full Efek Api & Bola Api)

Daftar seluruh senjata di `src/sim/weapons.ts` & `src/sim/weaponVisuals.ts`. Semua senjata kini memiliki **efek api penuh** (semburan api moncong, ekor/jejak api & bara melesat, cincin gelombang kejut api ganda, dan ledakan api + hangus saat mengenai target), serta seluruh senjata bola/orb lama sudah diganti menjadi **bola api membara berlapis magma & lidah api**.

- **Sudah selesai `[x]`:** 31 senjata
- **Belum selesai `[ ]`:** 0 senjata
- **Total:** 31 senjata

## Ringkasan per Kategori

- **Senjata Kendaraan Darat:** 14/14 selesai
- **Senjata Traktor & Laut:** 3/3 selesai
- **Senjata Pesawat & Udara:** 3/3 selesai
- **Senjata Karakter:** 9/9 selesai
- **Senjata Khusus & Default:** 2/2 selesai

## Senjata Kendaraan Darat (14/14)

1. [x] **Meriam Meteor Api** (`boulder_cannon` · **Truk Dump** `dump_truck` · `fireball` · `kinetic` · cd `1.2s` · dmg `0.36` · radius `4.5m`) — Bola meteor api membara berlapis magma & ekor api panjang.
2. [x] **Pelontar Kontainer** (`crate_mortar` · **Truk Kargo** `cargo_truck` · `fire_crate` · `fire` · cd `1.4s` · dmg `0.44` · radius `6.5m`) — Mortir peti berapi dengan lapisan api, asap tebal, & ledakan gelombang api.
3. [x] **Gelombang Sonik** (`sonic_pulse` · **Bus Kota** `city_bus` · `fire_wave` · `sonic` · cd `2.0s` · dmg `0.24` · radius `15m`) — Denyut gelombang api & suara radius lebar dengan percikan bara.
4. [x] **Harpun Baja** (`harpoon_rail` · **Mobil Off-Road** `suv_offroad` · `fire_harpoon` · `kinetic` · cd `0.9s` · dmg `0.34` · radius `3.2m`) — Proyektil harpun baja membara menghadap depan dengan ekor api & ledakan bara.
5. [x] **Twin Plasma** (`twin_plasma` · **Mobil Sport** `sport_car` · `fire_bolt` · `laser` · cd `0.32s` · dmg `0.22` · radius `2.8m`) — Tembakan ganda plasma api membara dengan jejak bara & ledakan api.
6. [x] **Meriam Air** (`water_cannon` · **Truk Pemadam** `fire_truck` · `fire_stream` · `water` · cd `0.25s` · dmg `-0.35` · radius `5.0m`) — Semprotan air pemadam tetap berfungsi + semburan flare api & percikan bara di moncong.
7. [x] **Pulsa EMP Taktis** (`emp_burst` · **Mobil Polisi** `police_car` · `fire_wave` · `electric` · cd `1.3s` · dmg `0.22` · radius `13.5m`) — Ledakan gelombang api EMP ganda dengan hujan percikan bara panas.
8. [x] **Gelombang Pemulih** (`heal_wave` · **Ambulans** `ambulance` · `fire_wave` · `heal` · cd `1.6s` · dmg `-0.65` · radius `14.5m`) — Pancaran pemulih kendaraan tetap aktif + cincin gelombang api emas hangat & bara.
9. [x] **SMG Gank Motor** (`biker_smg` · **Motor Gank** `gank_motor` · `fire_bolt` · `fire` · cd `0.34s` · dmg `0.28` · radius `3.4m`) — Rentetan peluru api kembar berjejak bara & asap.
10. [x] **Meriam Tank Heavy** (`tank_cannon` · **Tank Mini** `tank_mini` · `fireball` · `fire` · cd `0.95s` · dmg `0.78` · radius `8.8m`) — Bola api meriam lapis baja besar berinti magma & ledakan dahsyat.
11. [x] **Hentak Monster** (`monster_crush` · **Truk Monster** `monster_truck` · `fire_wave` · `sonic` · cd `1.35s` · dmg `0.56` · radius `14.5m`) — Gelombang kejut api raksasa radius lebar yang mementalkan semua musuh.
12. [x] **Twin Plasma V12** (`svj_plasma` · **Aventador SVJ** `supercar_svj` · `fire_bolt` · `laser` · cd `0.28s` · dmg `0.34` · radius `3.6m`) — Tembakan ganda plasma api kecepatan hypercar berjejak bara tajam.
13. [x] **Mortir Bullbar AMG** (`amg_mortar` · **G-Class 63 AMG** `suv_g63` · `fire_shell` · `kinetic` · cd `0.72s` · dmg `0.58` · radius `6.2m`) — Peluru mortir api berlapis baja dengan ledakan api penuh.
14. [x] **Roket Baja Raptor** (`raptor_baja_rocket` · **F-150 Raptor R** `pickup_raptor` · `inferno_rocket` · `fire` · cd `0.58s` · dmg `0.62` · radius `6.8m`) — Sepasang roket api berpemandu dengan semburan asap, ekor api, & ledakan hebat.

## Senjata Traktor & Laut (3/3)

15. [x] **Pelontar Bola Api** (`hay_launcher` · **Traktor Pertanian** `farm_tractor` · `fireball` · `fire` · cd `1.0s` · dmg `0.34` · radius `4.2m`) — Menggantikan bola jerami menjadi bola api membara berekor api & ledakan jelaga.
16. [x] **Hantaman Seismik** (`seismic_slam` · **Traktor Berat** `heavy_tractor` · `fire_wave` · `fire` · cd `1.9s` · dmg `0.38` · radius `14.5m`) — Gelombang guncangan api ganda dengan semburan bara & asap tebal.
17. [x] **Meriam Kapal** (`naval_cannon` · **Kapal Laut** `kapal_laut` · `fireball` · `fire` · cd `0.95s` · dmg `0.48` · radius `5.8m`) — Bola meriam api magma berat berdaya ledak tinggi dari haluan kapal.

## Senjata Pesawat & Udara (3/3)

18. [x] **Senapan Mesin Ganda** (`dual_mg` · **Pesawat Propeller** `prop_plane` · `fire_bolt` · `kinetic` · cd `0.18s` · dmg `0.18` · radius `2.5m`) — Rentetan peluru tracer api tajam dengan jejak bara & percikan ledakan.
19. [x] **Rudal Pencari Panas** (`heat_missile` · **Jet Ringan** `light_jet` · `inferno_rocket` · `fire` · cd `1.1s` · dmg `0.56` · radius `7.2m`) — Rudal berapi berjejak asap & ekor api panjang yang mengejar target.
20. [x] **Roket Udara Ganda** (`air_rocket` · **Helikopter** `helicopter` · `inferno_rocket` · `fire` · cd `0.75s` · dmg `0.42` · radius `6.0m`) — Tembakan roket api udara-ke-darat dengan ekor api & ledakan penuh.

## Senjata Karakter (9/9)

21. [x] **Meriam Laser Plasma** (`laser_beam` · **RoboCop Cyber** `robot_unit` · `fire_beam` · `laser` · cd `0.48s` · dmg `0.62` · radius `4.5m`) — Sinar laser api berlapis selubung api oranye-merah dengan ledakan api di titik kena.
22. [x] **Bazoka Blok** (`bazoka_blok` · **Karakter Roblox** `roblox_avatar` · `inferno_rocket` · `fire` · cd `0.72s` · dmg `0.72` · radius `8.8m`) — Roket bazoka api besar dengan semburan belakang, asap tebal, & ledakan dahsyat.
23. [x] **Palu Magma & Lava** (`lava_breath` · **Monster Raksasa** `monster_titan` · `fireball` · `fire` · cd `0.78s` · dmg `0.92` · radius `11.5m`) — Bola api magma raksasa berkerak vulkanik, ekor api besar, & gelombang api luas.
24. [x] **Pedang Katana** (`katana_slash` · **Ninja Katana** `ninja_unit` · `fire_slash` · `electric` · cd `0.42s` · dmg `0.95` · radius `5.8m`) — Tebasan bulan sabit katana api berlapis oranye-emas dengan ledakan api saat menghantam.
25. [x] **Palu Petir Super** (`citizen_blaster` · **Superhero Petir** `citizen` · `fire_bolt` · `electric` · cd `0.38s` · dmg `0.64` · radius `5.6m`) — Tembakan baut petir-api emas panas dengan jejak bara & gelombang kejut api.
26. [x] **Blaster Bintang Nova** (`star_nova_blaster` · **Satria Bintang** `satria_bintang` · `fire_bolt` · `electric` · cd `0.34s` · dmg `0.72` · radius `5.8m`) — Tembakan ganda baut plasma api emas super cepat & ledakan api penuh.
27. [x] **Bola Api Neraka** (`lantern_ember` · **Penjaga Lampion** `penjaga_lampion` · `fireball` · `fire` · cd `0.48s` · dmg `0.62` · radius `5.5m`) — Menggantikan bola lentera menjadi bola api neraka membara berekor panjang & ledakan hebat.
28. [x] **Tombak Aurora** (`aurora_lance` · **Penjelajah Aurora** `penjelajah_aurora` · `fire_harpoon` · `electric` · cd `0.38s` · dmg `0.68` · radius `4.8m`) — Tombak kristal api membara menghadap depan dengan jejak api & ledakan bara.
29. [x] **Bola Api Kembar** (`kitsune_orb` · **Kitsune Cahaya** `siluman_rubah` · `fireball` · `electric` · cd `0.35s` · dmg `0.64` · radius `5.2m`) — Menggantikan orb giok menjadi sepasang bola api kembar membara berekor api panjang.

## Senjata Khusus & Default (2/2)

30. [x] **Sniper Taktis** (`sniper_rail` · Mode Sniper · `fire_beam` · `laser` · cd `0.65s` · dmg `1.0` · radius `4.8m`) — Sinar sniper api jarak jauh berlapis lidah api & ledakan bara mematikan.
31. [x] **Meriam Bola Api** (`energy_bolt` · Fallback Default · `fireball` · `kinetic` · cd `0.65s` · dmg `0.25` · radius `3.0m`) — Menggantikan proyektil bola standar menjadi bola api bertekanan tinggi berekor bara.
