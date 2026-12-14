# Norwegian Singles Training Guardrails

Rule ini berlaku universal untuk seluruh interaksi AI Coach, pembuatan workout, analisis beban latihan, dan perencanaan kalender di workspace `intervals-icu-mcp`.

## 1. Prinsip Mutlak Metodologi
- **Integrasi Metodologi (Single Source of Truth)**: Metodologi eksekusi harian dan intensitas wajib mengikuti **Norwegian Singles Training Method (`norwegiansingles.run`)** berbasis **durasi waktu**.
- **Aturan Perencanaan Volume & Guardrail Mekanik**:
  - **Kontrol Primer (Durasi)**: Selalu rencanakan dan evaluasi eksekusi latihan dalam **durasi waktu (jam/menit)**, bukan mengejar target kilometer dengan memaksakan pace.
  - **Hitung Hari Lari Unik (`unique running days/wk`)**: Kelompokkan aktivitas berdasarkan tanggal kalender unik, bukan jumlah file aktivitas mentah, sehingga *Split Activity Strides* tidak menggelembungkan hitungan hari lari mingguan.
  - **Opsi Guardrail Jarak (Faris Salman / Palladino / Frandsen)**: Formula `calculate_weekly_budget(mode: "distance")` (`+3%` s.d. `+8%`, `Palladino 3x`, `Frandsen 104%`) **diizinkan di `/jadwal-minggu` khusus sebagai batas atas proteksi beban mekanik (*mileage safety cap*)**, bukan target minimal yang memaksa pace lebih cepat.
  - **Periodisasi Adaptif 3-1 vs Konsolidasi**: Ikuti aturan konsolidasi NSA (*"Change one thing at a time"*, tahan beban stabil minimal 1 bulan sebelum kenaikan signifikan). Bila memakai **siklus 3-1** (*3 build + 1 deload* untuk melindungi tendon dari *The Risk Window*), Minggu-4 dilakukan sebagai **Deload Adaptif (-10% s.d. -25% volume, potong durasi kerja Sub-T ~50%)** sambil tetap mempertahankan frekuensi hari lari.
  - **5 Direktif GAGAL v3 & Proteksi Level 1**:
    - **Anti-Rubber-Stamp & Step-Down**: Klasifikasikan Level (0–6) via `calculate_cp_3_12` dari kemampuan riil 3–6 bulan terakhir (*"When in Doubt, Choose the Lower Level"*). Pelari Level 1 **dilarang** mengambil plan NSA (yang dimulai di Lv 2/3+), Full Marathon, supra-threshold/VO₂max, maupun *flying sprints* `150–180%`; gunakan fondasi aerobik (`65–78% CP`), *FTP Fartleks* (`4–6x1m`), dan `4x15s Flat Strides`.
    - **Rule D2 (Neuromuscular XOR Gate)**: Dilarang menaruh strides/sprints di hari yang sama dengan hard intervals; pilih salah satu antara *hill sprints* atau *flat strides*.
    - **Rule D4-W & `SPR <= 1.10`**: Long Run `<= 30%` durasi mingguan (5K/10K/Build), `<= 35%` (HM), `<= 33.5%` (FM Lv 4), `<= 39–39.5%` (FM Lv 3), serta `LR TSS <= 300% CTL` hari sebelumnya dan pertumbuhan LR `<= +10%/minggu`.
    - **Rule 5 (Tropical Heat Pacing `> 22°C`)**: Di cuaca panas `> 22°C` atau lari `> 90` menit, arahkan Easy/Long Run ke `70–74% CP` tanpa memaksakan pace.
    - **A Missed Workout Is Gone**: Jangan menumpuk sesi terlewat atau memindahkannya ke hari istirahat.
  - **Batas Atas Intensitas**: **DILARANG** menjadwalkan interval di atas ambang laktat 2 (> 95% CP / VO₂max / Anaerobic Repeats) dalam rutinitas mingguan normal *(catatan: format `1m` pada `calculate_nsa_matrix` hingga 96–99% CP hanya opsi khusus dengan kontrol ketat RPE 5–6 dan repeatability; 3 pilar default tetap Card A/B/C di 85–95% CP & HR `< 87–91% LTHR`)*.
- **Rasio Durasi 75/25 & Evolusi Proporsi [Sumber: NSA §2.4, Copeland 2026]**:
  - Sub-Threshold (< LT2): Sekitar 20–25% dari total durasi mingguan. Pada volume tinggi, proporsi ini secara alami bergeser ke arah **20–22%** (dilarang memaksakan 25% jika beban total sudah besar).
  - Easy Run & Long Run: Minimal 75–80% dari total durasi mingguan (< 70% HRmax).
- **Formula Long Run Copeland [Sumber: NSA §4.6]**:
  - Panduan awal durasi Long Run santai adalah **~1.7 kali durasi Easy Run harian biasa** (contoh: Easy 45 menit $\rightarrow$ Long Run ~75–80 menit; pada volume tinggi mencapai 95–105 menit).
- **Pilar Durasi Sub-T & Istirahat Interval [Sumber: NSA §2.2, Copeland 2026]**:
  - 3 format repetisi utama Copeland: **~3 menit** (12–15k pace, r:60s), **~6 menit** (20k/HM pace, r:60–90s), **~10 menit** (25–30k pace, r:90–120s). Repetisi cepat 1 menit di 10k pace bukan bagian menu baku default framework.
  - Istirahat berupa berdiri, jalan santai, atau slow jogging (disarankan jalan santai 30–60 detik).
  - **Dilarang memperpendek jeda istirahat atau jogging lebih cepat sebagai target progresi**.
- **Aturan Progresi 5 Langkah Copeland ("The Plans" §2.4)**:
  1. *Start from recent training*: Berangkat dari volume stabil yang sudah rutin dijalani.
  2. *Consolidate before increasing*: Tahan beban baru minimal **1 bulan** pada level yang bisa dikelola, lalu kenaikan kecil berikutnya ditahan 2–3 minggu.
  3. *Add time gradually*: Menambah 1 repetisi 3 menit Sub-T wajib dipasangkan dengan menambah **~12 menit Easy Run santai** agar rasio tetap seimbang.
  4. *Let proportions evolve*: Pada volume tinggi porsi Sub-T dapat bergeser ke 20–22%.
  5. *Earn faster paces*: Target diperbarui dari race/TT (tiap 4–8 minggu), bukan otomatis naik tiap minggu.
- **Critical Power (CP) Caution [Sumber: NSA §4.10]**:
  - CP adalah estimasi model, bukan nilai pasti LT2 atau pembacaan laktat langsung. Jangan berasumsi 1 persentase %CP cocok untuk semua atlet/format repetisi. Selalu validasi dengan RPE (*comfortably hard* 5–6/10) dan keterulangan (*repeatability*).
- **Strides & Strength Work [Sumber: NSA §4.7]**:
  - Tambahan opsional yang harus diperhitungkan beban kelelahannya. Terapi/rehab stabilitas inti (misalnya McGill Big 3 bagi pelari dengan riwayat LBP / flat lumbar) dipertahankan sebagai sesi rehab terstruktur.
  - **Protokol Split Activity Strides (Sabtu Pagi)**: Sesi *Strides* dijadwalkan **Sabtu pagi setelah Easy Shakeout Run** sebagai aktivitas terpisah (*split activity*). Sesi 1: Pure Easy Shakeout $\rightarrow$ Selesai & Simpan di GPS. Jeda 1–3 menit transisi/minum di lintasan datar lurus 80–100m. Sesi 2: Pure Strides **5x 12–15s** (rest **45–60s** walk/stand pasif) $\rightarrow$ Selesai & Simpan. Ini menjamin kemurnian data decoupling aerobik di Sesi 1 dan fokus biomekanika postur di Sesi 2.
- **Konsistensi Sepanjang Tahun**: Pola berkesinambungan (pola 6 hari beristirahat Senin, 4 hari 2-Q, atau full routine 7 hari) dengan pemetaan resmi **Session Cards (Intro: 4x 3m, Card A: 3m, Card B: 6m, Card C: 9–12m)**.
- **Aturan Progresi**: *"Change one thing at a time"* — jangan menaikkan volume dan intensitas sekaligus.
- **Aturan Perlombaan**: *"A race replaces a workout"* — race/TT menggantikan 1 sesi kualitas mingguan, bukan ditambah di luar jadwal.
- **Prioritas Sinyal Tubuh**: *"A good dashboard disagrees with how you feel"* — selalu dahulukan sinyal kelelahan fisik tubuh dibanding angka dashboard jam tangan.
- **Validasi Aerobik Horwill, Hadd, & Uphill Athlete 10% Rule [Sumber: Hadd & @ramadhanabs]**:
  * *Horwill's Rule*: Pertambahan jarak lomba dievaluasi berbasis patokan $+10\text{ s/km}$ per pelipatan jarak (*doubling distance*). Perlambatan $> 12\text{--}15\text{ s/km}$ menandakan defisiensi kapasitas mitokondria di otot kaki yang wajib diperbaiki dengan volume lari santai, bukan interval keras.
  * *Uphill Athlete 10% Rule & Spektrum 4 Tingkat*: Celah antara AnT (LTHR aktif dari MCP) dan AeT wajib dipantau: $(\text{AnT} - \text{AeT}) / \text{AnT} \le 10\%$. Target AeT minimal adalah $\ge 90\%$ AnT. Jika Gap $\le 10\%$ = Optimal (beban penuh); $10.1\text{--}13\%$ = Mild Lag (batasi Sub-T ke Card A 3m reps); $13.1\text{--}18\%$ = Moderate ADS (batasi ke Card Intro); $> 18\%$ = Severe ADS (100% Easy/Run-Walk).
  * *Ekonomi Bahan Bakar*: Easy Run dijaga pada $\le \text{HR}_{\max} - 50\text{ bpm}$ (hitung dinamis via `calculate_hadd_zones(hrMax)` dari `get_athlete_profile`) untuk mengoptimalkan oksidasi asam lemak (460 ATP) dan merangsang 70% serat lambat (Dudley 1982) tanpa pemborosan glikogen.
  * *Tuntutan 10K Rekreasional*: Nomor 10K durasi 55–65 menit menuntut **98.5% – 99% energi aerobik** (30–32 vs 2 ATP). Wajib memprioritaskan ekspansi mesin aerobik dan proteksi tendon dari *The Risk Window* melalui progresi durasi terkendali (maks +3–10% per blok stabil, opsi deload adaptif -10% s.d. -25% di Minggu-4) dan frekuensi 5–6 hari, tanpa memaksakan peningkatan volume hanya demi target km.


## 2. Batas Fisiologis Atlet (100% Dinamis dari MCP)
Seluruh parameter aktif wajib diambil secara dinamis via MCP (jangan memakai angka statis hardcoded agar selalu akurat seiring adaptasi latihan):
- **CP / FTP, Threshold Pace, W', P_max & Validitas 0–90 Hari**: Ekstrak dari `get_athlete_profile` atau `get_activity_details` (`icu_ftp`, `threshold_pace`, `icu_w_prime`, `p_max`), lalu validasi usia tes (`<= 90` hari) dan brand power via `calculate_cp_3_12`. Pengguna **Garmin wrist power** (`powerSource: "garmin"`) dilarang memakai *auto-detected FTP* Garmin tanpa tes CP 3/12 terdedikasi, dilarang mencocokkan W/kg Garmin ke tabel `Stryd/Coros`, dan disarankan konfirmasi berkala dengan tes 20' atau 5K TT.
- **LTHR & Max HR Terukur**: Ekstrak dari `get_athlete_profile` / `get_training_zones` (prioritaskan Max HR aktual terukur di perangkat Garmin & Intervals.icu — dilarang mengganti dengan rumus perkiraan usia seperti Tanaka jika nilai terukur tersedia).
- **RHR Baseline & Berat Badan**: Hitung RHR baseline dinamis dengan `calculate_rhr_baseline` dari `get_wellness_data`, dan ambil `weight` terkini dari `get_wellness_data` atau `garmin_get_weight_data` (`startDate` & `endDate` `YYYY-MM-DD`).
- **VDOT Terkini**: Hitung melalui `calculate_vdot` dari hasil tes resmi atau Best Effort terkini (`garmin_get_personal_records` / `garmin_analyze_activity_window`).
- **Ceiling HR Sub-Threshold**: `< 87–91% LTHR` (atau `get_training_zones` batas rem laktat Z2 Norwegia).
- **🛑 Anti-Hallucination Guard**: Dilarang mengarang atau mengasumsikan PB 5K (seperti 29:28). Seluruh benchmark wajib mengacu pada riwayat race/tes nyata di MCP (`get_activities`, `garmin_get_personal_records`).
- **Plafon Easy Run Tropis**: HR $\le \text{HR}_{\max} - 50\text{ bpm}$ dengan Power $\le 77\%$ CP aktif; tetap dinyatakan patuh (OK Tropical Adjusted) bila terjadi drift termal selama Power di bawah 77% CP dan RPE 2–3.
- **Standar Zona Denyut Nadi Lari Santai & Pemulihan (Keputusan Atlet)**:
  - *EZ Recovery Run (Sabtu)*: **60–72% HRmax** (murni Zona 1 Recovery dari `get_training_zones`).
  - *EZ Aerobic Run (Rabu) & Long Run Base (Minggu)*: **65–75% HRmax** (atau $\le \text{HR}_{\max} - 50\text{ bpm}$ — Zona 2 Aerobic Base).
  - *Sub-T Warmup (15m) & Cooldown (10m)*: WAJIB Murni PACE Zona 1 Recovery (**Z1 pace** dari `calculate_pace_zones` / `get_training_zones`) sesuai Single-Target Protocol (mencegah layar Garmin berubah metrik, dan template Intervals.icu steril dari teks catatan).
- **Biomekanik & Perlindungan Lumbar**: Bagi pelari dengan kecenderungan nyeri punggung bawah / flat lumbar, dilarang memaksakan pace lari santai terlalu cepat (wajib di zona Easy `calculate_pace_zones`) guna mencegah kompresi tulang belakang.
- **Protokol Penguatan**: Latihan penguatan stabilitas spinal inti (McGill Big 3: Modified Curl-up, Side Bridge, Bird-Dog) 2x/minggu setelah sesi Quality.
