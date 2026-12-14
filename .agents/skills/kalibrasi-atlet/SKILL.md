---
name: kalibrasi-atlet
description: Pusat kalibrasi berkala kebugaran atlet (tiap 4–8 minggu) — kalkulator Jack Daniels VDOT, matriks interval Sub-Threshold Copeland, pemetaan zona detak jantung Hadd, diagnosa defisiensi aerobik (ADS), dan audit zona detak jantung Garmin Connect.
---

# /kalibrasi-atlet — Pusat Kalibrasi Kebugaran & Diagnosa Aerobik

Skill ini digunakan **secara berkala (setiap 4–8 minggu) setelah atlet menyelesaikan tes lapangan, time trial, atau perlombaan resmi**. Berfungsi untuk memperbarui angka VDOT, mengalibrasi target pace/power repetisi Copeland, memetakan zona detak jantung absolut John Hadd, mendiagnosis integritas mesin aerobik (Uphill Athlete 10% Rule & Horwill's Rule), serta mengaudit sinkronisasi zona detak jantung resmi di perangkat Garmin via **`garmin-connect` MCP**.

---

## 1. Alur Kerja Kalibrasi Data (MCP Tools)

Saat perintah `/kalibrasi-atlet` dijalankan (dengan input hasil tes, misal: `/kalibrasi-atlet 5k 24:30` atau membaca data dari profil/lomba):

### 1. Audit Validitas 0–90 Hari, Kalkulator CP 3/12, & VDOT (Dual-Engine):
- Panggil `get_athlete_profile` (ekstrak CP, LTHR, Max HR, Resting HR, `threshold_pace`, Weight terkini), `get_fitness_chart` (`ctl`), dan `get_training_zones` dari Intervals.icu sebagai parameter fisiologis aktif, serta `get_activities` (90–180 hari terakhir) untuk mengecek tanggal tes/lomba terakhir dan volume konsisten (`unique running days`, bukan jumlah aktivitas mentah agar *split strides* tidak terhitung ganda).
- **Audit Validitas 0–90 Hari & Klasifikasi Level GAGAL v3 (`calculate_cp_3_12`)**:
  - Data CP, FTP, dan Threshold Pace hanya sah bila berasal dari **Split Testing 3'/12'**, tes 20', atau lomba 5K–10K all-out dalam **0–90 hari terakhir** (*dilarang* memakai *PB* tua atau hasil HM/FM untuk menebak Threshold Pace).
  - Panggil MCP tool `calculate_cp_3_12`:
    - Setelah tes 3' & 12': kirim `threeMinAvgWatts`, `twelveMinAvgWatts`, `weightKg`, `powerSource` (`"garmin"` vs `"stryd_coros"`), `thresholdPacePerKm`, `weeklyHours`, `weeklyKm`, `currentCtl`, dan `lastTestDate`.
    - Di antara **Split Testing** Selasa (3') & Sabtu (12'): kirim `threeMinAvgWatts`, `tenSecPeakWatts`, dan `weightKg` untuk memprediksi target daya tes 12' berdasarkan profil serat otot (`fast_twitch > 8 W/kg`, `balanced 7–8 W/kg`, `slow_twitch < 7 W/kg`).
  - **Isolasi Brand Running Power**: Jika atlet memakai *Garmin wrist power* (`powerSource: "garmin"`), **DILARANG** mencocokkan `W/kg` Garmin ke tabel `Stryd/Coros` GAGAL v3 maupun memakai *auto-detected* FTP Garmin tanpa tes. Tentukan Level Plan (0–6) dari **Threshold Pace (`min/km`) + PR 0–90 hari + Volume/CTL** (terapkan *"When in Doubt, Choose the Lower Level"*), gunakan CP hasil tes Garmin hanya untuk skala `% power` jam atlet sendiri, dan konfirmasi berkala dengan **20' Test atau 5K TT**.
  - **Protokol Standar Test Week 3'/12'**: Awali selalu dengan **3-Step Primer** (`1m 97–103%`, `40s 101–104%`, `20s 105–108%` dengan jog 2m) di hari terpisah (`Testing 3'` & `Testing 12'`) tiap 4–6 minggu atau saat `lastTestDate > 90` hari.
- Panggil MCP tool `garmin_get_personal_records` dari `garmin-connect` MCP (gunakan default `maxActivities: 1000` tanpa membatasi `limit` kecil agar kategori 1K, 5K, 10K, Half Marathon, Full Marathon, dan Longest Run terpindai utuh; periksa flag `truncated`) guna mengidentifikasi Best Efforts terbaru yang tercatat di jam tangan atlet.
- **Dukungan Tes Lapangan Terfokus (Balke 15-Menit / Cooper 12-Menit Test via `garmin_analyze_activity_window`)**: Jika evaluasi kebugaran dilakukan sebagai segmen uji di dalam sesi lari (misal pemanasan, lalu 12–15 menit time trial, lalu pendinginan), panggil MCP tool `garmin_analyze_activity_window` dengan `activityId`, `startOffsetSeconds` (detik awal tes), dan `durationSeconds` (misal `900` untuk Balke 15-menit atau `720` untuk Cooper 12-menit). Ekstrak jarak jendela presisi linear (`distanceMeters`), rata-rata pace, dan distribusi zona detak jantung (profil `RUNNING`).
- Panggil MCP tool `calculate_vdot` dengan **`raceTime`** format string `"MM:SS"` atau `"HH:MM:SS"` serta **`distanceKm`** atau **`distanceMeters`** dari Best Effort atau hasil window analysis terkini.
- Panggil `calculate_pace_zones` (`vdot` atau `thresholdPacePerKm`) untuk menghasilkan rentang kecepatan resmi (*Easy, Marathon, Threshold, Interval, Repetition*).

### 2. Hitung Matriks Interval Norwegian Singles Copeland:
- Panggil `calculate_nsa_matrix` dengan **`vdot`** (30–85) **dan** **`criticalPowerWatts`** aktif dari `get_athlete_profile` (menghasilkan 6 durasi interval resmi NSA: 1m, 3m, 5–6m, 6–8m, 10–12m, dan 15m).
- Hasilkan target pace dan watt untuk durasi repetisi Copeland:
  - **Fast (3–4 menit / Card A)**: $5\text{--}10\text{ detik/km lebih lambat}$ dari Threshold VDOT. Jeda istirahat: **30–60 detik** jalan santai.
  - **Medium (4–6 menit / Card B)**: $10\text{--}15\text{ detik/km lebih lambat}$ dari Threshold VDOT. Jeda istirahat: **60–90 detik** jalan santai.
  - **Long (10–12 menit / Card C)**: $15\text{--}25\text{ detik/km lebih lambat}$ dari Threshold VDOT. Jeda istirahat: **90–120 detik** jalan santai.

### 3. Diagnosa Mesin Aerobik & Spektrum ADS (Uphill Athlete & Horwill):
- Ambil riwayat tes/lomba 5K & 10K aktual dari `get_activities` / `garmin_get_personal_records`, lalu panggil `diagnose_aerobic_base` dengan parameter wajib:
  - **`shorterDistanceKm`**, **`shorterTimeSeconds`** (detik), opsional `shorterRaceName`.
  - **`longerDistanceKm`**, **`longerTimeSeconds`** (detik), opsional `longerRaceName`.
  - Evaluasi Uphill Athlete 10% Rule: **`anaerobicThresholdHr`** (AnT/LTHR aktif dari MCP) dan **`aerobicThresholdHr`** (AeT estimasi via `estimate_aerobic_threshold`), serta opsional **`targetRaceDistanceKm`**.
- Klasifikasikan ke dalam 4 Derajat Keparahan ADS:
  - **Tingkat 1: Optimal ($\le 10\%$)** $\rightarrow$ Bebas volume Sub-T penuh (20–25% jam mingguan).
  - **Tingkat 2: Mild Lag ($10.1\% - 13\%$)** $\rightarrow$ Sub-T dibatasi repetisi pendek (Card A 3m), perbanyak Easy run.
  - **Tingkat 3: Moderate ADS ($13.1\% - 18\%$)** $\rightarrow$ Tangguhkan tempo panjang & Card B/C, 85–90% Easy.
  - **Tingkat 4: Severe ADS ($> 18\%$)** $\rightarrow$ Fase *Pure Base Building*: 12–16 minggu prioritas lari santai sub-AeT.

### 4. Hitung Zona Detak Jantung Absolut John Hadd:
- Panggil `calculate_hadd_zones` dengan **`hrMax`** dan **`restingHr`** aktual dari MCP (dan `estimate_aerobic_threshold` bila dibutuhkan):
  - **Easy Running**: $\le \text{HR}_{\max} - 50\text{ bpm}$.
  - **Start Sub-Threshold**: $\approx \text{HR}_{\max} - 35\text{ bpm}$.
  - **Marathon Race HR**: $\approx \text{HR}_{\max} - 25\text{ s/d }30\text{ bpm}$.
  - Terapkan *The 16 km No-Drift Rule*: Boleh naik target HR $+5\text{ bpm}$ HANYA jika tuntas 16 km stabil tanpa *cardiac drift*.

### 5. Audit Sinkronisasi Perangkat Keras Garmin (`garmin-connect` MCP):
- Panggil MCP tool `garmin_get_heart_rate_zones` untuk memastikan pengaturan zona lari di perangkat Garmin atlet telah tersinkronisasi:
  - Konfirmasi metode: `LACTATE_THRESHOLD` terhadap LTHR dan Max HR aktif dari `get_athlete_profile`.
  - Pastikan Zone 2 Floor dan Zone 3 Floor Garmin tidak memicu bias lari terlalu kencang di hari santai dibandingkan batas Hadd ($\le \text{HR}_{\max} - 50$).

---

## 2. Format Output Kalibrasi (/kalibrasi-atlet)

Sajikan hasil kalibrasi kebugaran dalam Bahasa Indonesia dengan format berikut:

```markdown
# 🔬 Laporan Kalibrasi Kebugaran & Diagnosa Aerobik (Dual-Engine)
**Tanggal Kalibrasi**: [DD Bulan YYYY]
**Dasar Kalibrasi**: [Hasil Tes / Lomba / Baseline Terverifikasi]
**Parameter Atlet (MCP)**: Max HR [XXX] bpm | LTHR/AnT [XXX] bpm | Critical Power [XXX] W | Berat [XX] kg

---

### 1. Status Validitas 90 Hari, Level GAGAL v3, & Skor VDOT
- **Validitas Tes/Lomba (`calculate_cp_3_12`)**: **[VALID / STALE > 90 Hari — Wajib Split Test Week 3'/12']** (Tes terakhir: [DD Bulan YYYY])
- **Level GAGAL v3 Terverifikasi**: **Level [0–6]** ([Kategori], Basis: Threshold Pace & Volume; *Full Marathon Allowed: Ya/Tidak*)
- **CP Hasil Model 3/12** *(jika baru dites)*: **[XXX] W** | **$W'$**: **[XX.X] kJ** | **Zona Easy Panas (70–74% CP)**: **[Min–Max] W**
- **Skor VDOT Terkalibrasi**: **[XX.X]**
- **Threshold Pace VDOT**: **[X:XX /km]** (Ambang batas LT2 teoritis)
- **Rentang Kecepatan Easy Run**: **[X:XX – X:XX /km]**

---

### 2. Matriks Interval Norwegian Singles Copeland (Pace & Daya)
*Formula Copeland: Repetisi sub-maksimal disetel 5–25 detik LEBIH LAMBAT dari Threshold VDOT.*

| Format Repetisi | Durasi Kerja | Target Pace | Target Daya (% CP) | RPE Target | Recovery Jog |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Fast (Card A)** | 3 – 4 menit | [X:XX – X:XX /km] | **[Min – Max] W** (90–95%) | RPE 6–7 | 30–60 detik jalan |
| **Medium (Card B)**| 4 – 6 menit | [X:XX – X:XX /km] | **[Min – Max] W** (87–92%) | RPE 5–6 | 60–90 detik jalan |
| **Long (Card C)**  | 10 – 12 menit| [X:XX – X:XX /km] | **[Min – Max] W** (85–90%) | RPE 5 | 90–120 detik jalan |
*Catatan Penting*: Seluruh nilai pace & watt diisi langsung dari output `calculate_nsa_matrix`. Sensasi latihan harus terasa *"kegampangan"* dan terkontrol, bukan sampai mual/muntah.

---

### 3. Diagnosa Defisiensi Aerobik (Spektrum ADS)
- **Ambang Anaerobik (AnT / LTHR)**: **[XXX] bpm**
- **Ambang Aerobik Dasar (AeT / VT1)**: **[XXX] bpm**
- **Celah Aerobik (Aerobic Gap)**:
  $$\frac{\text{AnT} - \text{AeT}}{\text{AnT}} \times 100\% = \mathbf{[XX.X]\%}$$
- **Status Spektrum**: **[Tingkat 1 Optimal / Tingkat 2 Mild Lag / Tingkat 3 Moderate / Tingkat 4 Severe ADS]**
- **Verifikasi Horwill's Rule**: Perlambatan 5K ke 10K adalah **+[XX] s/km** (Standar ideal mesin matang: $\le +10\text{ s/km}$).

---

### 4. Zona Detak Jantung Absolut John Hadd (HRmax [XXX] bpm)
- **Easy Aerobic Floor ($\le \text{HR}_{\max} - 50$)**: **$\le [XXX]\text{ bpm}$**
- **Threshold Floor ($\approx \text{HR}_{\max} - 35$)**: **$\approx [XXX]\text{ bpm}$**
- **Marathon Race HR ($\approx \text{HR}_{\max} - 25\text{--}30$)**: **$\approx [XXX - XXX]\text{ bpm}$**
- **Aturan Progresi**: Tahan intensitas tetap stabil selama 4–6 minggu sebelum menaikkan target detak jantung berikutnya.

---

### 5. Audit Sinkronisasi Zona Garmin Connect
- **Status Konfigurasi Lari**: `LACTATE_THRESHOLD` ([Tersinkronisasi / Perlu Penyesuaian])
- **LTHR Aktif Garmin**: **[XXX] bpm** | **Max HR Aktif**: **[XXX] bpm** | **Resting HR**: **[XX] bpm**
- **Plafon Z2 Garmin (Aerobic)**: [XXX–XXX] bpm *(Catatan Pelatih: Untuk hari Easy murni, tetap patuhi plafon Hadd $\le \text{HR}_{\max} - 50$)*.
```
