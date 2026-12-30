# GOLDEN RULES — FLOW-ANIMATION (Hukum Tertinggi: Nano-Modular "Everything is Plugin" & Mode Sandbox)

> Dokumen ini adalah **konstitusi arsitektur wajib** setiap kali membuat, mengubah, memecah, atau merapikan kode di **FLOW-ANIMATION** (Edukasi Otomatis, Battle, Playground, Live, Simulasi Bebas, Audio, UI, 3D, maupun Script).
> **Hirarki Otoritas (dari tertinggi ke terendah):**
> 1. **Bagian 0 — Hukum Tertinggi (Otoritas Tertinggi): 1 File = 1 Fungsi, Nano-Modular, Plug & Play ("Everything is Plugin")**
> 2. **Bagian 1B — Exclusive Single-Active-Mode Lock (1 Mode = 1 Pemilik)**
> 3. **Bagian 2 — Deny-by-Default JSON Mode Manifest**
> 4. **Bagian 4 — 10 Golden Rules Pembuatan Mode Baru**

---

## 0. HUKUM TERTINGGI (OTORITAS TERTINGGI): Nano-Modular, 1 File = 1 Fungsi, Plug & Play ("Everything is Plugin")

> **STATUS: WAJIB MUTLAK — OTORITAS TERTINGGI DI SELURUH REPOSITORI.**
> Aturan ini **mengalahkan** jalan pintas, *quick patch*, kenyamanan sesaat, maupun kebiasaan menaruh kode baru ke file monolitik lama. Jika terjadi konflik dengan kebiasaan kode lama, **Bagian 0 ini selalu menang**.

### Prinsip Inti ("Everything is Plugin")
1. **1 File = 1 Fungsi (Single Responsibility mutlak):**
   - Setiap file kode **hanya boleh memiliki 1 tanggung jawab yang bisa dijelaskan dalam 1 kalimat pendek**.
   - **Soft Cap: `<= 150` baris** per file.
   - **Hard Ceiling: `<= 250` baris** per file.
   - **Pelanggaran Berat (Monolit):** File non-generated **`>= 300` baris** wajib masuk daftar pecah di `ROADMAP.md`.
   - **Pengecualian sah satu-satunya:** file hasil generator otomatis (`*.generated.ts`) dan file data JSON statis murni.
2. **Everything is Plugin (Plug & Play Total):**
   - **Semua** subsistem adalah plugin mandiri dalam folder sendiri (`manifest.json` + file-file nano single-purpose + opsional `sfx/`, `variants/`, dan `*.test.ts`):
     - Entitas (`src/entities/<tipe>/<id>/`)
     - Senjata (`src/weapons/<id>/`)
     - Properti & Fasilitas (`src/props/<kategori>/<id>/`)
     - Peta (`src/maps/<id>/`)
     - Mode (`src/modes/<id>/`)
     - Sistem Audio, Kamera/Director, Fisika, VFX, Overlay Rekam, HUD, Panel, Tab Modal, dan Script CLI.
   - Plugin **didaftarkan otomatis** lewat `scripts/sync-*.mjs` → `registry.generated.ts`, **bukan** dengan mengedit file orkestrator pusat (`App.tsx`, `SimulatorViewport.tsx`, `audio.ts`).
3. **Kunci Anti-Gendut (*Zero Monolith Growth / Boy Scout Lock*):**
   - **DILARANG** menambah fitur atau logika baru langsung ke dalam file monolitik (`SimulatorViewport.tsx`, `App.tsx`, `audio.ts`, `adBillboards.ts`, `battle.ts`, atau file `>= 300` baris lainnya).
   - Setiap perubahan fitur baru **wajib** dibuat sebagai plugin/modul baru (`<= 250` baris), lalu file induk **hanya** memanggil 1 adapter tipis (1–5 baris) — dan bila memungkinkan sekalian mengekstrak bagian lama yang tersentuh.
4. **Pemisahan Lapisan Keras (*Pure Sim ↔ Engine 3D ↔ Thin UI*):**
   - `src/sim/` — logika murni TypeScript (aturan, matematika, state, scoring, placement). **Nol import `three`, nol DOM/React**, wajib mudah diuji dengan `node:test`.
   - `src/engine/` — adapter tipis Three.js / Web Audio / Canvas / MediaRecorder.
   - `src/components/` — tampilan UI tipis & hook presentasi (tanpa logika simulasi/fisika panjang).
   - `scripts/` — utilitas CLI modular (1 script = 1 tugas, masing-masing `<= 250` baris).
5. **Drop-In Add & Drop-Out Delete Safety:**
   - Menambah 1 plugin cukup **taruh 1 folder** → jalankan `sync-*` → langsung terdeteksi & bisa dimainkan.
   - Menghapus 1 plugin cukup **hapus 1 folder** → jalankan `sync-*` → aplikasi **tetap compile 0 error** tanpa merusak fitur lain.
6. **Gerbang Verifikasi Wajib Setiap Pecah/Tambah Plugin:**
   - Ukuran file hasil pecah `<= 250` baris (idealnya `<= 150` baris).
   - Logika murni memiliki unit test `node:test` yang lulus.
   - `tsc --noEmit` (`lint_applet`) dan `npm run build` (`compile_applet`) **0 error**.
   - Nol import menggantung dan perilaku runtime tetap sama / teruji.

---

## 1. Kenapa Masalah "Bocoran" Terjadi Sebelumnya?

Berdasarkan audit langsung kode sumber (`SimulatorViewport.tsx`, `App.tsx`, `audio.ts`):
- Mode saat ini masih diatur oleh **flag `if/else` yang tersebar** (`spellingActiveNow`, `wantRescue`, `battleSettings.active`, `quizTargetId`, `colorTunnelSettings.active`, `guessSoundPlan`, `eduCleanAudioMode`, `vocalReactionsSuppressed`).
- Contoh nyata: **`autoTraffic` bernilai default `true`** di `SimulatorViewport.tsx:7274–7277`, sehingga begitu masuk `mode === 'play'`, semua mobil lain otomatis jalan di samping panggung **Tebak Suara!**, memicu suara mesin, tabrakan, sirine ambulans, dan teriakan.
- Solusi standar industri (seperti **Unreal `GameMode` / Unity `SceneProfile` / Feature-Flag Manifest**): **Data-Driven Mode Manifest berbasis JSON** dengan prinsip **Deny-by-Default (Mati Secara Bawaan)** + **Exclusive Mode Lock (Hanya 1 Mode Boleh Aktif)**.

---

## 1B. Aturan Mutlak: Exclusive Single-Active-Mode (1 Mode = 1 Pemilik)

> **Wajib berlaku untuk SEMUA mode tanpa kecuali:** *Editor, Bermain Bebas, Auto-Run, Battle, Eja Kata (ABC/AZ/Bentuk), Kuis "Find It!", Belajar Warna, Tebak Suara!, Rescue, Counting Drop, Birthday, dan semua mode baru berikutnya.*

1. **Hanya 1 Mode Boleh Berjalan di Satu Waktu:** Tidak boleh ada dua mode aktif bersamaan (contoh terlarang: `edu_spelling` masih jalan lalu `edu_guess_sound` dinyalakan → tumpang tindih suara, kamera, objek, dan HUD).
2. **Transisi Wajib *Teardown → Flush → Enter*:** Saat berpindah dari **Mode A → Mode B**:
   - **MATIKAN Mode A total:** set semua state aktif mode lain ke `false`/`null` melalui **1 helper terpusat (`deactivateAllModesExcept(nextId)`)** — bukan `setX(false)` manual satu per satu.
   - **HAPUS Cache & State Sementara:** batalkan timer pending, hentikan suara & audio buffer, bersihkan HUD mode lama, kosongkan `trafficAgentMap`, `runDistMap`, `quizHitSentForId`, `lastCrashSpot`, stage aktor mode lama (`disposeActors()`), dan **kembalikan visibilitas objek peta** (`sandboxHiddenIds` / `spellingHiddenIds`) sebelum aturan Mode B diterapkan.
   - **Terapkan Profil JSON Mode B:** aktifkan hanya subsistem dunia, kamera, HUD, dan channel audio yang berstatus `true` di `src/sim/modeManifests.json`.
3. **Prioritas Resolver Deterministik:** Jika karena bug React batching ada >1 flag sempat bernilai `true` dalam 1 frame, `resolveActiveModeId()` **selalu memilih TEPAT 1 mode aktif** dengan prioritas eksplisit sehingga audio, fisika, dan dunia tidak pernah terbelah dua.
4. **Dilarang Menambah Mode Baru Tanpa Masuk ke `deactivateAllModesExcept()`:** Setiap state mode baru wajib terdaftar di `modeManifests.json`, `resolveActiveModeId()`, **dan** `deactivateAllModesExcept()`.

---

## 2. Arsitektur Standar Industri: *Deny-by-Default Mode Manifest (JSON)*

### Prinsip Inti
1. **1 Mode = 1 File/Entri Manifest JSON** (`src/sim/modeManifests.json`).
2. **Deny-by-Default:** Semua subsistem (audio, lalu lintas, senjata, tabrakan, objek map, HUD, iklan) bernilai **`false` (MATI)** secara default. Mode baru **hanya menyalakan fitur yang memang dibutuhkan**.
3. **1 Single Resolver (`resolveActiveModeProfile`):** Baik `App.tsx`, `SimulatorViewport.tsx`, maupun `StudioAudioEngine` **wajib membaca 1 objek `ModeProfile` hasil resolver yang sama** — dilarang menambah `if (modeX)` manual di luar resolver.
4. **Hardware-Level Audio Isolation:** Audio tidak cukup dihentikan lewat `if`, melainkan lewat sub-bus Web Audio (`engineBus`, `sirenBus`, `vocalBus`, `worldSfxBus`, `stepBus`, `eduBus`, `musicBus`, serta `ambientGain` angin) yang langsung turun ke `0` dalam ~12 ms + pembatalan seluruh timer tertunda saat ganti mode (`flushAllTransientAudio()`).
5. **World Visibility Isolation:** Jika sebuah mode butuh panggung bersih (seperti *Tebak Suara!*, *Math Race*, *Lampu Merah Hijau*), resolver **mematikan & menyembunyikan aktor background** (`autoTraffic: false`, `backgroundMovers: "hide"` atau `"freeze_hide"`), bukan sekadar mematikan suaranya. Objek yang disembunyikan dicatat di `sandboxHiddenIds` dan dipulihkan otomatis saat keluar mode.
6. **TypeScript Schema Validation + Unit Test:** Setiap entri JSON wajib lolos validasi skema (`src/sim/modeSandbox.test.ts`) agar salah ketik nama flag langsung ketahuan sebelum build.

---

## 3. Contoh Rancangan Skema JSON Sandbox

```json
{
  "version": 1,
  "defaults": {
    "world": {
      "autoTraffic": false,
      "backgroundMovers": "freeze_hide",
      "staticDecor": "keep",
      "destructibles": false,
      "weatherParticles": false,
      "treeTopple": false,
      "carDent": false,
      "fireAndDamage": false,
      "playgroundTriggers": false,
      "carWashTriggers": false,
      "rescueDispatch": false
    },
    "player": {
      "manualControl": false,
      "allowVehicleSwitch": false,
      "allowTrailerHitch": false,
      "weaponsEnabled": false
    },
    "audio": {
      "engine": false,
      "siren": false,
      "vocalReaction": false,
      "worldSfx": false,
      "movementStep": false,
      "eduQuiz": false,
      "ambientWind": false,
      "music": true,
      "ui": true,
      "allowTtsFallback": false
    },
    "camera": {
      "director": "manual",
      "lockPreset": null,
      "allowUserOrbit": true
    },
    "hud": {
      "showDriveHud": false,
      "showBattleHud": false,
      "showEduBanner": false,
      "showSafeFrame9x16": true
    },
    "ads": {
      "enabled": true,
      "protectedMode": true,
      "policyKey": null
    },
    "recording": {
      "autoStartStop": false,
      "noTtsSafe": true,
      "defaultAspect": "9:16"
    },
    "antiDuplicate": {
      "enabled": true,
      "historyWindow": 100,
      "minDiversityDimensions": 4
    }
  },
  "modes": {
    "editor": {
      "label": "Editor Konstruksi",
      "world": { "staticDecor": "keep", "backgroundMovers": "keep" },
      "camera": { "allowUserOrbit": true },
      "ads": { "enabled": true, "protectedMode": true },
      "antiDuplicate": { "enabled": false }
    },
    "play_free": {
      "label": "Bermain Bebas (Manual)",
      "world": {
        "autoTraffic": true,
        "backgroundMovers": "keep",
        "destructibles": true,
        "weatherParticles": true,
        "treeTopple": true,
        "carDent": true,
        "fireAndDamage": true,
        "playgroundTriggers": true,
        "carWashTriggers": true,
        "rescueDispatch": true
      },
      "player": {
        "manualControl": true,
        "allowVehicleSwitch": true,
        "allowTrailerHitch": true,
        "weaponsEnabled": true
      },
      "audio": {
        "engine": true,
        "siren": true,
        "vocalReaction": true,
        "worldSfx": true,
        "movementStep": true,
        "eduQuiz": true,
        "ambientWind": true,
        "allowTtsFallback": true
      },
      "hud": { "showDriveHud": true },
      "antiDuplicate": { "enabled": false }
    },
    "battle": {
      "label": "Mode Tempur / Battle",
      "world": {
        "autoTraffic": false,
        "backgroundMovers": "keep",
        "destructibles": true,
        "weatherParticles": true,
        "fireAndDamage": true
      },
      "player": {
        "manualControl": true,
        "weaponsEnabled": true
      },
      "audio": {
        "engine": true,
        "siren": false,
        "vocalReaction": true,
        "worldSfx": true,
        "movementStep": true,
        "ambientWind": true
      },
      "camera": { "director": "battle_shorts" },
      "hud": { "showBattleHud": true },
      "ads": { "enabled": false }
    },
    "edu_guess_sound": {
      "label": "Tebak Suara! (100% Auto)",
      "world": {
        "autoTraffic": false,
        "backgroundMovers": "hide",
        "staticDecor": "keep",
        "weatherParticles": false
      },
      "audio": {
        "eduQuiz": true,
        "music": true,
        "ui": true
      },
      "camera": { "director": "stage_auto", "allowUserOrbit": false },
      "hud": { "showEduBanner": true },
      "recording": { "autoStartStop": true, "noTtsSafe": true }
    },
    "edu_traffic_light": {
      "label": "Lampu Merah, Lampu Hijau (100% Auto)",
      "world": {
        "autoTraffic": false,
        "backgroundMovers": "hide",
        "staticDecor": "keep"
      },
      "audio": {
        "engine": true,
        "movementStep": true,
        "eduQuiz": true,
        "music": true,
        "ui": true
      },
      "camera": { "director": "stage_auto", "allowUserOrbit": false },
      "hud": { "showEduBanner": true },
      "recording": { "autoStartStop": true, "noTtsSafe": true }
    },
    "edu_spelling": {
      "label": "Eja Kata / A-Z / Bentuk",
      "world": {
        "autoTraffic": false,
        "backgroundMovers": "corridor_clean",
        "staticDecor": "keep"
      },
      "audio": {
        "engine": true,
        "movementStep": true,
        "eduQuiz": true,
        "music": true,
        "ui": true,
        "allowTtsFallback": true
      },
      "camera": { "director": "spelling_auto" },
      "hud": { "showEduBanner": true },
      "ads": { "enabled": true, "protectedMode": true, "policyKey": "spell" }
    }
  }
}
```

### Arti Nilai `backgroundMovers`
| Nilai | Efek ke Objek/Kendaraan Peta Asli |
|---|---|
| `"keep"` | Semua objek tampil & berjalan sesuai mode. |
| `"corridor_clean"` | Sembunyikan objek di dekat lintasan aktif saja (ala *Mode Eja Kata*). |
| `"freeze_hide"` | Hentikan & sembunyikan sementara semua kendaraan/aktor AI, hanya tampilkan dekorasi peta (pohon, rumah, gunung, jalan, langit). |
| `"hide"` | Panggung 100% steril dari seluruh kendaraan/karakter/hewan bawaan peta — **hanya aktor milik mode aktif yang boleh muncul & berbunyi**. |
| `"stage_only"` | Hanya tampilkan terrain + langit + panggung mode (untuk performa & fokus visual maksimal). |

---

## 4. 10 Golden Rules Saat Membuat Mode Baru

1. **Daftarkan di Manifest JSON Lebih Dulu (Zero Hardcoded Mode Checks)**
   Setiap mode baru wajib punya entri di JSON manifest sebelum menulis kode 3D/HUD. Tidak boleh menambah `if (myNewMode)` secara tersebar di `SimulatorViewport.tsx` atau `audio.ts`.
2. **Prinsip Deny-by-Default**
   Hanya nyalakan flag yang benar-benar diperlukan. Jika mode edukasi tidak butuh senjata, sirine, atau mobil latar, **biarkan mati (`false`)**.
3. **Isolasi Total Dunia & Aktor Panggung**
   Aktor yang dipakai oleh mode otomatis wajib berada di `Group` panggung sendiri (contoh: `guess_sound_stage`) dengan `backgroundMovers: "hide"` dan `autoTraffic: false` agar tidak ada mobil lewat atau tabrakan nyasar di samping kamera.
4. **Isolasi Total Audio lewat Sub-Bus & Scoped Timer**
   Setiap suara baru **wajib** memakai salah satu `AudioChannel` (`engine`, `siren`, `vocal_reaction`, `world_sfx`, `movement_step`, `edu_quiz`, `music`, `ui`) dan semua `setTimeout` audio wajib memakai `scheduleScopedTimer(channel, ...)`. Dilarang memakai `window.setTimeout` liar untuk audio.
5. **Cleanup Wajib Saat Berhenti (*Lifecycle Enter / Exit Symmetry*)**
   Apa pun yang dinyalakan di `onEnter()` (stage 3D, objek temp, timer, kamera override, audio, HUD, state `paused`), **wajib 100% dibersihkan & dikembalikan di `onExit()`**.
6. **100% Rekam Aman (`No-TTS` & `MediaRecorder` Friendly)**
   Untuk semua mode konten otomatis, seluruh audio wajib melewati Web Audio `limiter → recordDest` (file `public/sfx/` atau sintesis Web Audio). Jangan jadikan `window.speechSynthesis` sebagai audio wajib.
7. **Anti-Duplikat Sejak Desain**
   Mode konten otomatis wajib menghasilkan episode dari `generateUniqueEpisodeSpec()` (`src/sim/eduAutoDirector.ts`) dan menyimpan `EpisodeFingerprint` ke riwayat agar kombinasi map, aktor, warna, soal, jam, kamera, dan musik selalu unik.
8. **Hormati SSOT Reklame Komersil & Zona Aman `9:16`**
   Jika `ads.enabled: true`, penempatan billboard wajib melalui `src/sim/adPlatform.ts` (*Protected Mode*, anti-tabrak, bebas zona branding). Semua HUD wajib aman di dalam rasio potong **`9:16` Shorts** maupun **`16:9` Long-Form**.
9. **Modular & Logika Murni Terpisah dari Three.js**
   Taruh logika ronde/aturan/skor/matematika animasi di `src/sim/eduModes/<namaMode>.ts` (tanpa import `three` atau DOM) agar bisa diuji otomatis dengan `node:test`. File 3D taruh di `src/engine/<namaMode>3d.ts` dan UI di `src/components/<NamaMode>Hud.tsx`.
10. **Wajib Lolos Checklist Uji Sebelum Selesai**
    - Unit test `node:test` lulus (termasuk validasi JSON manifest & anti-duplikat).
    - `tsc --noEmit` (`lint_applet`) dan `npm run build` (`compile_applet`) 0 error.
    - Uji pindah mode bolak-balik (`Play Bebas → Mode Baru → Editor → Mode Baru → Jeda`): **0 suara bocor, 0 mobil nyasar, 0 timer menggantung**.

---

## 5. Ide Tambahan Standar Industri (Ringkas)

- **Central `ModeLifecycleManager` (Enter / Tick / Exit):** Setiap mode didaftarkan sebagai modul kecil `{ id, manifest, onEnter, onTick, onExit }` (pola *Strategy/State Pattern*), sehingga `SimulatorViewport.tsx` tidak makin gemuk (saat audit terakhir sudah **14.030 baris** — target di `ROADMAP.md` dipecah ke shell tipis + plugin).
- **JSON Schema Validation (`zod` / validator TS murni):** Validasi otomatis file `modeManifests.json` di unit test & dev mode supaya tidak pernah ada salah ketik key/tipe.
- **Dev Inspector Badge (opsional hanya saat dev):** 1 baris kecil opsional saat debug untuk melihat *Mode Aktif*, *Background Movers*, dan *Audio Channel ON/OFF* secara real-time.
- **Per-Mode Error Boundary & Fallback:** Jika 1 aset/round gagal dimuat, mode batal dengan aman & kembali ke state bersih tanpa meninggalkan audio/mesh menggantung.
- **Override Sementara untuk Dev/Preview (`devOverrides`):** Kreator bisa klik toggle cepat di panel dev untuk mencoba menyalakan/mematikan subsistem tertentu (mis. menyalakan hujan atau dekorasi di *Tebak Suara!*) sebelum mengunci nilai permanennya ke JSON.

---

## 6. Usulan Urutan Migrasi Bertahap (Aman & Cepat)

1. **Tahap A:** Buat `src/sim/modeManifests.json` + loader & validator `src/sim/modeSandbox.ts` + unit test `src/sim/modeSandbox.test.ts` (sekaligus sinkron dengan `audioSandbox.ts` yang sudah aktif).
2. **Tahap B:** Hubungkan `autoTraffic`, `backgroundMovers` (`hide` / `corridor_clean` / `keep`), `fireAndDamage`, `weaponsEnabled`, dan `audio` sub-bus ke 1 sumber kebenaran (`activeModeProfile`) di `SimulatorViewport.tsx` & `App.tsx`.
3. **Tahap C:** Terapkan langsung ke **Tebak Suara!** (mobil/aktor background langsung bersih & senyap total) → lalu **Tahap 3 (Lampu Merah, Lampu Hijau)** & semua mode edukasi baru berikutnya tinggal tambah 1 blok JSON!
