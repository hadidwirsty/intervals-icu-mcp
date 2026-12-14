---
name: jadwal-minggu
description: Perencanaan jadwal latihan sepekan terpadu — kalkulasi budget jarak 42 hari Faris Salman/Palladino, alokasi pola blok 3-1, pembagian sesi Norwegian Singles, dan penerbitan satu-klik ke kalender Intervals.icu via DSL.
---

# /jadwal-minggu — Perencanaan Jadwal & Anggaran Mingguan Terpadu

Skill ini adalah **pusat komando perencanaan sepekan (*One-Stop Weekly Engine*)**. Menghubungkan rumus anggaran beban ilmiah Coach Faris Salman & Steve Palladino dengan pola periodisasi mikroblok klasik 3-1 dan eksekusi penerbitan jadwal ke kalender Intervals.icu via Teks DSL.

---

## 1. Alur Kerja Perencanaan 4 Tahap

Saat perintah `/jadwal-minggu` dijalankan:

### Tahap 1: Hitung Anggaran Jarak (*Weekly Budgeting*)
1. Panggil `get_athlete_profile` (ekstrak CP, Max HR, LTHR, `threshold_pace` terkini), `get_gear_list` (rotasi sepatu aktif & jarak tempuh), dan `get_activities` dengan `startDate`, `endDate` (`YYYY-MM-DD`), dan `limit: 200` (karena default `limit` adalah `10`) untuk rentang 42 hari terakhir dan 90 hari terakhir.
   - **Hitung Hari Lari Unik (`unique running days/wk`)**: Kelompokkan aktivitas lari berdasarkan tanggal kalender unik, bukan jumlah file aktivitas mentah, supaya sesi *Split Activity Strides* tidak menggelembungkan hitungan frekuensi mingguan.
   - **Cek Validitas CP (`calculate_cp_3_12`)**: Jika tes 3'/12' atau lomba 5K/10K terakhir berusia `> 90` hari, tandai perlunya menjadwalkan **Split Test Week 3'/12'** pada pekan Deload/Maintenance terdekat (`Testing 3'` Selasa & `Testing 12'` Sabtu, masing-masing diawali **3-Step Primer**).
2. Hitung budget melalui MCP tool `calculate_weekly_budget` (`mode: "distance"`, `avgDailyLoad` = rata-rata km/hari 42 hari, `targetRampPct`: `3`–`8`, `ninetyDayMaxLrKm` = LR terjauh 90 hari) — atau `mode: "duration"` (`targetHours`, `qualitySessionsCount`):
   - **Rata-rata Jarak Harian 42 Hari** ($\text{km/hari}$).
   - **Baseline Mingguan**: $\text{Rata-rata 42 Hari} \times 7\text{ hari}$.
   - **Plafon Mingguan Main Aman (+3% s/d +8%)**: $\text{Baseline} \times 1.03\text{ s/d }1.08$.
3. Tentukan Plafon Lari Tunggal Aman:
   - **Plafon Long Run**: Ambil nilai terkecil $\min(3 \times \text{rata-rata 42 hari},\, 1.04 \times \text{LR terjauh 90 hari})$ untuk mencegah *excessive single run*.
   - **Plafon Sesi Workout Harian**: $1.1 - 1.3 \times \text{rata-rata 42 hari}$ (mencakup warmup, repetisi, rest, dan cooldown).
   - **Sisa Budget**: Dialokasikan untuk *Easy Runs* harian dan *Strides* (1–5% durasi).
4. **Audit Beban Non-Lari Garmin (`garmin_get_steps_range` & `garmin_get_daily_summaries_range`)**:
   - Panggil data langkah dan ringkasan harian (`startDate`, `endDate` berformat `YYYY-MM-DD`, rentang 7–14 hari terakhir; gunakan `mode: "compact"` untuk `garmin_get_daily_summaries_range`) guna mengevaluasi beban gerak non-lari atlet. Jika rata-rata langkah non-lari tinggi ($> 12.000$ langkah/hari), ambil batas bawah plafon mingguan (+3% bukan +8%) demi mencegah *overuse injury*.

### Tahap 2: Tentukan Posisi Minggu dalam Siklus 3-1
Tentukan apakah minggu ini berada pada:
- 🔵 **Minggu 1: Baseline (0%)** — Membiasakan tubuh dengan kapasitas baru.
- 🟢 **Minggu 2: Build Pertama (+5%)** — Progresi volume aman.
- 🟢 **Minggu 3: Build Kedua (+5% s/d +8%)** — Akumulasi jika pemulihan prima.
- 🔵 **Minggu 4: Deload Adaptif (-10% s.d. -25% dari Baseline)** — Pemulihan aktif (potong durasi kerja Sub-T ~50% dan pertahankan frekuensi hari lari).

### Tahap 3: Susun Tata Letak Jadwal Mingguan (5 Hari Lari & Guardrail GAGAL v3)
Terapkan **3 Aturan Emas Tata Letak Jadwal Faris Salman**:
1. Long Run dan Workout **JANGAN berturut-turut** (jeda minimal **48–72 jam** antar hard sessions).
2. Selalu ada hari **Rest atau Easy setelah Long Run dan Workout**.
3. Jarak dari Long Run ke Workout berikutnya **minimal 2 hari easy/rest** (Workout jatuh di hari ke-3 pasca-LR).
4. **Penjadwalan Strength Training (Bakken & Magness)**: ST dijadwalkan pada **hari yang sama dengan Sub-Threshold (Selasa & Jumat sore)** untuk melindungi hari Easy murni untuk pemulihan (*Keep Hard Days Hard, Easy Days Easy*).
5. **5 Direktif Perlindungan GAGAL v3**:
   - **Proteksi Level 1**: Jika atlet berada di **Level 1**, **DILARANG** memakai template NSA (yang baru dimulai di Lv 2/3+), interval supra-threshold/VO₂max, maupun *flying sprints* `150–180%`; gunakan fondasi aerobik (`65–78% CP`), *FTP Fartleks* (`4–6x1m`), dan `4x15s Flat Strides` sesuai track `Lv 1 v3`.
   - **Rule D2 (Neuromuscular XOR Gate)**: Dilarang menjadwalkan strides/sprints di hari yang sama dengan hard intervals; pilih salah satu antara *hill sprints* atau *flat strides*, jangan ditumpuk.
   - **Rule D4-W & `SPR <= 1.10`**: Patuhi plafon share durasi Long Run (`<= 30%` 5K/10K/Build, `<= 35%` HM, `<= 33.5%` FM Lv 4, `<= 39–39.5%` FM Lv 3), `LR TSS <= 300% CTL` hari sebelumnya, dan kenaikan durasi LR maksimal `+10%/minggu`.
   - **Rule 5 (Tropical Heat Pacing)**: Di suhu panas `> 22°C` atau durasi `> 90 menit`, arahkan Easy/Long Run ke batas bawah Zone 1 (`70–74% CP`) dan jangan mengejar pace.
   - **A Missed Workout Is Gone**: Jangan pernah menumpuk sesi yang terlewat ke hari berikutnya atau memindahkan hard workout ke hari istirahat total.

Contoh Layout Standar (gunakan nama sepatu aktif dari `get_gear_list` sesuai kategorinya):
- **Senin**: Istirahat Total / Mobilitas Ringan (*Rest Day*).
- **Selasa**: Sesi Kualitas Sub-Threshold (Pagi) + Strength Training Penuh 22–25m (Sore).
- **Rabu**: Easy Aerobic Run Santai (Pagi) — Kategori: Daily Cushion Easy Trainer.
- **Kamis**: Istirahat Total (*Rest Day*).
- **Jumat**: Sesi Kualitas Sub-Threshold Pendek (Pagi) + Strength Training Penuh 22–25m (Sore).
- **Sabtu**: Easy Shakeout Run Santai (Pagi) $\rightarrow$ Simpan, lalu *Split Activity Strides* 5x 12–15s (r: 45–60s walk pasif) — Kategori: Max Cushion Recovery / Barefoot.
- **Minggu**: Long Aerobic Run Pure Easy (Pagi) — Kategori: Barefoot / Daily Cushion Easy Trainer.

### Tahap 4: Penerbitan ke Kalender Intervals.icu
*(Opsional: panggil `generate_weekly_plan` dengan `startDateMonday`, `targetHours`, `qualitySessionsCount` untuk kerangka draf; catatan: `generate_weekly_plan` menghasilkan tata letak 6 hari lari serta Teks DSL `% power, % HR` — sebelum memanggil `create_running_workout`, sesuaikan ke pola **5 hari lari** atlet dengan Kamis Rest Total dan konversi langkah DSL ke **Pure Pace Only (`% pace`)** dari `calculate_pace_zones` / `calculate_nsa_matrix`).* Tawarkan draf tabel jadwal kepada atlet. Jika disetujui, panggil MCP tool `create_running_workout` (`name`, `description` Teks DSL, `startDate` `YYYY-MM-DD`, opsional `startTime` `HH:MM`, `workoutType: "Run"`) untuk masing-masing hari guna menerbitkan sesi ke kalender atlet.

---

## 2. Parameter Zona Daya & Pace Dinamis (MCP)

Hitung seluruh batas daya dari CP aktif `get_athlete_profile` dan ekstrak target pace repetisi dari `calculate_nsa_matrix`:
- **Easy Run**: Daya $\le 77\% - 80\%$ CP | HR $\le \text{HR}_{\max} - 50\text{ bpm}$ | RPE 2–3.
- **Long Run**: Daya $\le 75\%$ CP | HR $\le \text{AeT}$ | RPE 3.
- **Sub-Threshold (Copeland)**: Daya **$85\% - 95\%$ CP** *(opsi `calculate_nsa_matrix` 3m/1m dapat mencapai 96–99% CP dengan RPE ketat 5–6)* | HR $< 87\text{--}91\%$ LTHR | RPE 5–6.
  - *Fast (3–4m / Card A)*: Pace dari `calculate_nsa_matrix` (5–10s/km lebih lambat dari Threshold) | Istirahat: 30–60 detik jalan santai.
  - *Medium (4–6m / Card B)*: Pace dari `calculate_nsa_matrix` (10–15s/km lebih lambat dari Threshold) | Istirahat: 60–90 detik jalan santai.
  - *Long (10–12m / Card C)*: Pace dari `calculate_nsa_matrix` (15–25s/km lebih lambat dari Threshold) | Istirahat: 90–120 detik jalan santai.
- **Strides (Split Activity Sabtu)**: 5 repetisi akselerasi 12–15 detik dengan istirahat penuh 45–60 detik jalan/berdiri pasif (dipisah dari aktivitas Easy Shakeout).

---

## 3. Format Output Perencanaan (/jadwal-minggu)

Sajikan rancangan jadwal sepekan dalam Bahasa Indonesia dengan format berikut:

```markdown
# 📅 Rancangan Jadwal & Anggaran Latihan Sepekan
**Pekan Ke-**: [Nomor Pekan, misal: Pekan 43 (19–25 Oktober 2026)]
**Fase Latihan**: [Pure Base Building / Build / Taper] | **Siklus Blok**: [M1 Baseline / M2 Build / M3 Build / M4 Deload]

---

### 1. Anggaran Jarak & Beban Mingguan (Faris Salman & Palladino)
- **Baseline 42 Hari Terakhir**: **[XX.X] km/minggu** ([X.X] km/hari)
- **Target Minggu Ini**: **[XX.X] km** ([0% Baseline / +5% Build / -10% Deload])
- **Plafon Long Run Maksimal**: **[XX.X] km** ($\min(\text{Palladino } 3\times,\, \text{Frandsen } 104\%)$)
- **Plafon Sesi Workout Maksimal**: **[X.X] km** ($1.1–1.3\times$ rata-rata harian)
- **Alokasi Easy Runs**: **[XX.X] km** dibagi ke [X] hari santai.

---

### 2. Matriks Rencana Jadwal Harian
| Hari | Menu Latihan & Kategori | Durasi / Jarak | Target Intensitas | Pasangan Sepatu | Catatan Khusus |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Senin** | Istirahat Total (*Rest*) | — | — | — | Pemulihan pasca-Long Run |
| **Selasa** | Sub-Threshold (Card A/B) + ST | [XX mnt] | 85–95% CP ([Min–Max] W) | [Sepatu Sub-T dari `get_gear_list`] | ST Sore: McGill Big 3 + Kaki |
| **Rabu** | Easy Aerobic Base | [XX mnt] | ≤ 77% CP (≤ [Max] W, HR ≤ [Max]) | [Sepatu Daily Easy dari `get_gear_list`] | Lolos Talk Test penuh |
| **Kamis** | Istirahat Total (*Rest*) | — | — | — | Jeda pemulihan tengah pekan |
| **Jumat** | Short Sub-T + ST | [XX mnt] | 85–95% CP ([Min–Max] W) | [Sepatu Sub-T / Speed dari `get_gear_list`] | ST Sore: Hip Flexor + Core |
| **Sabtu** | Shakeout + Split Strides | [XX mnt] + 5x 12–15s | ≤ 72% HRmax (Zona 1, RPE 2) | [Sepatu Recovery / Barefoot dari `get_gear_list`] | Simpan Shakeout dulu, lalu Strides terpisah |
| **Minggu**| Long Aerobic Run | [XX mnt] | ≤ 75% CP (≤ [Max] W, HR ≤ [AeT]) | [Sepatu Long Easy dari `get_gear_list`] | Durasi bertahap, no drift |

---

### 3. Distribusi Durasi Intensitas (Norwegian Singles 75/25)
- 🟢 **Easy & Long Aerobic**: **[XX]%** (Target: 75–80%)
- 🟡 **Sub-Threshold Quality**: **[XX]%** (Target: 20–25%, bergeser ke 20–22% pada volume tinggi)
- 🔴 **Strides / Neuromuscular (Split Activity)**: **[XX]%** (Opsional, < 5%)

---

### 4. Konfirmasi Publikasi ke Kalender
Apakah Anda menyetujui rancangan di atas untuk diterbitkan langsung ke kalender Intervals.icu Anda?  
*(Ketik **"Setuju / Terbitkan"** untuk sinkronisasi otomatis via Teks DSL).*
```
