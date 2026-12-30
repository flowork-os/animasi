# Checklist Penyesuaian Sound Langkah & Gerak Objek (`FLOW-ANIMATION`)

> Semua **39 objek** sudah disesuaikan lewat profil khusus di `src/sim/movementSounds.ts`, mesin sintesis Web Audio di `src/engine/audio.ts` (ikut masuk ke rekaman video MP4/WebM melalui `masterGain → limiter → recordDest`), dan terhubung otomatis di `src/engine/SimulatorViewport.tsx` (mode Manual, Auto-Run/Waypoints, Eja/Spelling, Trailer Hitch, & Hewan).

---

## A. Kendaraan (`kendaraan`) — 20 Objek

[x] 1. `ambulance` (Ambulans) — Mesin van diesel ringan + sirene ambulans **hi-lo 2-tone** (620/860 Hz) otomatis berbunyi saat melaju aktif maupun krisis.
[x] 2. `police_car` (Mobil Polisi) — Mesin sedan patroli responsif + exhaust crackle + sirene polisi **yelp** cepat (680–1020 Hz) saat melaju/krisis.
[x] 3. `fire_truck` (Truk Pemadam) — Mesin diesel berat + turbo whine ringan + air-brake hiss + sirene/horn damkar dalam (460–710 Hz dual-tone) + semprotan air.
[x] 4. `sport_car` (Mobil Sport) — Mesin sport rev tinggi (74→218 Hz) + filter lebar + exhaust crackle saat ngebut.
[x] 5. `supercar_svj` (Aventador SVJ) — Raungan V12 harmonik tinggi (96→290 Hz, `subRatio: 1.5`) + high whine + exhaust crackle agresif.
[x] 6. `suv_g63` (G-Class 63 AMG) — V8 deep rumble dalam (48→132 Hz, saw+square, `Q: 2.4`) + exhaust crackle.
[x] 7. `suv_offroad` (Mobil Off-Road) — Mesin 4x4 (56→148 Hz) + tekstur noise ban tanah/kerikil kontinu.
[x] 8. `pickup_raptor` (F-150 Raptor R) — V8 pickup bertenaga (50→146 Hz) + dengung supercharger whine (260→740 Hz) + exhaust crackle.
[x] 9. `gank_motor` (Motor Gank) — Knalpot motor nyaring & cepat (114→318 Hz, saw+square) + crackle knalpot cepat.
[x] 10. `city_bus` (Bus Kota) — Mesin diesel bus besar (38→96 Hz) + desis **air-brake hiss** saat mengerem/berhenti.
[x] 11. `cargo_truck` (Truk Kargo) — Mesin truk diesel berat (42→106 Hz) + turbo whine + **air-brake hiss** saat berhenti.
[x] 12. `dump_truck` (Truk Dump) — Mesin diesel tambang super rendah (34→86 Hz) + **air-brake hiss** saat berhenti.
[x] 13. `monster_truck` (Truk Monster) — Raungan V8 monster dalam (30→102 Hz, `Q: 2.9`) + tekstur noise berat + exhaust crackle.
[x] 14. `cargo_trailer` (Trailer Kontainer) — Suara gelinding ban & metal **rattle** (`playTrailerRattle`) saat ditarik kendaraan.
[x] 15. `kapal_laut` (Kapal Laut) — Mesin kapal rendah (36→78 Hz) + deburan/cipratan ombak **boat_wake** berirama & noise spray laut.
[x] 16. `tank_mini` (Tank Mini) — Mesin tank ringan (48→118 Hz) + gemeretak rantai besi (**tracks**) cepat.
[x] 17. `tank_abrams` (M1A2 Abrams) — Suara **turbin gas** khas Abrams (whine 410→1090 Hz) + derak rantai besi berat (**tracks**).
[x] 18. `tank_leopard` (Leopard 2A7+) — Diesel V12 tank berat (38→98 Hz) + derak rantai besi berirama (**tracks**).
[x] 19. `tank_merkava` (Merkava Mk.4M) — Diesel depan super rendah (35→92 Hz) + denting rantai baja tebal (**tracks**).
[x] 20. `tank_t90` (T-90M Proryv) — Diesel turbo (40→102 Hz + whine 280→690 Hz) + derak rantai baja (**tracks**).

---

## B. Pesawat (`pesawat`) — 3 Objek

[x] 21. `helicopter` (Helikopter) — Frekuensi rendah + baling-baling **rotor** (*wop-wop*) ritmis + rotor wash noise.
[x] 22. `light_jet` (Jet Ringan) — Mesin jet tinggi (135→345 Hz) + desing turbin (520→1460 Hz) + *whoosh* udara kencang.
[x] 23. `prop_plane` (Pesawat Propeller) — Dengung baling-baling piston (68→172 Hz) + pulsa **chug** cepat (*brrr-putt*).

---

## C. Traktor (`tractor`) — 3 Objek

[x] 24. `farm_tractor` (Traktor Pertanian) — Diesel pertanian rendah (30→74 Hz) + pulsa **chug** berirama lambat-sedang.
[x] 25. `heavy_tractor` (Traktor Berat) — Diesel super berat (26→64 Hz) + pulsa **chug** dalam + dengung hidrolik tipis.
[x] 26. `farm_trailer` (Trailer Bak) — Suara gelinding ban & derit bak kayu hangat (`playTrailerRattle`) saat ditarik traktor.

---

## D. Karakter (`karakter`) — 9 Objek

[x] 27. `citizen` (Superhero Petir) — Langkah sepatu mantap (`boot_spark`) + percikan energi listrik halus saat bergerak.
[x] 28. `monster_titan` (Monster Raksasa) — Langkah kaki raksasa sub-bass (`giant_thoom`, 92→28 Hz) berat & lambat.
[x] 29. `ninja_unit` (Ninja Katana) — Langkah cepat & ringan (`ninja_tap`) + *whoosh* kain halus saat sprint.
[x] 30. `penjaga_lampion` (Penjaga Lampion) — Langkah lembut + denting lonceng lampion halus (`lantern_chime`, E6).
[x] 31. `penjelajah_aurora` (Penjelajah Aurora) — Langkah boot bertekstur salju + shimmer kristal dingin (`aurora_crystal`).
[x] 32. `roblox_avatar` (Karakter Roblox) — Langkah plastik/sneaker ikonik ritmis (`roblox_pop`).
[x] 33. `robot_unit` (RoboCop Cyber) — Langkah metalik + whirr servo hidrolik (`robot_servo`).
[x] 34. `satria_bintang` (Satria Bintang) — Langkah boot armor + kilau nada bintang (`star_armor`, G6).
[x] 35. `siluman_rubah` (Kitsune Cahaya) — Langkah gesit ringan + desir mistis halus (`kitsune_dash`).

---

## E. Hewan (`animal`) — 4 Objek

[x] 36. `cow` (Sapi) — Tambah langkah kuku berat di rumput/tanah (`cow_hoof`) sesuai ritme jalan + tetap ada `playAnimalVoice`.
[x] 37. `dog` (Anjing) — Tambah langkah cakar cepat ringan (`dog_paw`) sesuai ritme lari + tetap ada `playAnimalVoice`.
[x] 38. `horse` (Kuda) — Tambah derap kuku kuda ganda (*klo-tok*, `horse_gallop`) saat lari/trot + tetap ada `playAnimalVoice`.
[x] 39. `sheep` (Domba) — Tambah langkah kaki kecil lembut (`sheep_trot`) sesuai ritme gerak + tetap ada `playAnimalVoice`.

---

## Progres Keseluruhan

- **Total objek yang disesuaikan:** 39 objek (20 kendaraan, 3 pesawat, 3 traktor, 9 karakter, 4 hewan)
- **Sudah selesai (`[x]`):** 39 / 39
- **Belum selesai (`[ ]`):** 0 / 39
