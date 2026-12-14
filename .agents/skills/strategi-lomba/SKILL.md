---
name: strategi-lomba
description: Perencanaan strategis lomba komprehensif — hierarki prioritas A/B/C Race Faris Salman, jadwal tapering (A/B/C Taper), split pacing berbasis Critical Power (% CP), dan protokol nutrisi gel/hidrasi tropis.
---

# /strategi-lomba — Strategi Perlombaan, Tapering, & Nutrisi Energi

Skill ini digunakan saat atlet **mempersiapkan diri menghadapi ajang perlombaan (1–4 minggu menjelang hari H) hingga pagi hari perlombaan**. Menghubungkan manajemen kelelahan A/B/C Race Coach Faris Salman dengan prediksi waktu tempuh, jadwal penurunan volume (*tapering*), strategi *pacing* berbasis daya, dan protokol nutrisi gel energi.

---

## 1. Alur Kerja Perencanaan Lomba (MCP Tools)

Saat perintah `/strategi-lomba` dijalankan (dengan input jarak lomba, tanggal, dan target, misal: `/strategi-lomba 10k 2026-11-15 A-Race`):

### Tahap 1: Klasifikasi Prioritas Lomba (Faris Salman A/B/C Race)
Tentukan status lomba ke dalam hierarki:
- **A-Race (Sasaran Puncak Musim)**: Usaha maksimal mutlak (*all-out*), target PB, frekuensi 1–2 kali per tahun. Membutuhkan **Full Taper (10–14 hari)**. RPE finish: **9–10 / 10**.
- **B-Race (Tune-Up / Uji Kebugaran)**: Evaluasi kebugaran riil (tes VDOT / CP) di tengah blok latihan. Membutuhkan **Mini Taper (4–6 hari)** dengan jeda minimal 4 hari dari sesi Sub-Threshold terakhir. RPE finish: **8–9 / 10**.
- **C-Race (Gladi Resik / Latihan Berbayar)**: Simulasi logistik, latihan *fueling* (gel/hidrasi) di kerumunan, dan pace terkontrol. **Tanpa Taper (*No Taper*)**, hanya menukar satu sesi workout mingguan menjadi Easy. RPE finish: **6–7 / 10**.

> [!WARNING]
> **Peringatan Keras Joe Friel: *"Letting Ego Disrupt Periodization"***
> Dilarang mendaftar dengan niat C-Race lalu terpancing ego menjadi *all-out* seperti A-Race di tengah lintasan. Hal ini memicu kerusakan otot tak terencana dan merusak seluruh siklus periodisasi tahunan!

### Prasyarat Keselamatan GAGAL v3 (Anti-Rubber-Stamp & Rule 1–2)
- **Rule 1 (Baseline Anchor Protocol)**: Sebelum menentukan target atau strategi, audit data riil 3–6 bulan terakhir melalui `calculate_cp_3_12` + `get_activities` + `get_fitness_chart` (`lastTestDate <= 90` hari, volume konsisten `unique running days`, dan CTL 90 hari). Jangan memakai *PB* lama atau target impian.
- **Rule 2 (Novice Ban on Full Marathon)**: Jika atlet terklasifikasi di **Level 0 atau Level 1** (`fullMarathonAllowed: false`), **TOLAK secara santun** persiapan atau target Full Marathon; arahkan membangun basis volume `40–50 km/minggu` via Build / 5K / 10K hingga mencapai **Level 2/3 (`CTL >= 35`)**.
- **Rule 5 (Tropical Heat Pacing)**: Pada lomba/long run suhu `> 22°C` atau `> 90 menit`, jadikan pita daya (`% CP`, mulai di batas aman seperti `70–74% CP` untuk Easy base) sebagai kendali utama daripada memaksakan target pace.

### Tahap 2: Pengambilan Baseline MCP, Prediksi Waktu Tempuh & Penyesuaian Beban
- Ambil profil fisiologis dan kebugaran terkini langsung dari MCP:
  1. `get_athlete_profile` → ekstrak **Critical Power (`ftp`)** dan profil HR.
  2. `get_fitness_chart` (`startDate` 90 hari lalu & `endDate` hari ini `YYYY-MM-DD`) → ekstrak **`ctl`** dan **`tsb`** terkini.
  3. `get_wellness_data` → ekstrak **`weight`** (kg) terkini.
  4. `get_gear_list` → pilih sepatu race day aktif.
  5. `calculate_vdot` (jika skor **VDOT** belum diberikan langsung oleh atlet).
- Panggil MCP tool `predict_race_time` dengan parameter `vdot`, `targetDistanceKm` (misal `10`), `ctl`, dan `tsb` dari langkah di atas.
- Terapkan penalti iklim tropis panas/lembap ($+3\text{ s/d }+5\%$ waktu tempuh untuk suhu $> 28^\circ\text{C}$).

### Tahap 3: Penyusunan Jadwal Tapering (*A/B/C Taper Plan*)
- Panggil MCP tool `calculate_taper_plan` dengan `raceDate` (`YYYY-MM-DD`), `currentCtl`, `currentTsb`, serta `racePriority` (`"A"` | `"B"` | `"C"`) dan opsional `taperWeeks` (`2` atau `3` untuk A-Race):
  - **Full Taper (A-Taper 10–14 Hari)**: Volume mingguan turun 20–40%, namun **frekuensi hari lari tetap dipertahankan** agar sistem neuromuskular tetap terstimulasi. Potong durasi repetisi kerja menjadi setengahnya (misal Sub-T $6 \times 6'$ menjadi $6 \times 3'$, *strides* $10\times$ menjadi $5\times$).
  - **Mini Taper (B-Taper 4–6 Hari)**: Hilangkan interval VO2max keras dan kurangi volume 15%.

### Tahap 4 & 5: Pacing Split Dinamis, Nutrisi Gel Energi & Hidrasi Tropis
- Panggil MCP tool `calculate_race_fueling` dengan `raceDistanceKm`, `predictedTimeMinutes` (dari `predict_race_time`), `athleteWeightKg` (dari `get_wellness_data`), `temperatureCelsius`, `relativeHumidityPct`, `criticalPowerWatts` (dari `get_athlete_profile`), dan `vdot`:
  - **Strategi Pacing (`pacingStrategy`)**: Ambil langsung pembagian segmen lintasan, target pace, serta target `% CP` dan Watt dari output `calculate_race_fueling` (disesuaikan otomatis untuk 5K, 10K, HM, FM, atau jarak kustom).
  - **Jadwal Gel Dinamis (`fuelingSchedule`, `gelCount`, & `totalCarbsPlannedGrams`)**: Ikuti jumlah sachet dan waktu konsumsi tepat sesuai output `calculate_race_fueling` berbasis durasi lomba (misal ~1 sachet untuk 5K, ~2 sachet untuk 10K, ~4 sachet untuk HM, ~6 sachet untuk FM; produk default EJ Sport 30g karbohidrat/sachet, rasio ramah lambung).
  - **Hidrasi & Elektrolit Tropis (`estimatedSweatRateMlPerHour`, `targetFluidIntakeMlPerHour`, `targetSodiumMgPerHour`, & `fluidMl` pada `fuelingSchedule`)**: Sesuaikan target cairan per pos (100–150 ml dingin/isotonik per water station) dengan rekomendasi laju keringat dan batas hiponatremia dari `calculate_race_fueling`.

---

## 2. Format Output Strategi (/strategi-lomba)

Sajikan strategi perlombaan dalam Bahasa Indonesia dengan format berikut:

```markdown
# 🏁 Rencana Strategis & Eksekusi Perlombaan
**Nama Perlombaan**: [Nama Lomba & Jarak] | **Tanggal Hari H**: [DD Bulan YYYY]
**Klasifikasi Lomba**: [🥇 A-Race (Target Puncak) / 🥈 B-Race (Tune-Up) / 🥉 C-Race (Gladi Resik)]
**Target Sasaran**: [Target Waktu Tempuh & Pace] | **Sepatu**: [Sepatu Race Day dari `get_gear_list`]

---

### 1. Prediksi Waktu Tempuh & Sasaran Realistis
- **Prediksi Waktu Bersih**: **[JJ:MM:DD]** (Pace rata-rata: **[X:XX /km]**)
- **Target RPE Saat Finish**: **[RPE 9–10 (All-out) / RPE 8–9 / RPE 6–7 (Training)]**
- **Penyesuaian Cuaca Tropis**: [Estimasi penalti suhu & kelembapan]

---

### 2. Protokol Tapering Menjelang Lomba
- **Jenis Taper**: [A-Taper 10–14 Hari / B-Taper 4–6 Hari / C-Taper No Taper]
- **Jadwal 7 Hari Terakhir (Race Week)**:
  - *H-6*: Easy Run Santai [XX mnt]
  - *H-4*: Sesi Sentuhan Sub-T Ringan ($4 \times 3\text{ mnt}$ @ 85–88% CP / [XXX] W)
  - *H-2*: Istirahat Total / Mobilitas McGill Big 3
  - *H-1*: Shakeout Run 15–20 mnt + 4x Strides Pendek

---

### 3. Matriks Pacing Berbasis Daya (Dari `calculate_race_fueling`)
| Segmen Lomba | Target Pace | Target Daya (% CP) | Instruksi Taktis & Mental |
| :--- | :---: | :---: | :--- |
| **[Segmen 1 dari MCP]** | [paceRangeFormatted] | **[Min – Max] W** ([% CP]) | [focus dari `pacingStrategy`] |
| **[Segmen 2 dari MCP]** | [paceRangeFormatted] | **[Min – Max] W** ([% CP]) | [focus dari `pacingStrategy`] |
| **[Segmen 3 dari MCP]** | [paceRangeFormatted] | **[Min – Max] W** ([% CP]) | [focus dari `pacingStrategy`] |

---

### 4. Jadwal Nutrisi Gel Energi & Hidrasi (Dari `calculate_race_fueling`)
- **H-2 Jam Pra-Start**: Sarapan karbohidrat mudah cerna + cairan sesuai target hidrasi pra-lomba.
- **Total Kebutuhan Gel**: **[`gelCount`] Sachet ([`totalCarbsPlannedGrams`]g Karbo)**
- **Hidrasi & Elektrolit Per Jam**: Cairan **[`targetFluidIntakeMlPerHour`] ml/jam** (estimasi keringat [`estimatedSweatRateMlPerHour`] ml/jam) | Natrium **[`targetSodiumMgPerHour`] mg/jam**
- **Jadwal Gel & Cairan Dinamis (`fuelingSchedule`)**:
  - *Pra-Start*: **[Milestone pra-start dari `fuelingSchedule`]** + cairan `fluidMl` sesuai jadwal.
  - *Selama Lomba*: **[Milestone `gelNumber` & `timeMinute` dari `fuelingSchedule`]** (cegah dehidrasi & hiponatremia).
```
