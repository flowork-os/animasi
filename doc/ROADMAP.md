# ROADMAP — Razia Monolitik & Refactor Nano-Modular ("Everything is Plugin")

> **Otoritas Tertinggi:** Wajib mematuhi **`goldenrules.md` Bagian 0** (**1 File = 1 Fungsi, Soft Cap `<= 150` baris, Hard Ceiling `<= 250` baris, Plug & Play — "Everything is Plugin"**).
> **Aturan Eksekusi:** **Zero Monolith Growth** — dilarang menambah kode fitur baru ke file `>= 300` baris sebelum diekstrak menjadi plugin/modul kecil tersendiri.

---

## Ringkasan Hasil Razia Monolitik (Terverifikasi)

Total file non-test & non-generated yang diaudit di `src/` dan `scripts/`: **`452` file** (per update terakhir `npm run audit:monoliths`).

| Kategori | Ambang Baris | Jumlah File | Status |
|---|---|---|---|
| **P0 — Mega-Monoliths** | `>= 1.000` baris | **4 file** *(turun dari 5 → 6 → 7 → 9 → 11)* | Prioritas Kritis |
| **P1 — Heavy Monoliths** | `500 – 999` baris | **32 file** | Prioritas Tinggi |
| **P2 — Oversized Modules** | `300 – 499` baris | **19 file** (`18` di `src/` + `1` di `scripts/`) | Prioritas Menengah |
| **Total Pelanggaran (`>= 300`)** | `>= 300` baris | **55 file** *(turun dari 56 → 57 → 58 → 67 → 69)* | Target turun ke **`0` file** |

*(Catatan: `src/entities/registry.generated.ts` — `1.886` baris adalah file auto-generated, dikecualikan dari batas manual, namun tetap dipantau untuk opsi lazy dynamic import bila ukuran bundle membesar.)*

---

## Definition of Done (Wajib Per File yang Dipecah)

- [ ] Setiap file hasil pecahan punya **1 fungsi / 1 tanggung jawab** yang jelas.
- [ ] Ukuran file hasil pecahan **`<= 250` baris** (target ideal **`<= 150` baris**).
- [ ] Logika murni (`src/sim/`) bebas import `three`/DOM/React dan disertai unit test `node:test`.
- [ ] `tsc --noEmit` (`lint_applet`) dan `npm run build` (`compile_applet`) **0 error**.
- [ ] Perilaku runtime tetap identik (tidak ada regresi fitur, audio, reklame, kamera, maupun rekaman).
- [ ] Nol import menggantung dan nol duplikasi kode.

---

## Fase 0 — Guardrail & Audit Otomatis (Penjaga Hukum Tertinggi) — SELESAI

- [x] Buat `scripts/audit-monoliths.mjs` (`123` baris) untuk memindai seluruh file non-generated dan menampilkan daftar pelanggaran `>= 300` baris secara otomatis.
- [x] Tambahkan baseline *line-budget ratchet* (`scripts/monolith-baseline.json`) agar 68 file lama **tidak boleh bertambah panjang**, dan file baru otomatis ditolak jika melewati `250` baris.
- [x] Tambah perintah npm script `"audit:monoliths"` di `package.json`.

---

## Fase 1 (P0) — Pecah 5 Mega-Monolith Inti

### 1.1 `src/engine/SimulatorViewport.tsx` — **SELESAI (`14.030` → `83` baris shell | −13.947 baris / 99,4% | 97 nano-modul `<= 250` baris di `src/engine/viewport/`)**
Target: shell orkestrasi tipis (`<= 250` baris) yang memuat plugin-plugin engine berikut:
- [x] `viewport/types.ts` (`161`) — kontrak `SimulatorViewportHandle`, `SimulatorViewportProps`, `PAINT_COLORS`, `detectSoftwareWebGL`, `ParticleItem`
- [x] `viewport/skyAtmosphere.ts` (`142`) — cloud deck, radial glow, starfield (`starPoints`), bulan + halo, aurora & kunang-kunang
- [x] `viewport/vfxPools.ts` (`189`) — shockwave ring, fire lights, scorch decals, skidmarks, debris, brush ring, particle bursts, pelangi & gelembung sabun
- [x] `viewport/eduStageProps.ts` (`135`) — rig mata kartun (`eyeRigMap`), menara hitung & rig penyelamatan (winch)
- [x] `viewport/birthdayCakeRig.ts` (`119`) — kue ulang tahun 3D, topper dinamis, teks pita & 6 balon terbang
- [x] `viewport/mascotAndFireworks.ts` (`116`) — maskot rider melambai (`riderHead`, topi pesta) & pool kembang api 150 partikel
- [x] `viewport/battleArenaProps.ts` (`114`) — aura hero, air drop crate, 4 airstrike meteor, boss telegraph, ring derby & KOTH beacon
- [x] `viewport/perimeterTrees.ts` (`107`) — 96 pohon perimeter instanced (`borderTrunks`, `borderCrowns`, topple & regrow)
- [x] `viewport/selectionAndQuizRings.ts` (`107`) — tekstur bayangan kontak, ring seleksi/role & beacon kuis *Find It!*
- [x] `viewport/weatherAndNeonSetup.ts` (`73`) — pool partikel cuaca, lampu panggung neon & init `neonPlanks`
- [x] `viewport/eduStrategicTargets.ts` (`143`) — pengurutan target edukasi (`spell`, `az`, `shapes`, `quiz`) untuk reklame
- [x] `viewport/eduStrategicContext.ts` (`178`) — builder konteks strategis & signature mode edu untuk reklame
- [x] `viewport/waypointTexture.ts` (`49`) — cache tekstur badge angka waypoint (`1, 2, 3...`)
- [x] `viewport/recordOverlayHost.ts` (`113`) — watermark branding & kompositor overlay rekaman kanvas
- [x] `viewport/trackBuilder.ts` (`83`) — builder jalur waypoint, node start & sprite angka
- [x] `viewport/visualSync.ts` (`108`) — sinkron pencahayaan, langit, kabut & emissive lampu jalan
- [x] `viewport/terrainSync.ts` (`203`) — sinkron geometri terrain, warna vertex, air/lava bioma, custom map & grounding plang neon
- [x] `viewport/objectSync.ts` (`223`) — sinkron rig objek, bayangan kontak, ring seleksi & aktor utama
- [x] `viewport/keyboardController.ts` (`86`) — handler keyboard global, lompat spasi & pembersihan input
- [x] `viewport/pointerController.ts` (`238`) — raycast pointer, snap waypoint, brush sculpt/paint terrain & drag objek
- [x] `viewport/recordingController.ts` (`229`) — kompositor offscreen cover-crop & siklus `MediaRecorder`
- [x] `viewport/vehicleInteraction.ts` (`204`) — ganti kendaraan aktif, naik/turun (`F`), hitch trailer & repair (`R`)
- [x] `viewport/cameraAndCaptureApi.ts` (`168`) — fokus objek, reset kamera, thumbnail, ekspor PNG & snap ke tanah
- [x] `viewport/spellingLaneProps.ts` (`171`) — jalur energi, chevron, orb pelangi, gerbang cincin emas & balok huruf 3D
- [x] `viewport/spellingLaneBuilder.ts` (`180`) — clear/rebuild koridor Eja Kata, dorong rintangan & snap kamera
- [x] `viewport/worldResetApi.ts` (`214`) — reset objek rusak/terbang & reset status seluruh kendaraan
- [x] `viewport/adBillboardsSync.ts` (`159`) — clear, reset pose & sinkronisasi placement reklame bisnis
- [x] `viewport/destructibleTriggers.ts` (`189`) — trigger roboh pohon/perimeter, smash billboard/prop studio & kawah terrain
- [x] `viewport/worldPropCollision.ts` (`222`) — kolisi solid & ledakan area terhadap pohon perimeter, billboard & prop studio
- [x] `viewport/smashLaunchTrigger.ts` (`129`) — peluncuran terbang objek hancur & suara/event edukasi (huruf/angka/bentuk/kuis)
- [x] `viewport/playgroundTriggers.ts` (`195`) — color tunnel, sorting garage, domino chain, trampolin, swing gate & jembatan goyang
- [x] `viewport/fireAndCrashFx.ts` (`162`) — kerusakan api kendaraan, ledakan, scorch, shockwave, slow-mo & puing tabrakan
- [x] `viewport/smashedPropsStep.ts` (`239`) — animasi bola fisika, puing terbang, pohon tumbang/tumbuh, billboard & prop studio
- [x] `viewport/adProofOfPlayStep.ts` (`101`) — sampler visibilitas *Proof of Play* IAB/MRC (4Hz)
- [x] `viewport/frameOverlaysStep.ts` (`165`) — replay ghost layer, partikel konfeti, gelembung sabun, pelangi & beacon kuis
- [x] `viewport/ambientSkyAndRolesStep.ts` (`92`) — ombak laut, drift awan, bintang, aurora, kunang-kunang & ring role editor
- [x] `viewport/playgroundPhysicsStep.ts` (`240`) — lompat aktor, jembatan goyang, swing gate, trampolin, car wash, paint booth & domino chain
- [x] `viewport/vehicleDamageAndPoolsStep.ts` (`189`) — knockback flip, api/asap/respawn kendaraan, shockwave, scorch/skid/debris pool, `realisticVfx` & `weaponFx`
- [x] `viewport/cartoonEyesAndSquashStep.ts` (`70`) — kedipan/gaze mata kartun `#22` & spring squash-and-stretch
- [x] `viewport/eduStagesStep.ts` (`150`) — menara hitung physics drop `#24` (1→20) & mini-story penyelamatan 3 babak `#26`
- [x] `viewport/guessSoundStageStep.ts` (`172`) — runtime panggung Tebak Suara 3 gerbang, auto-director kamera & push HUD throttled
- [x] `viewport/birthdayAndMascotStep.ts` (`129`) — kue ultah 3 tingkat `#33`, balon terbang, maskot rider melambai & kembang api
- [x] `viewport/weatherAndNeonStep.ts` (`133`) — cuaca instan/auto-salju `#30`, plang neon, partikel jatuh & petir dinamis
- [x] `viewport/ambientObjectsStep.ts` (`247`) — balon udara, baling-baling/kapal, hewan, pohon/lampu/barrier/ring gate/lilin & bone rig natural hero
- [x] `viewport/playCameraStep.ts` (`191`) — kamera mode Play (booth zoom, follow, cinematic, top + fog boost, cockpit hide/restore) & orbit editor
- [x] `viewport/adZoomStep.ts` (`119`) — director zoom billboard sponsor & blending FOV/posisi kamera
- [x] `viewport/projectileBlastDamage.ts` (`235`) — damage ledakan area (tempur, chain barrel, cover, kendaraan, pohon, bola & knockback)
- [x] `viewport/projectileStep.ts` (`212`) — simulasi proyektil balistik/homing, trail api/asap, kolisi objek/prop & kawah ledakan
- [x] `viewport/paintTunnelStep.ts` (`189`) — siklus 4 fase bilik cat semprot (driving → washing → exiting → showcase) & rotasi warna otomatis
- [x] `viewport/mudAndCarWashStep.ts` (`212`) — akumulasi lumpur & siklus 3 tahap car wash otomatis (sabun → bilas → bersih/padam)
- [x] `viewport/emergencyVehiclesStep.ts` (`197`) — sirene darurat, lampu otomatis non-player, water cannon pemadam & healing ambulans
- [x] `viewport/trafficMoveStep.ts` (`224`) — traffic otonom kendaraan, dispatch darurat, hindar koridor eja, suspensi & putaran roda
- [x] `viewport/trafficCollisionsStep.ts` (`192`) — kolisi traffic ke properti dunia/pohon/bola & tabrakan all-pairs antar kendaraan
- [x] `viewport/livingWorldRoamStep.ts` (`134`) — jelajah otonom hewan & karakter beserta animasi anggota tubuh
- [x] `viewport/antiStuckAndDayNightStep.ts` (`69`) — auto-respawn anti-stuck & siklus pencahayaan siang-malam otomatis
- [x] `viewport/trailerAndPromptsStep.ts` (`111`) — kinematika gandengan trailer & prompt interaksi naik/turun/hitch
- [x] `viewport/hudTelemetryStep.ts` (`91`) — pembangun payload telemetri HUD throttled (~10Hz)
- [x] `viewport/battleHookAndAuraStep.ts` (`153`) — ledakan pembuka `#50`, aura skin hero `#49` & air drop parasut `#45`
- [x] `viewport/battleAirstrikeStep.ts` (`152`) — barrage meteor/airstrike `#46`, ring peringatan, kawah & KO tempur
- [x] `viewport/robloxWalkPoseStep.ts` (`250`) — animasi rig natural, scarf/cape & koreografi lompat-tebas udara Ninja
- [x] `viewport/spellingRunnerPose.ts` (`173`) — pose pelari Eja Kata, kemiringan terrain, roda & jejak debu
- [x] `viewport/spellingTrackStep.ts` (`233`) — lintasan Eja Kata, balok terbang, selebrasi kembang api & HUD
- [x] `viewport/quizAutoSeekStep.ts` (`189`) — pelacak otomatis kuis *Find It!* menuju target yang disorot
- [x] `viewport/runWaypointStep.ts` (`225`) — laju waypoint otonom, wiggle booth cuci & tembak otomatis hero
- [x] `viewport/runCollisionsStep.ts` (`193`) — kolisi mode RUN terhadap gate, playground, pohon, bola, hewan & properti
- [x] `viewport/battleBossTelegraphStep.ts` (`173`) — boss summon mini `<50% HP` & pola telegraph slam/lane
- [x] `viewport/battleDerbyAndDuelStep.ts` (`190`) — ring listrik menyusut Demolition Derby & parry clash duel melee
- [x] `viewport/battleKothStep.ts` (`106`) — zona rebutan *King of the Hill* (KOTH) & rotasi anchor
- [x] `viewport/playerCharacterStep.ts` (`190`) — gerak karakter manual, lompat-tebas udara Ninja, lompat tanah & animasi anggota tubuh
- [x] `viewport/playerVehiclePoseStep.ts` (`179`) — suspensi pesawat/perahu/kendaraan, putaran roda, steer pivot, lampu/sein/hazard, jejak ban & kandidat audio
- [x] `viewport/playerCollisionsCore.ts` (`235`) — kolisi manual gerbang cincin, lorong warna/garasi, playground, pohon, destructible, bola & karakter/hewan
- [x] `viewport/playerCollisionsSolid.ts` (`122`) — pantulan/penyok/api kendaraan-kendaraan, tinju kendaraan Roblox & hancur/mental rintangan solid
- [x] `viewport/battleKoAndCover.ts` (`216`) — kill feed, streak, ragdoll launch, callout KO, evolusi hero, counter boss/monster/gank & damage cover arena
- [x] `viewport/battleBarrelExplosion.ts` (`101`) — ledakan barel berantai & damage area terhadap cover, kendaraan dan petarung
- [x] `viewport/manualFireSniper.ts` (`161`) — tembakan manual sniper scope, auto-aim target terkunci & damage/KO kendaraan/petarung
- [x] `viewport/manualFireWaterAndBeam.ts` (`184`) — semprotan air pemadam manual, gelombang radial/heal & sinar laser/beam
- [x] `viewport/manualFireCore.ts` (`177`) — dispatcher tembakan manual `fireActiveWeapon`, muzzle VFX, lompat-tebas Ninja & proyektil/homing
- [x] `viewport/battleFireWeapon.ts` (`232`) — tembakan AI tempur (muzzle FX, SFX, beam, melee_slash, radial_wave, water_stream & evo burst)
- [x] `viewport/battleNinjaLeapStep.ts` (`208`) — inisiasi lompat-dash Ninja, homing udara, plunge X-cross slam & debu pendaratan
- [x] `viewport/battleCombatantPoseStep.ts` (`155`) — pose tempur Roblox/monster/pesawat/kapal/gank/kendaraan, sinkron `dynMap` & pemicu cooldown tembak
- [x] `viewport/battleHudStep.ts` (`225`) — blip minimap radar, ghost HP, kill feed, streak, HUD senjata, event badge & emit HUD throttled
- [x] `viewport/battleSessionReset.ts` (`192`) — reset sesi mulai/berhenti pertempuran, sembunyikan mesh arena & pulihkan state hero
- [x] `viewport/battleZoneAndDirector.ts` (`167`) — seleksi hero tempur, auto-eject kendaraan saat KO, perubahan wave, Auto-Director & teleport zona
- [x] `viewport/battleCombatantSetup.ts` (`235`) — koleksi kandidat target, ragdoll/respawn/retarget/gerak per agen & repulsi + grounding
- [x] `viewport/battleCameraStep.ts` (`189`) — kamera tempur (sniper hide/lock/FOV, closeup KO, 9:16 Shorts, top/follow/wide drone & laser sight)
- [x] `viewport/liveAndSpellingCameraStep.ts` (`168`) — kamera otomatis mode Eja Kata & kamera Live Director sinematik
- [x] `viewport/viewportSceneSetup.ts` (`197`) — setup WebGLRenderer, scene, PMREM, kamera, OrbitControls, cahaya, terrain, air, sky, VFX, panggung edu/ultah/tebak suara, billboard & arena tempur
- [x] `viewport/viewportState.ts` (`238`) — container state runtime terpusat (`createViewportState`)
- [x] `viewport/viewportHelpers.ts` (`242`) — helper grounding, ad billboard, rig natural, restore visibilitas, eja kata & sync terrain/visual/objek/track
- [x] `viewport/viewportApiFactory.ts` (`180`) — builder API imperatif `SimulatorViewportHandle` (kamera, capture, reset, repair, senjata, kendaraan, rekaman video & layer)
- [x] `viewport/tickModeAndSync.ts` (`223`) — sandbox resolver, cleanup transisi mode, isolasi mover latar, sync eco/terrain/visual/objek, triggers & auto-reset
- [x] `viewport/tickEduAndTraffic.ts` (`239`) — animasi Roblox, eja kata, kuis, run waypoint/kolisi, fire/debris, langit/role, traffic & living world
- [x] `viewport/tickBattleStep.ts` (`245`) — orkestrasi penuh mode tempur (reset start/stop, hero/zona, KO/cover/barrel, agen, leap, aura/airdrop, airstrike, boss telegraph, derby/duel, KOTH & HUD)
- [x] `viewport/tickPlayerControlStep.ts` (`179`) — anti-stuck/siang-malam & kontrol manual Play (pesawat, karakter, kendaraan, lompat/wake, lampu/fx, kolisi & trailer)
- [x] `viewport/tickCameraAndWorldStep.ts` (`227`) — kamera director/battle/eja/live/play, ad zoom, prop hancur, PoP sampler, playground, kerusakan/pools, proyektil, darurat, paint/wash & dents/shake
- [x] `viewport/tickPostAndPresentStep.ts` (`144`) — overlay, mata kartun/squash, panggung edu, tebak suara, arbiter audio mesin, kue ultah/kembang api, cuaca/neon, render, blit rekaman & telemetri HUD
- [x] `viewport/mountViewportEngine.ts` (`160`) — lifecycle mount engine, binding controller, loop `afterDraw(tick)`, `ResizeObserver` & disposal penuh

### 1.2 `src/App.tsx` — **SELESAI (`5.730` → `220` baris shell + 33 modul `<= 238` baris di `src/app/`)**
Target: root tipis (`<= 250` baris) dengan state/handler dipecah ke hook, helper & host komponen:
- [x] `defaults.ts` (`226`), `storageLoaders.ts` (`120`), `defaults.test.ts` (`55`), `battleLaunchHelper.ts` (`238`), `battleCoverHelper.ts` (`33`) — default, loader `localStorage`, helper launch & cover battle murni + unit test
- [x] `hooks/useStudioState.ts` (`117`), `hooks/useStudioDeactivate.ts` (`56`), `hooks/useModeSandboxSync.ts` (`80`) — state inti studio, kunci tunggal `deactivateAllModesExcept()`, sinkron sandbox audio
- [x] `hooks/useSceneLibrary.ts` (`134`), `hooks/useSceneObjects.ts` (`107`), `hooks/useTerrainAndMaps.ts` (`147`) — library/import, transform objek & manajemen terrain/peta
- [x] `hooks/useEduPopupsAndQuiz.ts` (`126`), `hooks/useQuizMode.ts` (`117`), `hooks/useColorTunnel.ts` (`122`), `hooks/useGuessSound.ts` (`81`) — handler Eja Kata, Kuis, Color Tunnel & Tebak Suara
- [x] `hooks/useBattleSpawners.ts` (`221`), `hooks/useBattleSession.ts` (`205`), `hooks/useChallengeModes.ts` (`185`) — spawn, start/stop battle, batch Shorts & mode tantangan
- [x] `hooks/useDirectorAndBatch.ts` (`233`), `hooks/useStudioExtras.ts` (`104`), `hooks/useThemeAndPlugins.ts` (`107`), `hooks/useMusicController.ts` (`220`), `hooks/useMusicRescan.ts` (`86`), `hooks/useLiveOperator.ts` (`198`), `hooks/useVideoClipsAndRecording.ts` (`206`) — director, tema/plugin, musik/SFX, live operator & perekaman video
- [x] `components/StudioMusicAudio.tsx` (`70`), `components/StudioViewportSection.tsx` (`141`), `components/StudioViewportTypes.ts` (`110`), `components/BattleViewportOverlays.tsx` (`69`), `components/StudioOverlays.tsx` (`202`), `components/StudioPanelsHost.tsx` (`131`), `components/StudioPanelsTypes.ts` (`91`), `components/StudioModalsHost.tsx` (`95`), `components/StudioModalsTypes.ts` (`82`) — host audio, viewport, overlay, panel & modal terisolasi

### 1.3 `src/engine/audio.ts` — **SELESAI (`4.365` → `246` baris facade + 24 nano-modul `<= 247` baris di `src/engine/audio/`)**
Target: facade tipis `StudioAudioEngine` (`<= 250` baris) yang merakit sub-plugin audio:
- [x] `runtime.ts` (`223`), `helpers.ts` (`208`), `buildAudioGraph.ts` (`172`), `contextLifecycle.ts` (`190`), `recordingTap.ts` (`132`) — state runtime, graph mastering, lifecycle & MediaRecorder tap
- [x] `sandboxAndGains.ts` (`214`), `sandboxPolicy.ts` (`137`), `dspPrimitives.ts` (`179`) — sub-bus isolasi sandbox, ducking, limiter, drive curve, echo & chime
- [x] `musicPlayer.ts` (`198`) — buffer musik latar WebAudio & binding `<audio>`
- [x] `sfxLoader.ts` (`143`), `sfxPlayback.ts` (`232`) — preload manifest SFX, entity/weapon bundle & pemutar anti-repeat
- [x] `vehiclePulse.ts` (`116`), `engineLoops.ts` (`221`), `steps.ts` (`97`), `sirensAndHorn.ts` (`181`) — loop mesin real MP3/synth, trailer rattle, langkah kaki, sirene & klakson
- [x] `worldFoley.ts` (`198`), `weatherAndCrash.ts` (`127`), `vocalReactions.ts` (`171`), `combatSfx.ts` (`235`) — foley dunia, tabrakan/cuaca, reaksi vokal, ledakan & senjata
- [x] `eduSpeech.ts` (`247`), `eduVoices.ts` (`171`), `eduAnnouncements.ts` (`105`), `eduChimes.ts` (`245`), `guessSound.ts` (`227`) — voice cue, stitching audio, TTS fallback, chimes, & Tebak Suara

### 1.4 `src/sim/adBillboards.ts` — **SELESAI (`1.967` → `98` baris barrel + 12 nano-modul `<= 243` baris)**
Target: barrel export tipis + sub-modul murni (`src/sim/adBillboards/`):
- [x] `types.ts` (`178` baris) — tipe & interface murni
- [x] `constants.ts` (`125` baris) — konstanta, `AD_STYLE_DIMS`, default config
- [x] `normalize.ts` (`192` baris) — RNG, sanitasi, proteksi, import/export JSON
- [x] `mediaFit.ts` (`121` baris) — fit media, UV cover/contain, collider
- [x] `pool.ts` (`139` baris) — expand, interleave, branding zone & spacing psikologi
- [x] `placementHelpers.ts` (`230` baris) — anchor sisi, wash station, arch & Shorts gate/decal
- [x] `quizSelection.ts` (`103` baris) — urutan & siklus Find It! (`quiz`)
- [x] `eduModeRules.ts` (`216` baris) — aturan eksak 5 mode edu (`spell`, `az`, `shapes`, `colors`, `quiz`)
- [x] `eduFallbackRoutes.ts` (`191` baris) — route/seek-corridor fallback & `computeEduStrategicPlacements`
- [x] `washAndSlots.ts` (`243` baris) — stasiun cuci, `adSlots.json` & ring fallback permukaan
- [x] `scatterPlacement.ts` (`159` baris) — dispatcher `computeAdBillboardPlacements` & ring/cluster/random
- [x] `smashPhysics.ts` (`127` baris) — fisika roboh/topple billboard

### 1.5 `src/sim/battle.ts` — **SELESAI (`1.487` → `142` baris barrel + 11 nano-modul `<= 232` baris)**
Target: barrel export tipis + sub-modul murni (`src/sim/battle/`):
- [x] `types.ts` (`232` baris) — seluruh tipe & interface tempur
- [x] `constants.ts` (`135` baris) — konstanta, `DEFAULT_HERO_USERNAME`, default centang penuh
- [x] `predicates.ts` (`73` baris) — klasifikasi entitas tempur & hero
- [x] `ninjaLeap.ts` (`104` baris) — combo & kinematika lompat-tebas Ninja
- [x] `zones.ts` (`141` baris) — zona arena, hash, patroli & sebaran spawn
- [x] `targeting.ts` (`183` baris) — pemilih target, bidik sniper & kamera fokus Shorts
- [x] `movementAi.ts` (`129` baris) — AI gerak (`chase`, `roam_fire`, `retreat_fire`) & pitch proyektil
- [x] `combat.ts` (`170` baris) — damage, wave, cover, chain blast, ragdoll & summon boss
- [x] `director.ts` (`112` baris) — state machine Auto-Director
- [x] `shortsAndEvents.ts` (`141` baris) — skin hero, one-click/batch Shorts, chase, airdrop & airstrike
- [x] `helpers.ts` (`62` baris) — sanitasi username, total kill & utilitas durasi rekaman

---

## Fase 2 (P0) — Pecah 6 Mega-Monolith Lainnya (`>= 1.000` baris)

- [ ] `src/components/AdBillboardsModal.tsx` — **1.215 baris | 1 exp | 53,2 KB** (pecah per tab: daftar iklan, slot peta, surface mode, preview & export)
- [x] `src/sim/movementSounds.ts` — **SELESAI (`1.203` → `24` baris barrel + 8 nano-modul `<= 197` baris di `src/sim/movementSounds/`)**
- [ ] `src/components/RunPanel.tsx` — **1.199 baris | 7 exp | 47 KB** (pecah per section: mode selector, edu quick launch, live controls, recorder)
- [ ] `src/components/EditorDock.tsx` — **1.119 baris | 1 exp | 51,2 KB** (pecah per dock tab: entity/vehicle/prop/map/lighting/tools)
- [ ] `src/components/BattlePanel.tsx` — **1.107 baris | 6 exp | 48,6 KB** (pecah per section: hero/player, wave & advanced checks, skins/batch Shorts)
- [x] `src/engine/recordOverlays.ts` — **SELESAI (`1.021` → `46` baris orkestrator + 8 nano-modul `<= 168` baris di `src/engine/recordOverlays/`)**

---

## Fase 3 (P1) — Pecah 32 Heavy Monoliths (`500 – 999` baris)

### UI Components (7 file)
- [ ] `src/components/ProStudioModal.tsx` (996)
- [ ] `src/components/Modals.tsx` (690)
- [ ] `src/components/BattleGameHud.tsx` (660)
- [ ] `src/components/DriveHUD.tsx` (637)
- [ ] `src/components/ColorTunnelPanel.tsx` (602)
- [ ] `src/components/SpellingPanel.tsx` (565)
- [ ] `src/components/ThumbnailStudioModal.tsx` (555)

### Engine 3D, VFX & Props (8 file)
- [ ] `src/engine/realisticTankParts.ts` (900)
- [ ] `src/engine/neonPlanks.ts` (882)
- [ ] `src/engine/weaponFx.ts` (878)
- [ ] `src/engine/adBillboards3d.ts` (850)
- [ ] `src/engine/realisticFx.ts` (702)
- [ ] `src/engine/realisticCarParts.ts` (678)
- [ ] `src/engine/guessSound3d.ts` (612)
- [ ] `src/props/facilities/foam_car_wash/model.ts` (516)

### Pure Simulation Logic & Maps Shared (17 file — total P1 tepat **32 file**)
- [ ] `src/sim/colorTunnel.ts` (855)
- [ ] `src/sim/edu.ts` (772)
- [ ] `src/sim/youtubeStudio.ts` (746)
- [ ] `src/maps/shared.ts` (740)
- [ ] `src/sim/studioPro.ts` (733)
- [ ] `src/sim/eduModes/guessSound.ts` (709)
- [ ] `src/sim/spelling.ts` (699)
- [ ] `src/sim/battleVoices.ts` (666)
- [ ] `src/sim/pluggable.ts` (660)
- [ ] `src/sim/physics.ts` (653)
- [ ] `src/sim/eduAutoDirector.ts` (637)
- [ ] `src/sim/eduVoiceCatalog.ts` (585)
- [ ] `src/sim/traffic.ts` (572)
- [ ] `src/sim/adPlatform.ts` (565)
- [ ] `src/sim/livingWorld.ts` (562)
- [ ] `src/sim/modeSandbox.ts` (520)
- [ ] `src/sim/actorModes.ts` (507)

---

## Fase 4 (P2) — Pecah 26 Oversized Modules (`300 – 499` baris)

### `src/` (22 file)
- [ ] `src/sim/naturalMotion.ts` (499)
- [ ] `src/sim/battleV4.ts` (490)
- [ ] `src/components/InspectorPanel.tsx` (487)
- [ ] `src/sim/vehicleDynamics.ts` (480)
- [ ] `src/components/LiveStudioModal.tsx` (474)
- [ ] `src/sim/types.ts` (465)
- [ ] `src/engine/environmentParts.ts` (453)
- [ ] `src/props/facilities/color_tunnel/model.ts` (450)
- [ ] `src/sim/challengeModes.ts` (445)
- [ ] `src/components/ImportWizardModal.tsx` (428)
- [ ] `src/entities/characters/satria_bintang/model.ts` (381)
- [ ] `src/entities/characters/penjaga_lampion/model.ts` (359)
- [x] `src/sim/battleHud.ts` — **SELESAI (`352` → `30` baris barrel + 3 nano-modul `<= 128` baris di `src/sim/battleHud/`)**
- [ ] `src/engine/modelLoader.ts` (350)
- [ ] `src/entities/vehicles/supercar_svj/model.ts` (335)
- [x] `src/sim/worldColliders.ts` — **SELESAI (`331` → `20` baris barrel + 2 nano-modul `<= 214` baris di `src/sim/worldColliders/`)**
- [ ] `src/components/GuessSoundHud.tsx` (329)
- [x] `src/weapons/types.ts` — **SELESAI (`326` → `111` baris saat restorasi tipe senjata)**
- [ ] `src/objects/shared.ts` (320)
- [ ] `src/entities/vehicles/pickup_raptor/model.ts` (309)
- [x] `src/sim/eduPhaseMachine.ts` — **SELESAI (`306` → `20` baris barrel + 2 nano-modul `<= 209` baris di `src/sim/eduPhaseMachine/`)**
- [ ] `src/entities/vehicles/suv_g63/model.ts` (303)

### `scripts/` (1 file tersisa dari 4)
- [ ] `scripts/generate-sfx-ai.mjs` (421)
- [x] `scripts/sync-entities.mjs` — **SELESAI (`379` → `114` baris orkestrator + 2 nano-modul `<= 159` baris di `scripts/sync-entities/`)**
- [x] `scripts/sync-weapons.mjs` — **SELESAI (`332` → `112` baris orkestrator + 2 nano-modul `<= 152` baris di `scripts/sync-weapons/`)**
- [x] `scripts/desktop-server.mjs` — **SELESAI (`324` → `119` baris orkestrator + 2 nano-modul `<= 113` baris di `scripts/desktop-server/`)**

---

## Fase 5 (P3) — Zero Legacy & 100% "Everything is Plugin"

### Pindahkan 4 Grup Prop Hardcoded ke `src/props/`
- [ ] `ad_billboard` (keluar dari logic/engine hardcoded → plugin prop mandiri)
- [ ] `branding_sign` (ekstrak dari `src/engine/neonPlanks.ts` → plugin prop mandiri)
- [ ] `mystery_garage` (ekstrak dari `src/engine/guessSound3d.ts` → plugin prop mandiri)
- [ ] `perimeter_tree` (ekstrak ke plugin prop mandiri)

### Pensiunkan Manifest Ganda Legacy
- [ ] Migrasikan seluruh pembaca `src/sim/modeManifests.json` (`496` baris) ke `MODE_FOLDER_MANIFESTS` (`src/modes/<id>/manifest.json` — 24 folder terisolasi) lalu hapus duplikat legacy.

### Bangun 4 Mode Edukasi Terjadwal sebagai Plugin Murni (`1 File = 1 Fungsi`)
- [ ] `edu_traffic_light` (*Lampu Merah, Lampu Hijau*) — `status: "planned"`
- [ ] `edu_math_race` — `status: "planned"`
- [ ] `edu_compare_race` — `status: "planned"`
- [ ] `edu_habitat_sort` — `status: "planned"`

---

## Urutan Eksekusi yang Disarankan

1. **Fase 0** (`audit-monoliths.mjs` + ratchet baseline) — kunci agar nol file baru melewati 250 baris.
2. **Fase 1.4 & 1.5** (`adBillboards.ts` & `battle.ts`) — risiko rendah, unit test sudah siap, langsung melatih pola nano-modular.
3. **Fase 1.3** (`audio.ts`) — pisah sub-bus, SFX, engine loop, edu voice & guess sound.
4. **Fase 1.2** (`App.tsx`) — ekstraksi hook/controller & modal registry.
5. **Fase 1.1** (`SimulatorViewport.tsx`) — ekstraksi bertahap per subsystem sambil menjaga build & browser tetap hijau.
6. **Fase 2 → Fase 3 → Fase 4 → Fase 5** — tuntaskan hingga **`0` file non-generated `>= 300` baris** dan 100% *Everything is Plugin*.
