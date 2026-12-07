# Running Coach AI — Panduan Konfigurasi (6 Modul Terpadu)

Folder `.agents/` berisi konfigurasi **Antigravity Agent** (skills & rules) untuk membangun Running Coach AI berbasis sains lari terintegrasi (*Norwegian Singles, John Hadd, Steve Magness, Steve Palladino, dan Faris Salman*) yang mengambil data langsung secara dinamis dari Intervals.icu & Garmin Connect via MCP.

---

## 🏛️ Fondasi Konstitusi & Aturan (Context Memory & Rules)

Seluruh logika kepelatihan, batasan fisiologis, dan guardrail keselamatan diatur di dalam direktori [`.agents/rules/`](rules/):

1. **[`project-context.md`](rules/project-context.md)**: *Single source of truth* memori proyek — tech stack MCP, arsitektur sistem, panduan ekstraksi profil fisiologis dinamis via MCP (`get_athlete_profile`, `get_wellness_data`, `get_gear_list`), protokol iklim tropis, dan **5 Red Flags Terpadu (+ Flag 6 LBP Guard)**.
2. **[`norwegian-singles-guardrails.md`](rules/norwegian-singles-guardrails.md)**: Batas metodologis — kontrol durasi waktu NSA (75–80% Easy / 20–25% Sub-T, 85–95% CP), guardrail mekanik jarak `/jadwal-minggu`, progresi bertahap, dan *Split Activity Strides*.

---

## ⚡ 6 Modul Interaktif Terpadu (Slash Commands)

Arsitektur skills disusun menjadi **6 Modul Terpadu** sesuai siklus latihan nyata pelari (*Runner's Real Journey*):

```text
.agents/skills/
├── 🩺 cek-kesiapan/      → /cek-kesiapan     (Pagi / Pra-Lari)
├── 🏃 lapor-lari/        → /lapor-lari       (15–30 Menit Pasca-Lari)
├── 📅 jadwal-minggu/     → /jadwal-minggu    (Akhir Pekan / Mingguan)
├── 🔬 kalibrasi-atlet/   → /kalibrasi-atlet  (Periodik Tiap 4–8 Minggu)
├── 🏁 strategi-lomba/    → /strategi-lomba   (Musim Lomba & Tapering)
└── 🏋️ panduan-kekuatan/  → /panduan-kekuatan (Kekuatan & Proteksi Struktur)
```

---

### 1. `/cek-kesiapan` — Evaluasi Kesiapan Harian & Dasbor Kebugaran
**Tujuan**: Menggabungkan evaluasi skor pemulihan (0–100% Hijau/Kuning/Merah), dasbor status latihan (CTL, ATL, TSB, ACWR, Ramp Rate), audit **5 Red Flags Kelelahan Terpadu**, serta **Flag 6 LBP Guard**.
```text
/cek-kesiapan
```

---

### 2. `/lapor-lari` — Laporan Pasca-Sesi Lari Komprehensif
**Tujuan**: Analisis menyeluruh pasca-lari: kepatuhan daya (`% CP` dinamis) dan batas Sub-Threshold Copeland (`85–95% CP`), dekomposisi repetisi & waktu istirahat, analisis efisiensi jantung (*Aerobic Decoupling & Cardiac Drift* `analyze_cardiac_drift` & `garmin_get_activity_details`), serta koreksi stres termal tropis.
```text
/lapor-lari
/lapor-lari RPE: 6/10 | Sepatu: [Nama Sepatu] | Catatan: Napas terkontrol, kaki segar.
```

---

### 3. `/jadwal-minggu` — Perencanaan Jadwal & Anggaran Mingguan
**Tujuan**: Memadukan guardrail jarak 42 hari Faris Salman & Steve Palladino (`+3–8%`, plafon Long Run $\min(\text{Palladino } 3\times,\, \text{Frandsen } 104\%)$) sebagai batas keamanan mekanik dengan kontrol durasi Norwegian Singles (75–80% Easy / 20–25% Sub-T, blok adaptif 3-1 deload `-10%` s.d. `-25%`), serta menerbitkan jadwal ke kalender Intervals.icu via Teks DSL.
```text
/jadwal-minggu
/jadwal-minggu target=6h
```

---

### 4. `/kalibrasi-atlet` — Pusat Kalibrasi Kebugaran & Diagnosa Aerobik
**Tujuan**: Menghitung VDOT Jack Daniels (`calculate_vdot`), memperbarui zona pace, menghasilkan matriks interval Sub-Threshold Copeland (`calculate_nsa_matrix`), memetakan zona detak jantung absolut John Hadd (`calculate_hadd_zones`), mendiagnosis *Aerobic Gap* (`diagnose_aerobic_base`), dan mengaudit zona Garmin Connect (`garmin_get_heart_rate_zones`).
```text
/kalibrasi-atlet
/kalibrasi-atlet 5k 24:30
```

---

### 5. `/strategi-lomba` — Strategi Perlombaan, Tapering, & Nutrisi Energi
**Tujuan**: Menerapkan hierarki prioritas A/B/C Race, jadwal tapering (`calculate_taper_plan`), serta pacing split dinamis (`% CP`) dan jadwal gel/hidrasi dari `calculate_race_fueling`.
```text
/strategi-lomba 10k 2026-11-15 A-Race
```

---

### 6. `/panduan-kekuatan` — Latihan Kekuatan & Stabilitas Tulang Belakang
**Tujuan**: Panduan sesi kekuatan fungsional 22–25 menit berbasis prinsip Steve Magness (*"Hard Days Hard, Easy Days Easy"*), protokol stabilisasi tulang belakang **McGill Big 3**, penguatan rantai kinetik (*Soleus*, *Hamstrings*, *Hip Flexors*), dan *micro-dosing* 3–5 menit pra-lari.
```text
/panduan-kekuatan
/panduan-kekuatan mcgill
/panduan-kekuatan micro
```

---

## 🚀 Cara Menggunakannya

1. Buka percakapan Antigravity di folder proyek ini; seluruh **6 Modul Terpadu** akan otomatis terdeteksi sebagai slash commands.
2. Pastikan konfigurasi MCP server `intervals-icu` (dan opsional `garmin-connect`) telah aktif.
3. Gunakan perintah sesuai ritme harian dan mingguan latihan Anda (`/cek-kesiapan`, `/lapor-lari`, `/panduan-kekuatan`, `/jadwal-minggu`, `/kalibrasi-atlet`, `/strategi-lomba`).
