# MODES — Inventaris Lengkap Mode & Arsitektur Nano-Modular (`1 Mode = 1 Folder`)

> Dokumen ini adalah **peta kebenaran tunggal (SSOT)** seluruh mode yang ada di **FLOW-ANIMATION** serta rancangan arsitektur **Plug-and-Play (`1 Mode = 1 Folder`)** agar setiap fitur terisolasi total: **edit/rombak Mode A tidak akan pernah merusak Mode B, C, atau D.**
> Pasangan dokumen ini:
> - `ROADMAP.md` → isolasi **Object + Suara + JSON** (`src/entities/<kategori>/<id>/`)
> - `goldenrules.md` → aturan sandbox & keamanan audio/mode

---

## 1. Hukum Kebenaran Tunggal (*Exclusive Single-Active-Mode*)

1. **Hanya 1 Mode yang Boleh Menyala (`activeModeId`).**
   Saat ini status mode tersebar di banyak boolean (`spelling.active`, `quiz.active`, `colorTunnelSettings.active`, `guessSoundPlan`, `battleSettings.active`, `countingDropActive`, `rescueModeActive`, `birthdaySettings.active`, `elimRace.active`, `runSettings.active`) sehingga rawan nyala bersamaan.
2. **Ke Depan: Ganti Semua Boolean dengan 1 State Tunggal:**
   ```ts
   activeMode: { id: ModeId; sessionSeq: number; payload: unknown }
   ```
   Tidak ada lagi dua mode yang bisa aktif bersamaan secara struktural.
3. **Siklus Wajib `Exit → Flush → Enter`:**
   Saat berpindah dari **Mode A → Mode B**:
   - `modeA.onExit(ctx)` wajib mematikan stage 3D, objek temp, kamera, HUD, dan listener miliknya.
   - Kernel otomatis melakukan `flushAllTransientAudio()`, menghapus timer/cache (`trafficAgentMap`, `runDistMap`, `quizHitSentForId`, `lastCrashSpot`), dan memulihkan objek map yang disembunyikan (`sandboxHiddenIds`).
   - `modeB.onEnter(ctx)` baru menyalakan subsistem yang **eksplisit `true`** di `modeB/manifest.json` (prinsip *Deny-by-Default*).
4. **Dilarang Menambah `if (modeX)` di Luar Folder Mode:**
   `SimulatorViewport.tsx`, `App.tsx`, dan `AudioEngine` hanya menjalankan `activeMode.onTick(ctx, dt)` — mereka tidak perlu tahu isi internal tiap mode.

---

## 2. Daftar Lengkap Semua Mode di FLOW-ANIMATION (Hasil Audit Kode)

### A. Mode Inti (`core`) — **2 Mode**
| # | ID Target | Nama Mode | Status Saat Ini | File Terkait Saat Ini |
|---|---|---|---|---|
| 1 | `editor` | **Editor Konstruksi** | Aktif | `EditorDock.tsx`, `InspectorPanel.tsx`, `modeManifests.json` |
| 2 | `paused` | **Dijeda (Hening)** | Aktif | `App.tsx`, `modeManifests.json` |

### B. Mode Bermain & Aksi (`play` / `action`) — **4 Mode**
| # | ID Target | Nama Mode | Status Saat Ini | File Terkait Saat Ini | Catatan Masalah |
|---|---|---|---|---|---|
| 3 | `play_free` | **Bermain Bebas (Manual / PUBG)** | Aktif | `DriveHUD.tsx`, `SimulatorViewport.tsx` | Masih campur di file viewport raksasa |
| 4 | `play_auto_run` | **Auto-Run Lintasan / Gambar Jalur** | Aktif | `RunPanel.tsx` (`track`), `SimulatorViewport.tsx` | `autoTraffic` suka bocor ke mode lain |
| 5 | `battle_manual` | **Mode Tempur Manual** | Aktif | `BattlePanel.tsx`, `BattleGameHud.tsx`, `sim/battle*.ts` | Masih **berbagi ID `battle`** dengan versi Auto! |
| 6 | `battle_auto` | **Mode Tempur Otomatis (Auto YT)** | Aktif | `BattlePanel.tsx`, `RunPanel.tsx`, `sim/battle*.ts` | Wajib dipisah folder/ID sendiri dari `battle_manual` |

### C. Mode Edukasi Aktif (`edu`) — **9 Mode**
| # | ID Target | Nama Mode | Status Saat Ini | File Terkait Saat Ini | Catatan Masalah |
|---|---|---|---|---|---|
| 7 | `edu_spell` | **Eja Kata (Spelling)** | Aktif | `sim/spelling.ts`, `SpellingPanel.tsx`, `SimulatorViewport.tsx` | **Masih gabung** dengan `A→Z` & `Shape` di ID `edu_spelling`! |
| 8 | `edu_az` | **Tour Balok A → Z** | Aktif | `RunPanel.tsx` (`az`), `sim/edu.ts`, `SimulatorViewport.tsx` | **Wajib dipisah** jadi folder `src/modes/edu_az/` sendiri |
| 9 | `edu_shapes` | **Shape Tour (10 Bentuk 3D)** | Aktif | `RunPanel.tsx` (`shapes`), `sim/edu.ts`, `SimulatorViewport.tsx` | **Wajib dipisah** jadi folder `src/modes/edu_shapes/` sendiri |
| 10 | `edu_colors` | **Belajar Warna (Terowongan Cat)** | Aktif | `sim/colorTunnel.ts`, `ColorTunnelPanel.tsx` | Logika, 3D, dan HUD masih terpisah & nyangkut di `App.tsx` |
| 11 | `edu_quiz` | **Kuis Interaktif Find It!** | Aktif | `sim/edu.ts`, `RunPanel.tsx`, `SimulatorViewport.tsx` | Timer `quizNextTimerRef` masih manual di `App.tsx` |
| 12 | `edu_guess_sound` | **Tebak Suara! (Stop Garasi)** | Aktif (perlu rapih) | `sim/eduModes/guessSound.ts`, `engine/guessSound3d.ts`, `GuessSoundHud.tsx` | Tergantung refactor Opsi A entity bundle & perbaikan flow garasi |
| 13 | `edu_counting_drop` | **Counting Drop (Berhitung)** | Aktif | `sim/edu.ts`, `SimulatorViewport.tsx` | Masih flag boolean `countingDropActive` terpisah |
| 14 | `edu_rescue` | **Cerita Rescue 3 Babak** | Aktif | `SimulatorViewport.tsx`, `App.tsx` | Masih flag boolean `rescueModeActive` terpisah |
| 15 | `edu_birthday` | **Mode Ulang Tahun (Birthday)** | Aktif (overlay!) | `App.tsx`, `SimulatorViewport.tsx`, `objects/birthday_cake.ts` | **Sering tumpang tindih** dengan mode Eja (`keepBirthday: true`) — wajib jelas jadi mode sendiri atau dekorasi |

### D. Mini-Mode Tantangan / Aksi Spasial (`challenge`) — **5 Mode**
*(Ditemukan langsung di `src/sim/challengeModes.ts` & `src/App.tsx`, sebelumnya belum punya ID resmi di `modeManifests.json`!)*
| # | ID Target | Nama Mode | Status Saat Ini | File Terkait Saat Ini |
|---|---|---|---|---|
| 16 | `challenge_obstacle` | **Obstacle Challenge** | Aktif (spawner) | `sim/challengeModes.ts` (`buildObstacleChallengeLayout`), `App.tsx` |
| 17 | `challenge_police_chase` | **Kejar-Kejaran Polisi (Police Chase)** | Aktif (spawner) | `sim/challengeModes.ts` (`buildPoliceChasePositions`), `App.tsx` |
| 18 | `challenge_elim_race` | **Balap Eliminasi (Elimination Race)** | Aktif | `sim/challengeModes.ts` (`buildEliminationRaceLayout`), `App.tsx` (`elimRace`) |
| 19 | `challenge_convoy_escape` | **Convoy Escape** | Aktif (spawner) | `sim/challengeModes.ts` (`buildConvoyEscapeLayout`), `App.tsx` |
| 20 | `challenge_melee_duel` | **Melee Duel (Ninja vs Roblox)** | Aktif (spawner) | `sim/challengeModes.ts` (`buildMeleeDuelLayout`), `sim/meleeDuel.ts`, `App.tsx` |

### E. Mode Edukasi Rencana (`planned` di `modeManifests.json`) — **4 Mode**
| # | ID Target | Nama Mode | Status Saat Ini |
|---|---|---|---|
| 21 | `edu_traffic_light` | **Lampu Merah, Lampu Hijau (100% Auto)** | Baru entri JSON (belum ada kode) |
| 22 | `edu_math_race` | **Balapan Matematika (100% Auto)** | Baru entri JSON (belum ada kode) |
| 23 | `edu_compare_race` | **Besar vs Kecil / Cepat vs Lambat (100% Auto)** | Baru entri JSON (belum ada kode) |
| 24 | `edu_habitat_sort` | **Tebak Habitat (100% Auto)** | Baru entri JSON (belum ada kode) |

> **Total Inventaris Saat Ini:** **20 mode/mini-mode aktif** + **4 mode rencana** = **24 mode**.

---

## 3. Target Struktur Nano-Modular (`src/modes/` — 1 Mode = 1 Folder)

```text
src/modes/
  types.ts               ← kontrak wajib ModePlugin { id, manifest, onEnter, onTick, onExit, Hud, Controls }
  manager.ts             ← Exclusive Mode Lock (pasti cuma 1 aktif + teardown/flush otomatis)
  registry.generated.ts  ← AUTO-GENERATED dari scan src/modes/*/manifest.json
  _shared/               ← utilitas bersama tanpa state mode tertentu:
    phaseMachine.ts
    autoDirector.ts
    cameraHelpers.ts
    adContextHelper.ts

  editor/
  paused/
  play_free/
  play_auto_run/
  battle_manual/
  battle_auto/
  edu_spell/
  edu_az/
  edu_shapes/
  edu_colors/
  edu_quiz/
  edu_guess_sound/
  edu_counting_drop/
  edu_rescue/
  edu_birthday/
  challenge_obstacle/
  challenge_police_chase/
  challenge_elim_race/
  challenge_convoy_escape/
  challenge_melee_duel/
```

### Isi Wajib Setiap Folder Mode (`plug-and-play`)
```text
src/modes/<id>/
  manifest.json    ← kebijakan Deny-by-Default (world, audio, player, camera, hud, ads)
  logic.ts         ← aturan murni tanpa Three.js / DOM (mudah di-unit-test)
  stage3d.ts       ← (opsional) objek 3D, animasi, dan kamera khusus mode ini
  hud.tsx          ← (opsional) panel kontrol & overlay HUD khusus mode ini
  index.ts         ← menyatukan semuanya menjadi 1 export default ModePlugin
  logic.test.ts    ← unit test mandiri khusus mode ini
```

**Keuntungan Plug-and-Play:**
- Mau **edit/rombak** `edu_spell` → hanya buka `src/modes/edu_spell/`. Mode `edu_az`, `edu_shapes`, `edu_guess_sound`, `battle`, dll. **tidak tersentuh sama sekali**.
- Mau **cabut sementara** 1 mode rusak → cukup hapus/nonaktifkan 1 folder itu, aplikasi tetap build & jalan normal.
- Mau **bikin mode baru** → salin 1 folder template, isi `manifest.json` + `logic.ts` + `index.ts`, script auto-sync langsung mendaftarkannya.
- **Zero Mode Overlap:** `manager.ts` secara teknis menolak 2 mode berjalan bersamaan (`onExit()` lama selalu selesai sebelum `onEnter()` baru dimulai).

---

## 4. Urutan Eksekusi Aman (Digabung dengan `ROADMAP.md` Opsi A)

1. **Tahap 1 — Fondasi Mode Manager (`src/modes/`):** buat kontrak `ModePlugin`, `manager.ts` (single active lock), dan validator `sync-modes.mjs` (+ unit test).
2. **Tahap 2 — Fondasi Entity Bundle (`src/entities/` sesuai `ROADMAP.md`):** rapikan objek + suara MP3 + `manifest.json` jadi 1 folder per objek supaya mode-mode tinggal manggil lewat 1 registry bersih.
3. **Tahap 3 — Pisahkan Mode yang Tumpang Tindih:**
   - Pecah `edu_spelling` → `edu_spell/`, `edu_az/`, `edu_shapes/` (masing-masing 1 folder mandiri).
   - Pecah `battle` → `battle_manual/` dan `battle_auto/`.
   - Rapikan `edu_guess_sound/` di atas pondasi baru.
4. **Tahap 4 — Migrasi Bertahap Mode Lainnya:** pindahkan `edu_colors`, `edu_quiz`, `edu_counting_drop`, `edu_rescue`, `edu_birthday`, `play_free`, `play_auto_run`, `editor`, `paused`, serta 5 `challenge_*` satu per satu ke `src/modes/<id>/`.
5. **Tahap 5 — Bersih-Bersih Boolean Lama:** hapus flag tumpang tindih di `App.tsx` dan `if/else` mode panjang di `SimulatorViewport.tsx`.
