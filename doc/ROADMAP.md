# ROADMAP — Perbaikan 4 Bug Prioritas & Isolasi Audio/Kamera

> **Otoritas Arsitektur (`doc/goldenrules.md`):**
> - **Bagian 0 (Hukum Tertinggi):** 1 File = 1 Fungsi, Soft Cap `<= 150` baris, Hard Ceiling `<= 250` baris, Nano-Modular Plug & Play (*Everything is Plugin*), pemisahan keras `src/sim/` (pure TS + `node:test`) ↔ `src/engine/` (Three.js/Web Audio) ↔ `src/components/` (UI tipis).
> - **Bagian 1B:** *Exclusive Single-Active-Mode Lock* (1 Mode = 1 Pemilik) melalui `deactivateAllModesExcept()`.
> - **Bagian 2:** *Deny-by-Default JSON Mode Manifest* (`src/modes/<id>/manifest.json`) + 1 Resolver tunggal (`resolveActiveModeProfile`).
> - **Bagian 4:** 10 Golden Rules (audio via sub-bus & scoped timer, tidak hardcode `if (modeX)` tersebar, cleanup simetris enter/exit).

---

## Ringkasan Daftar Bug

| ID | Masalah | Area Utama | Status |
|---|---|---|---|
| **B1** | Pilih objek utama tidak selalu muncul di map & zoom fokus ke objek | `TourActorPicker`, `BattleHeroPicker`, `StudioPanelsHost`, `cameraAndCaptureApi` | `[x]` Selesai |
| **B2** | Suara kendaraan tidak sesuai/hilang — semua kendaraan di mode *Find It!* (`edu_quiz`) & mode lain | `edu_quiz/manifest.json` (+11 mode), `useModeSandboxSync`, `sfxLoader`, `sirensAndHorn`, `engineLoops` | `[x]` Selesai |
| **B3** | Plang tulisan `floworkos.com` dan `FLOW-ANIMATION` bisa roboh/jatuh saat ditabrak/diledakkan | `neon/layout`, `destructibleTriggers`, `worldPropCollision`, `projectileStep` | `[x]` Selesai |
| **B4** | Isolasi suara berdasarkan radius belum konsisten (ledakan, tabrakan, vokal, senjata & kendaraan di mode tempur) | `src/sim/spatialAudio.ts`, `sfxPlayback`, `combatSfx`, `worldFoley`, `sirensAndHorn`, `engine/viewport/*` | `[x]` Selesai |
| **B5** *(Temuan Audit)* | `prevPolicy` di `applyModeAudioPolicy()` ditimpa sebelum dibaca sehingga `clearChannelTimers()` tak pernah jalan saat transisi mode | `src/engine/audio/sandboxPolicy.ts` | `[x]` Selesai |

---

## B1 — Pilih Objek Utama: Muncul di Map & Zoom Fokus

### Gejala Awal
Saat pengguna memilih objek utama (karakter/kendaraan di dropdown **Objek Utama** atau **Pilih Karakter Utama**), objek tidak selalu muncul/terlihat di map dan kamera tidak selalu zoom fokus ke objek tersebut untuk memperlihatkan bentuk karakter/kendaraan yang dipilih.

### Diagnosis Akar Masalah (Dari Audit Kode)
1. **Race condition React state vs `focusObject()` (`setTimeout` tanpa retry & tanpa sync guard):**
   - `src/app/components/StudioPanelsHost.tsx:82-89` (`onSpellingUpdate` untuk `TourActorPicker`): hanya memanggil `window.setTimeout(..., 60)` sekali.
   - `src/app/hooks/useBattleSpawners.ts:85, 103, 115, 125` (`promoteOrSpawnHero`, `handleSelectBattleHero`, `handleSpawnBattleHero`, `handleResetBattleHeroRandom`): hanya satu `setTimeout` (`60ms` atau `120ms`).
   - `src/app/hooks/useSceneObjects.ts:30, 44-47` (`handleSetVehicleRole`, `handleSpawnAsset`): hanya satu `setTimeout` (`60ms`/`120ms`).
   - `src/engine/SimulatorViewport.tsx:46-48` menandai `objectsSyncRef.current.dirty = true` di dalam `useEffect`, sedangkan `src/engine/viewport/cameraAndCaptureApi.ts:33-36` melakukan `if (!entry) return;` secara diam-diam jika `rigMap.get(id)` belum terbentuk saat `setTimeout` meledak lebih dulu (misal saat map/model baru belum selesai commit di React).
2. **`TourActorPicker` tidak mendukung spawn objek baru dari katalog:**
   - `src/components/runPanel/TourActorPicker.tsx:13-66` hanya mendaftar objek yang sudah ada di `tourActors` (`p.objects` di map saat ini). Berbeda dengan `BattleHeroPicker` (`src/components/runPanel/SharedPickers.tsx:187-195`) yang menyediakan opsi `+ <Karakter Baru>`, `TourActorPicker` tidak bisa memunculkan objek yang belum ada di map.
3. **Pemilihan `tourActorId` tidak mempromosikan peran utama & tidak menjamin visibilitas:**
   - `src/app/components/StudioPanelsHost.tsx:82-89` tidak memanggil `applyVehicleRole(..., 'primary')` saat memilih `tourActorId` (sehingga ring seleksi/peran utama `trackTargetObj` bisa tetap menunjuk objek lama).
   - Tidak ada pemulihan `visible: true`, `brokenSet.delete(id)`, atau `sandboxHiddenIds.delete(id)` sebelum `focusObject(id)` sehingga objek yang sedang tersembunyi/rusak tidak terlihat walau kamera diarahkan ke posisinya.
4. **Hanya `useTerrainAndMaps.ts:77-89` yang punya pola `focusActorSoon()` dengan retry**, namun helper tersebut belum dipakai bersama oleh picker objek utama lainnya.

### Rencana Perbaikan (Nano-Modular)
- [x] Buat helper fokus terpusat (`src/app/hooks/focusActorHelper.ts`) dengan retry `setTimeout` + `requestAnimationFrame` yang menunggu hingga `rigMap` siap tanpa *race condition*.
- [x] Pastikan `focusObject(id)` di `src/engine/viewport/cameraAndCaptureApi.ts` memulihkan visibilitas (`sandboxHiddenIds`, `brokenSet`, `visible = true`) dan mengembalikan `boolean`.
- [x] Di `StudioPanelsHost.tsx` (saat `tourActorId` dipilih): terapkan `visible: true`, promosikan peran utama bila eligible (`applyVehicleRole`), lalu panggil `scheduleFocusObject`.
- [x] Tambahkan opsi spawn karakter/kendaraan/pesawat dari katalog di `TourActorPicker.tsx` (selaras dengan `BattleHeroPicker`).
- [x] Selaraskan `useBattleSpawners.ts` & `useSceneObjects.ts` memakai `scheduleFocusObject` + `visible: true`.

---

## B2 — Suara Kendaraan Sesuai Jenisnya & Ambulans Mati di Mode *Find It!* (`edu_quiz`)

### Gejala Awal
Saat memakai kendaraan tertentu — contohnya **Ambulans** — suara kendaraan/sirinenya harus sesuai dan berbunyi. Saat ini di mode **Find It!** (`edu_quiz`), ambulans tidak berbunyi sebagaimana mestinya.

### Diagnosis Akar Masalah (Triple Block Terverifikasi)
1. **Manifest `edu_quiz` menolak channel `siren` secara *deny-by-default*:**
   - `src/modes/defaults.json:21-32` menyetel `"siren": false` secara default.
   - `src/modes/edu_quiz/manifest.json:13-20` hanya menyalakan `engine`, `movementStep`, `eduQuiz`, `music`, `ui`, `allowTtsFallback` — **tidak menyalakan `"siren": true`** sehingga `sirenBus` dipaksa ke gain `0`.
2. **`eduCleanAudioMode` memblokir keras seluruh sirine di semua mode `category === 'edu'`:**
   - `src/app/hooks/useModeSandboxSync.ts:56` memanggil `audioEngine.setEduCleanAudioMode(profile.category === 'edu')`, yang otomatis `true` untuk `edu_quiz`.
   - `src/engine/audio/sirensAndHorn.ts:16` dan `107` langsung `return` jika `rt.eduCleanAudioMode === true` — **bahkan bila manifest nanti sudah menyalakan `"siren": true`!**
3. **Engine loop untuk kendaraan darurat sengaja mengecilkan synth & melepas file MP3:**
   - `src/entities/vehicles/ambulance/manifest.json:18-25` memiliki `"engine": null` dan `"siren": "sfx/siren.mp3"`.
   - `src/engine/audio/engineLoops.ts:94-95` & `143` melewati `realPool` (`!isEmergencySirenVehicle`) dan menurunkan volume synth mesin ke `0.35x` untuk kendaraan bersirine (`police_car`, `fire_truck`, `ambulance`) karena suara utamanya diasumsikan datang dari `tickMovingSiren`.
   - Akibat gabungan (1) + (2) + (3), saat ambulans bergerak di mode `edu_quiz`, sirine diblokir total dan suara mesin hanya synth pelan (`0.35x`), sehingga terasa error/tidak bunyi!
4. **Catatan kepatuhan `goldenrules.md` Bagian 2:**
   - `rt.eduCleanAudioMode` adalah flag *legacy* di luar manifest JSON yang menimpa kebijakan `ModeAudioPolicy` (`goldenrules.md:55` & `80`: *dilarang menambah if mode manual di luar resolver*). Seharusnya isolasi suara per-mode dikendalikan murni dari manifest JSON (`audio.siren`, `audio.worldSfx`, `audio.vocalReaction`, `audio.engine`).

### Rencana Perbaikan (Nano-Modular)
- [x] Nyalakan `"siren": true` di `src/modes/edu_quiz/manifest.json` dan 11 manifest mode kendaraan lainnya (`edu_spell`, `edu_az`, `edu_shapes`, `edu_colors`, `edu_traffic_light`, `edu_math_race`, `edu_compare_race`, `challenge_elim_race`, `challenge_obstacle`, `battle_auto`, `battle_manual`).
- [x] Nonaktifkan hard-block `eduCleanAudioMode` (`useModeSandboxSync.ts` + seluruh caller audio) sehingga sumber kebenaran tunggalnya adalah `ModeAudioPolicy` manifest JSON.
- [x] Paralelkan preload bundle audio entitas & senjata di `sfxLoader.ts` agar suara seluruh kendaraan siap sejak awal.
- [x] Pastikan `emergencyVehiclesStep.ts` memicu sirine & memakai attenuation jarak kamera (B4).

---

## B3 — Plang `floworkos.com` dan `FLOW-ANIMATION` Tidak Boleh Jatuh

### Gejala Awal
Plang neon branding **`floworkos.com`** (`neonPlanks.domainPlank`) dan **`FLOW-ANIMATION`** (`neonPlanks.ctaPlank`) masih bisa roboh/terlempar/hilang saat ditabrak kendaraan, karakter, proyektil, atau ledakan.

### Diagnosis Akar Masalah (Dari Audit Kode)
1. **`triggerWorldBillboardSmash()` tidak memiliki proteksi apa pun:**
   - `src/engine/viewport/destructibleTriggers.ts:89-107` langsung memasukkan `'domain'` atau `'cta'` ke `deps.worldBillboardSmash` tanpa pengecekan proteksi/immortality.
   - Bandingkan dengan `triggerAdBillboardSmash()` (`destructibleTriggers.ts:109-118`) yang sudah mengecek `shouldProtectAdBillboard(...)` (saat terlindungi hanya memicu efek getar/wobble + percikan ringan, tidak jatuh!).
2. **Tiga jalur pemicu kolisi/ledakan aktif menabrakkan plang neon:**
   - `src/engine/viewport/worldPropCollision.ts:59-83` (`collideActorWithWorldProps`): memanggil `deps.triggerWorldBillboardSmash(key, ...)` ketika karakter/Roblox atau kendaraan (`impactSpd > 2.0`) menabrak plang.
   - `src/engine/viewport/worldPropCollision.ts:175-190` (`blastWorldProps`): memanggil `deps.triggerWorldBillboardSmash(key, ...)` ketika ada ledakan dalam radius.
   - `src/engine/viewport/projectileStep.ts:131-142`: memanggil `deps.triggerWorldBillboardSmash(key, ...)` ketika proyektil mengenai OBB plang.
   - *(Catatan: `src/engine/neonPlanks.ts` menamai keduanya `neon_plank_floworkos` dan `neon_plank_cta`, jadi penguncian pada `'domain'` dan `'cta'` mencakup keduanya sekaligus.)*

### Rencana Perbaikan (Nano-Modular)
- [x] Jadikan plang branding `'domain'` & `'cta'` sebagai objek statis kebal jatuh (*indestructible anchor*) dengan `isProtectedBrandingPlank()` di `src/engine/neon/layout.ts` & `src/engine/neonPlanks.ts`:
  - Di `destructibleTriggers.ts`: `'domain'`/`'cta'` tidak pernah masuk `worldBillboardSmash` (hanya percikan ringan).
  - Di `worldPropCollision.ts`: kolisi solid tetap aktif tanpa menjatuhkan plang; `blastWorldProps` melewati keduanya.
  - Di `projectileStep.ts`: proyektil berhenti dengan percikan kuning tanpa merobohkan plang.
- [x] Tambah unit test `src/engine/neonPlanks.test.ts` untuk memastikan kedua plang selalu terlindungi.

---

## B4 — Isolasi Suara Berdasarkan Radius (Attenuation Jarak Realistis)

### Gejala Awal
Dalam mode tempur (dan mode bermain lainnya), suara ledakan, tembakan senjata, tabrakan, vokal, serta suara kendaraan/sirine belum seluruhnya mengecil seiring jarak dari kamera/pendengar — beberapa suara jauh masih terdengar penuh (`distanceScale: 1` atau tanpa parameter jarak sama sekali).

### Diagnosis Akar Masalah (Dari Audit Kode)
1. **Belum ada 1 helper matematika jarak terpusat (*Single Source of Truth*) di `src/sim/`:**
   - Saat ini masing-masing file menghitung rumus ad-hoc berbeda-beda: `1 - dist / 76` (projectileStep), `1 - dist / 66` (battleFireWeapon), `1 - camD / 100` (battleBarrelExplosion & battleAirstrikeStep), `1 - expDist / 90` (fireAndCrashFx).
   - Akibatnya ada banyak titik pemanggilan yang melewatkan kalkulasi jarak dan memutar suara pada volume penuh (`distanceScale: 1`).
2. **Daftar caller suara yang belum memakai attenuation jarak kamera:**
   - `playExplosion`:
     - `src/engine/viewport/projectileBlastDamage.ts:137` (`distanceScale: 1` meski bukan hero) & `193` (hardcoded `0.65`)
     - `src/engine/viewport/battleKoAndCover.ts:210` (hardcoded `0.65`)
     - `src/engine/viewport/battleBossTelegraphStep.ts:142` (hardcoded `0.9`)
     - `src/engine/viewport/runCollisionsStep.ts:96` (tanpa opsi jarak)
     - `src/engine/viewport/destructibleTriggers.ts:106` (hardcoded `1`)
     - `src/engine/viewport/manualFireWaterAndBeam.ts:136` (tanpa opsi jarak)
   - `playCrash` (tidak memiliki parameter `distanceScale` sama sekali di signature-nya!):
     - `src/engine/viewport/destructibleTriggers.ts:72, 86, 127, 144`
     - `src/engine/viewport/trafficCollisionsStep.ts:178` (tabrakan mobil AI di kejauhan berbunyi penuh!)
     - `src/engine/viewport/playerCollisionsSolid.ts:82`, `smashLaunchTrigger.ts:121`, `playerCollisionsCore.ts:72`
   - `playVocalReaction`:
     - `src/engine/viewport/battleBossTelegraphStep.ts:82, 100`, `battleKoAndCover.ts:85, 103, 105, 111`, `battleNinjaLeapStep.ts:185, 187`, `battleHookAndAuraStep.ts:139` (hardcoded `0.72–1.0` tanpa jarak)
   - `playWeaponFire`:
     - `src/engine/viewport/runWaypointStep.ts:174, 183` (tanpa opsi jarak)
   - **Suara kendaraan & sirine (`engineLoops.ts` & `emergencyVehiclesStep.ts`):**
     - `src/engine/viewport/emergencyVehiclesStep.ts:81` memanggil `tickMovingSiren(erole, clockElapsed, anyCrisis)` **tanpa posisi / jarak kamera**, sehingga sirine ambulans/polisi di ujung map berbunyi sama kerasnya dengan yang di sebelah kamera.
     - `src/engine/viewport/tickPostAndPresentStep.ts:66-79` memanggil `updateEngine(...)` tanpa faktor jarak kamera (di mode tempur / kamera drone / kamera orbit jauh, suara mesin kendaraan tetap penuh).
     - `src/engine/audio/sfxPlayback.ts:38` memaksa lantai gain minimum `Math.max(0.05, ...)` sehingga suara di ujung radius yang seharusnya memudar halus ke `0` justru tetap terdengar minimal `5%` sebelum terpotong mendadak!

### Rencana Perbaikan (Nano-Modular)
- [x] Buat modul murni `src/sim/spatialAudio.ts` + unit test `src/sim/spatialAudio.test.ts` (nol import `three`/DOM) dengan preset radius per kategori (`explosion`, `weapon`, `crash`, `siren`, `engine`, `vocal`, `impact`).
- [x] Perbarui lapisan audio (`src/engine/audio/`):
  - Hapus clamp lantai `0.05` keras pada `sfxPlayback.ts` (skip play jika `<= 0.012`).
  - Tambahkan `distanceScale` pada `playCrash`, `playImpact`, `tickMovingSiren`, dan `updateEngine`.
  - Hapus floor buatan `+0.1`/`+0.08` pada `combatSfx.ts`.
- [x] Sambungkan `computeSpatialGain(camera.position, pos, preset)` ke seluruh caller viewport (`projectileStep`, `projectileBlastDamage`, `battleBarrelExplosion`, `battleAirstrikeStep`, `battleBossTelegraphStep`, `battleFireWeapon`, `battleKoAndCover`, `battleNinjaLeapStep`, `destructibleTriggers`, `smashLaunchTrigger`, `trafficCollisionsStep`, `emergencyVehiclesStep`, `runCollisionsStep`, `runWaypointStep`, `fireAndCrashFx`, `tickPostAndPresentStep`).

---

## B5 *(Temuan Audit)* — Bug Transisi Policy di `sandboxPolicy.ts`

### Gejala & Akar Masalah
- Di `src/engine/audio/sandboxPolicy.ts:63-74`, `rt.activeAudioPolicy = policy` ditulis **sebelum** `const prevPolicy = rt.activeAudioPolicy;`.
- Akibatnya `prevPolicy` selalu identik dengan `policy`, sehingga `prevAllowed !== allowed` selalu `false` dan `clearChannelTimers(rt, ch)` tidak pernah dieksekusi saat berganti mode.

### Rencana Perbaikan
- [x] Simpan `const prevPolicy = rt.activeAudioPolicy;` **sebelum** memperbarui `rt.activeAudioPolicy = policy;` di `src/engine/audio/sandboxPolicy.ts`.

---

## Urutan Eksekusi yang Disarankan

1. **B3 (Plang Kebal Jatuh)** — paling kecil & aman, langsung mengunci proteksi branding `floworkos.com` dan `FLOW-ANIMATION`.
2. **B5 + B2 (`sandboxPolicy.ts` + Suara Kendaraan / Ambulans di *Find It!*)** — memperbaiki *single source of truth* `ModeAudioPolicy` sekaligus menghidupkan kembali sirine ambulans di `edu_quiz`.
3. **B4 (Isolasi Suara Berbasis Radius)** — membuat `src/sim/spatialAudio.ts` + unit test lalu menyambungkan ke seluruh caller audio tempur, kendaraan, sirine, dan tabrakan.
4. **B1 (Pilih Objek Utama Muncul & Zoom Fokus)** — menyatukan helper fokus anti-race-condition, dukungan spawn katalog di `TourActorPicker`, serta jaminan visibilitas objek yang dipilih.

---

## Checklist Verifikasi Akhir (Wajib)

- [ ] Semua file baru/diubah mematuhi batas `goldenrules.md` (`<= 150` baris soft cap, `<= 250` baris hard ceiling).
- [ ] Unit test `node:test` untuk `spatialAudio.ts`, `neonPlanks` / `worldColliders`, dan manifest `edu_quiz` lulus.
- [ ] `npm run build` (`compile_applet`) dan `npm run lint` (`lint_applet`) berjalan tanpa error baru (dan perhatikan jika ada pre-existing upstream lint errors).
- [ ] Uji manual / browser di: Editor (pilih objek utama → muncul & zoom), *Find It!* (`edu_quiz` dengan ambulans → sirine bunyi), tabrak/ledakkan plang `floworkos.com` & `FLOW-ANIMATION` (tetap berdiri), dan Mode Tempur (radius suara jauh mengecil).
