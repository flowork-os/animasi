# 🎧 AUDIO_MAP — Pemetaan Lengkap Jenis Suara FLOW-ANIMATION

Dokumen ini memetakan **seluruh event suara** di dalam codebase (`src/engine/audio.ts`, `src/engine/SimulatorViewport.tsx`, `src/sim/edu.ts`, `src/sim/pluggable.ts`) agar semua suara—baik **Roblox/Battle**, **Truk/Kendaraan**, maupun **Edukasi/Belajar**—jelas statusnya dan **ikut terekam di video Short (9:16) maupun YT Normal (16:9)**.

> **Kunci Rekaman Video:**
> - ✅ **WAV AI (`public/sfx/*.wav`)** → Diputar lewat Web Audio `AudioBufferSourceNode` → **100% MASUK REKAMAN**
> - ✅ **Web Audio Sintesis** → Diputar lewat `sfxGainNode → limiter → recordDest` → **100% MASUK REKAMAN**
> - ⚠️ **TTS Browser (`speechSynthesis`)** → **TIDAK MASUK REKAMAN** Short/YT (harus diganti file WAV AI `public/sfx/` kalau mau ikut terekam!)

---

## 1. Status Pack WAV AI Saat Ini (`public/sfx/manifest.json`)

Sudah ada **13 file WAV AI asli** (generated via `gemini-3.8-flash-tts`, trimmed & normalized `-0.76 dBFS`):

| Kategori | File Tersedia | Trigger Otomatis |
| :--- | :--- | :--- |
| `scream` (4) | `scream_01..04.wav` | Rival KO, ledakan besar, jatuh/terpental |
| `groan` (3) | `groan_01..03.wav` | Hero KO, tabrakan truk/mobil keras, kena hit berat |
| `rage` (3) | `rage_01..03.wav` | Boss menyerang (telegraph), Boss/Monster KO |
| `yelp` (2) | `yelp_02..03.wav` | Hero kena tembak, tabrakan kaget, hampir meledak |
| `cheer` (1) | `cheer_01.wav` | Skor KO, ambil Air Drop, selesai kata, kuis benar |

*Sisa rencana pack aksi yang belum ke-generate (kena rate limit Free Tier):* `yelp_01.wav`, `cheer_02.wav`, `cheer_03.wav`, `blast_react_01.wav`, `blast_react_02.wav`.

---

## 2. Mapping Lengkap: Aksi, Tempur & Roblox (`Battle` + `Arena`)

| Event / Kondisi | Method di `audio.ts` | Status Saat Ini | Rekomendasi Upgrade |
| :--- | :--- | :--- | :--- |
| **Tembakan (20 senjata)** | `playWeaponFire(kind)` | Web Audio 3-layer (`sub + noise crack + drive + echo`) | Tambah opsi **WAV real**: `mg`, `sniper`, `bazooka`, `cannon`, `laser`, `plasma`, `rocket`, `emp` |
| **Ledakan besar / barel / meteor / slam** | `playExplosion(strength)` | Web Audio 3-layer + auto `blast`/`scream` WAV AI | Tambah **WAV real**: `explosion_big`, `explosion_barrel`, `meteor_boom` + `blast_react` WAV AI |
| **Kena tembak (non-KO)** | `playVocalReaction('yelp'/'groan')` | ✅ WAV AI (`yelp`/`groan`) | Tambah **WAV hit-marker / armor ping / bullet ricochet** + variasi `ouch` |
| **Mati / KO Hero** | `playVocalReaction('groan')` | ✅ WAV AI (`groan`) | Tambah **WAV `ko_down`** (suara tumbang dramatis + `"NOOO!"` / `"Kalah!"`) |
| **Mati / KO Rival / Gank** | `playVocalReaction('scream'/'groan')` | ✅ WAV AI (`scream`/`groan`) | Tambah **WAV `kill_confirm`** (impact KO punchy) |
| **Mati / KO Boss / Monster** | `playVocalReaction('rage')` | ✅ WAV AI (`rage`) | Tambah **WAV `boss_defeated`** (raungan panjang + ledakan raksasa) |
| **Boss mulai menyerang (telegraph)** | `playVocalReaction('rage')` | ✅ WAV AI (`rage`) | Tambah **WAV `warning_alarm`** (sirene peringatan sebelum slam) |
| **Ambil Air Drop / Power-up** | `playExplosion` + `playVocalReaction('cheer')` | ✅ WAV AI (`cheer`) + Web Audio | Tambah **WAV `powerup_pickup`** (chime energi modern) |
| **Api terbakar terus-menerus** | `playFireCrackle()` | Web Audio kecil (`0.04`) | Upgrade jadi **crackle api realistis** |
| **Sirene Polisi / Damkar / Ambulans** | `playSirenPulse(kind)` | Web Audio sine/triangle | Upgrade **sirene 2-tone realistis** + echo |
| **Semprotan Air Damkar** | `playWaterSpray()` | Web Audio bandpass noise | Tambah tekanan semprotan + gemericik |

---

## 3. Mapping Lengkap: Truk, Mobil, Pesawat & Tabrakan

| Event / Kondisi | Method di `audio.ts` | Status Saat Ini | Rekomendasi Upgrade |
| :--- | :--- | :--- | :--- |
| **Mesin Truk / Bus Diesel** | `updateEngine()` (`truck`) | Web Audio sawtooth + sub | Tambah **rumble diesel + turbo spool** lebih tebal |
| **Mesin Sedan / Sport** | `updateEngine()` (`sedan`) | Web Audio sawtooth + tri | Tambah **revving knalpot / turbo blow-off** |
| **Mesin Traktor** | `updateEngine()` (`tractor`) | Web Audio square + saw | Tambah **chug-chug diesel berat** |
| **Mesin Pesawat / Jet** | `updateEngine()` (`aircraft`) | Web Audio triangle + saw | Tambah **whoosh turbin / jet** |
| **Mesin Helikopter** | `updateEngine()` (`heli`) | Web Audio low freq | Tambah **putaran baling-baling (*wop-wop*)** |
| **Klakson Truk & Mobil** | `setHorn(on)` | Web Audio dual-tone + drive | Sudah tebal (bisa tambah variasi **klakson telolet/airhorn** truk!) |
| **Tabrakan Truk / Mobil keras** | `playCrash(strength)` | Web Audio sub+crunch + auto WAV AI (`yelp`/`groan`) | Tambah **WAV real**: `truck_crash_heavy`, `car_crash_metal`, `glass_shatter`, `brake_screech` |
| **Benturan Benda / Rintangan** | `playImpact(strength)` | Web Audio sub+noise | Bedakan **kayu / batu / besi / plastik** |
| **Lampu Sein** | `tickTurnSignal()` | Web Audio klik pelan | Cukup (bisa sedikit ditebalkan) |
| **Hancurkan Bangunan / Rumah / Batu** | `playCrash()` / `playExplosion()` | Web Audio | Tambah **WAV `debris_collapse`** (suara batu/kayu runtuh) |

---

## 4. Mapping Lengkap: Edukasi & Belajar *(Penting untuk Short Anak!)*

Saat ini hampir **semua suara kata edukasi masih memakai TTS browser (`speechSynthesis`)**, sehingga **TIDAK ikut terekam ke file video Short/YT**!

| Event Edukasi | Method Saat Ini | Status Rekaman Short | Kebutuhan WAV AI (`public/sfx/edu/`) |
| :--- | :--- | :--- | :--- |
| **Huruf A–Z** (`Auto A→Z`, `Eja Kata`, `Phonics`) | `playLetterVoice()` + `playPhonicsVoice()` | ⚠️ Hanya *chime* masuk record; **suara huruf TTS HILANG di video** | **26 file EN** (`a.wav`..`z.wav`) + **26 file ID** (`a.wav`..`z.wav`) — opsional phonics (`"A is for Apple!"`) |
| **Angka 1–20** (`Counting Drop`, balok angka) | `playNumberVoice()` + `playCountPopChime()` | ⚠️ Hanya *pop chime* masuk record; **suara angka TTS HILANG di video** | **20 file EN** (`1`..`20`) + **20 file ID** (`1`..`20`) |
| **Bentuk Geometri (10 bentuk)** | `playShapeVoice()` | ⚠️ Hanya *chime* masuk record; **nama bentuk TTS HILANG di video** | `triangle`, `pyramid`, `cube`, `sphere`, `cylinder`, `cone`, `diamond`, `star`, `donut`, `heart` (EN + ID) |
| **Warna (8 warna)** (`Color Tunnel`, `Car Wash`, `Garage`) | `playTunnelWashChime()` + `playGarageSuccessChime()` + `playGlobalSpeech()` | ⚠️ Hanya *chime* masuk record; **nama warna TTS HILANG di video** | `red`, `blue`, `green`, `yellow`, `pink`, `purple`, `orange`, `cyan` (EN + ID) |
| **Hewan (4 aset aktif)** (`Cow`, `Dog`, `Horse`, `Sheep`) | `playAnimalVoice()` | 🟡 Chime + `animal` synth masuk record; **nama & suara asli hewan TTS HILANG** | `cow_moo`, `dog_woof`, `horse_neigh`, `sheep_baa` (EN + ID) |
| **Eja Kata Selesai & Pujian** | `playWordVoice()` + `playQuizSuccessFanfare()` | 🟡 Fanfare + `cheer_01.wav` masuk record; **ucapan kata TTS HILANG** | Pack pujian ceria: `"Hebat!"`, `"Pintar!"`, `"Keren banget!"`, `"Awesome!"`, `"Great job!"`, `"Let's go!"` |
| **Frasa Kendaraan / Kuis / CTA Short** | `playPhraseVoice()` + `playGlobalSpeech()` | ⚠️ **TTS HILANG di video** | Template intro/outro WAV: `"Ayo cari!"`, `"Benar sekali!"`, `"Jangan lupa subscribe!"` |
| **Pesta Ulang Tahun** | `playBirthdaySongChime()` + `playFireworkBurst()` + `playGlobalSpeech()` | 🟡 Lagu & petasan masuk record; **ucapan ultah TTS HILANG** | WAV `"Happy Birthday!"` & `"Selamat Ulang Tahun!"` |

---

## 5. Mapping Mekanika Peta, Cuaca & UI

| Event | Method | Status | Catatan |
| :--- | :--- | :--- | :--- |
| **Trampolin** | `playTrampolineBoing()` | ✅ Web Audio + sub | Cukup punchy |
| **Boing / Pop** | `playBoing()`, `playPop()` | ✅ Web Audio | Sudah masuk record |
| **Domino berantai** | `playDominoClack(step)` | ✅ Web Audio ascending | Keren untuk Short ASMR |
| **Gerbang Ding / Gerbang Ayun** | `playGateDing()`, `playSwingGateWhoosh()` | ✅ Web Audio | Cukup |
| **Busa Cuci Mobil** | `playFoamWashBubbles()` | ✅ Web Audio | Bisa tambah tekstur gelembung air |
| **Petir / Guntur** | `playThunder()` | ✅ Web Audio 3-layer | Sudah menggelegar |
| **Klik UI** | `playUiClick()` | ✅ Web Audio | Tidak perlu diubah |

---

## 6. Rekomendasi Urutan Pembuatan (Biar Hemat Kuota & Langsung Terasa)

1. **Prioritas 1 — Pack Aksi & Truk (melengkapi 13 WAV yang ada):**
   - `yelp_01`, `cheer_02`, `cheer_03`, `blast_react_01`, `blast_react_02`
   - `ko_hero` (suara kalah dramatis), `boss_defeated`
   - Efek khusus: **tabrakan truk berat**, **rem mendecit**, **hit-marker/ricochet**, **alarm peringatan boss**.
2. **Prioritas 2 — Pack Edukasi Inti (WAJIB agar Short Belajar ada suaranya!):**
   - **Pujian & Kuis** (6 klip EN+ID: `"Benar!"`, `"Hebat!"`, `"Pintar!"`, `"Great job!"`, `"Awesome!"`, `"Try again!"`)
   - **4 Hewan Asli** (`cow`, `dog`, `horse`, `sheep` — EN+ID)
   - **8 Warna** (`red..cyan` — EN+ID)
   - **10 Bentuk** (`triangle..heart` — EN+ID)
3. **Prioritas 3 — Pack Huruf & Angka Lengkap:**
   - **Huruf A–Z** (26 EN + 26 ID = 52 klip)
   - **Angka 1–20** (20 EN + 20 ID = 40 klip)
4. **Prioritas 4 — Musik Latar AI (`lyria-4`):**
   - Butuh pilihan API key berbayar (akan memunculkan prompt pemilihan key).
