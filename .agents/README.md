# Running Coach AI — Panduan Konfigurasi (6 Modul Terpadu)

Folder `.agents/` berisi konfigurasi **Antigravity Agent** (skills & rules) untuk membangun Running Coach AI personal berbasis sains lari terintegrasi (*Norwegian Singles, John Hadd, Steve Magness, Steve Palladino, dan Coach Faris Salman*) yang mengambil data langsung dari Intervals.icu via MCP.

---

## 🏛️ Fondasi Konstitusi & Aturan (Context Memory & Rules)

Seluruh logika kepelatihan, batasan fisiologis, dan guardrail keselamatan diatur di dalam direktori [`.agents/rules/`](rules/):

1. **[`project-context.md`](rules/project-context.md)**: *Single source of truth* memori proyek — tech stack MCP, arsitektur sistem, panduan ekstraksi profil fisiologis dinamis via MCP (`get_athlete_profile`, `get_wellness_data`, `get_gear_list`), protokol iklim tropis, dan kategori alas kaki.
2. **[`norwegian-singles-guardrails.md`](rules/norwegian-singles-guardrails.md)**: Batas biologis mutlak — rem laktat Sub-T (`85–95% CP`), batas atas dilarang (`> 104% CP`), aturan durasi 75/25, dan pengawalan celah aerobik (*Aerobic Gap*).
3. **[`analisis-keterkaitan-knowledge-base.md`](rules/analisis-keterkaitan-knowledge-base.md)**: Sintesis akbar keterkaitan 7 pilar ilmu, peta logika tiga lapisan (WHY/WHAT/HOW), dan perbandingan metodologi.

---

## ⚡ 6 Modul Interaktif Terpadu (Slash Commands)

Arsitektur skills telah direkayasa ulang (*re-engineered*) menjadi **6 Super-Skills Terpadu** yang berpusat pada momen nyata aktivitas atlet (*Runner's Real Journey*):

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
**Kapan Digunakan**: Setiap pagi hari sebelum memulai aktivitas / latihan.  
**Tujuan**: Menggabungkan evaluasi skor pemulihan (0–100% Hijau/Kuning/Merah), dasbor status latihan setara Garmin (CTL, ATL, TSB, ACWR, Ramp Rate), audit **5 Red Flags Kelelahan Terpadu**, serta **Flag 6 LBP Guard** untuk perlindungan kurva tulang belakang *flat lumbar*.  
**Perintah**:
```text
/cek-kesiapan
```

---

### 2. `/lapor-lari` — Laporan Pasca-Sesi Lari Komprehensif
**Kapan Digunakan**: 15–30 menit setelah menyelesaikan sesi latihan lari.  
**Tujuan**: Analisis menyeluruh satu pintu pasca-lari: kepatuhan daya (% CP) dan batas Sub-Threshold Copeland (`85–95% CP`), dekomposisi repetisi & waktu istirahat, analisis efisiensi jantung (*Aerobic Decoupling & Cardiac Drift* $H_1$ vs $H_2$), serta koreksi stres termal tropis.  
**Perintah**:
```text
/lapor-lari
```
*(Opsional dengan catatan atlet)*:
```text
/lapor-lari RPE: 6/10 | Sepatu: [Nama Sepatu] | Catatan: Napas terkontrol, kaki segar.
```

---

### 3. `/jadwal-minggu` — Perencanaan Jadwal & Anggaran Mingguan
**Kapan Digunakan**: Setiap akhir pekan (Minggu malam atau Senin pagi).  
**Tujuan**: Memadukan guardrail jarak 42 hari Faris Salman & Steve Palladino (+3–8%, plafon Long Run $\min(\text{Palladino } 3\times,\, \text{Frandsen } 104\%)$) sebagai batas keamanan mekanik dengan kontrol durasi Norwegian Singles (75–80% Easy / 20–25% Sub-T, blok adaptif 3-1 deload -10% s.d. -25%), serta menerbitkan jadwal ke kalender Intervals.icu via Teks DSL.  
**Perintah**:
```text
/jadwal-minggu
```
*(Atau dengan target kustom)*:
```text
/jadwal-minggu target=6h
```

---

### 4. `/kalibrasi-atlet` — Pusat Kalibrasi Kebugaran & Diagnosa Aerobik
**Kapan Digunakan**: Setiap 4–8 minggu setelah tes lapangan, time trial, atau lomba resmi.  
**Tujuan**: Mengaudit validitas tes/lomba 0–90 hari dan klasifikasi Level GAGAL v3 via `calculate_cp_3_12` (termasuk prediksi target 12' dari 10s + 3' dan isolasi brand Garmin vs Stryd), menghitung VDOT Jack Daniels, memperbarui zona pace lari, menghasilkan matriks interval Sub-Threshold Copeland (5–25s lebih lambat dari Threshold), memetakan zona detak jantung absolut John Hadd ($\text{HR}_{\max}-50$ dan $-35$), serta mendiagnosis celah defisiensi aerobik (*Aerobic Gap* AnT vs AeT & Horwill's Rule).  
**Perintah**:
```text
/kalibrasi-atlet
```
*(Atau dengan hasil tes)*:
```text
/kalibrasi-atlet 5k 24:30
```

---

### 5. `/strategi-lomba` — Strategi Perlombaan, Tapering, & Nutrisi Energi
**Kapan Digunakan**: 1–4 minggu menjelang ajang lomba hingga pagi hari perlombaan.  
**Tujuan**: Menerapkan manajemen prioritas A/B/C Race Faris Salman, menyusun jadwal tapering ilmiah (A-Taper 10–14 hari / B-Taper 4–6 hari), memproyeksikan split pacing berbasis daya (% CP), serta jadwal asupan EJ Sport Energy Gel (30g carb) dan hidrasi iklim tropis.  
**Perintah**:
```text
/strategi-lomba 10k 2026-11-15 A-Race
```

---

### 6. `/panduan-kekuatan` — Latihan Kekuatan & Stabilitas Tulang Belakang
**Kapan Digunakan**: 2 kali seminggu pada hari sesi kualitas (Selasa & Jumat sore) serta aktivasi harian pra-lari.  
**Tujuan**: Panduan sesi kekuatan fungsional 22–25 menit berbasis prinsip Steve Magness (*"Hard Days Hard, Easy Days Easy"*), protokol stabilisasi tulang belakang **McGill Big 3** bebas fleksi kompresif untuk kurva *flat lumbar*, penguatan otot Soleus (beban 6–8x berat badan), dan *micro-dosing* 3–5 menit pra-lari.  
**Perintah**:
```text
/panduan-kekuatan
/panduan-kekuatan mcgill
/panduan-kekuatan micro
```

---

## 🚀 Cara Menggunakannya

1. Buka percakapan Antigravity di folder proyek ini. Seluruh **6 Modul Terpadu** akan otomatis terdeteksi sebagai slash commands.
2. Gunakan perintah sesuai ritme harian Anda:
   - **Pagi sebelum lari**: Ketik `/cek-kesiapan`.
   - **Setelah selesai lari**: Ketik `/lapor-lari`.
   - **Hari Selasa/Jumat sore**: Ketik `/panduan-kekuatan`.
   - **Minggu malam**: Ketik `/jadwal-minggu`.
   - **Setelah tes kebugaran berkala**: Ketik `/kalibrasi-atlet`.
   - **Menjelang lomba**: Ketik `/strategi-lomba`.
