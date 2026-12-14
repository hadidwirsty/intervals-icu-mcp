# 08 — Protokol Test CP 3/12, Validitas 90 Hari, & Isolasi Brand Running Power

> **Sumber**: Threads [@far.is.run](https://www.threads.com/@far.is.run) (*Senin Deep Dive* `Da_1F1DGvPQ` 20 Jul 2026, `DgWiClVkVH5` 30 Nov 2026, `Dgph-LFGuQY` 7 Des 2026; *PILAR Ep 5* `Dgj4IsWmvCx` 5 Des 2026; `DfqXbUxml5K` 13 Nov 2026; `DgbmG5cmuWg` 2 Des 2026; `DbfphkIGqXI` 1 Agu 2026; `DWndkZYmsi8`; `DMjbj2ATKda`; `DgxQthvmvSE`; `Dg4gAQjGg8J`)  
> **Tanggal Publikasi**: Juli – Desember 2026  
> **Kategori**: Pengujian Critical Power, Jendela Validitas Data, & Garmin Wrist Power vs Stryd/Coros

---

## 1. Jendela Validitas Data (0–90 Hari) & Prasyarat Test

1. **Batas Validitas 0–90 Hari (`Da_1F1DGvPQ`, `Dgph-LFGuQY`)**:
   - CP, FTP, dan Threshold Pace **hanya sah menggambarkan kebugaran saat ini jika berasal dari tes atau lomba 5K–10K all-out dalam 90 hari terakhir**.
   - **Dilarang** memakai *PB* lama yang usianya sudah tua, angka tebakan, atau hasil **Half Marathon / Full Marathon** untuk menebak Threshold Pace karena tingkat error-nya tinggi.
   - Pelari baru atau pasca-lomba wajib lari Easy berdasar rasa (RPE) selama 2–3 minggu sampai pulih sebelum menjadwalkan Test CP 3/12.
2. **Standarisasi Protokol (`Dgj4IsWmvCx`, `DgxQthvmvSE`, `Dg4gAQjGg8J`)**:
   - Lakukan tes di lokasi datar dan jam yang relatif seragam untuk mengurangi bias panas/kontur.
   - Awali dengan **3-Step Primer** (`1m 97–103%`, `40s 101–104%`, `20s 105–108%` dengan jeda jog 2m) untuk *neuromuscular priming*.
   - **Bedakan Protokol**: **3/12 CP Test** mengukur **CP / Critical Pace -> Threshold Pace**, sedangkan **Joe Friel 30' Test** mengukur **LTHR** (dan mewajibkan HRM eksternal).

---

## 2. Protokol Split Testing 3'/12' & Rumus Prediksi Target 12 Menit

Di kurikulum GAGAL v3, pengujian dilakukan dalam **1 Test Week ringan** berjarak terpisah (**Selasa: `Testing 3'`** dan **Sabtu: `Testing 12'`**) pada Minggu ke-5, ke-10, dan ke-14/15 (atau tiap ~4–6 minggu):

### A. Rumus Prediksi Target 12' Setelah Selesai Tes 3' (`DfqXbUxml5K`)
Gunakan **berat badan baseline** (bukan fluktuasi harian) + **10s peak power (W/kg)** dan **3' average power (Watt)** untuk memperkirakan rentang CP sementara dan target daya 12':

| Profil Dominasi Serat (10s Peak) | Rasio Estimasi CP dari 3' Power | Estimasi $W'$ | Target Daya Tes 12' |
| :--- | :---: | :---: | :---: |
| **`> 8.0 W/kg`** (*Fast-Twitch Dominant*) | `79–80%` dari daya 3' | $(P_3 - \widehat{\text{CP}}) \times 180\text{ s}$ | $\widehat{\text{CP}} + \dfrac{P_3 - \widehat{\text{CP}}}{4}$ |
| **`7.0–8.0 W/kg`** (*Balanced*) | `81–83%` dari daya 3' | $(P_3 - \widehat{\text{CP}}) \times 180\text{ s}$ | $\widehat{\text{CP}} + \dfrac{P_3 - \widehat{\text{CP}}}{4}$ |
| **`< 7.0 W/kg`** (*Slow-Twitch Dominant*) | `84–86%` dari daya 3' | $(P_3 - \widehat{\text{CP}}) \times 180\text{ s}$ | $\widehat{\text{CP}} + \dfrac{P_3 - \widehat{\text{CP}}}{4}$ |

*(Catatan: Saat eksekusi di lapangan, target hanyalah panduan pacing 1/3 awal — prioritas utama tetap **all-out effort** penuh selama 3 menit dan 12 menit, lalu konfirmasi berkala dengan tes 20' atau 5K TT bila memakai power berbasis pergelangan tangan).*

### B. Model 2-Titik Work-Time Setelah Tes 3' & 12' Selesai
Dari daya rata-rata 3 menit ($P_3$, $t_1 = 180\text{ s}$) dan 12 menit ($P_{12}$, $t_2 = 720\text{ s}$) dengan syarat $P_3 > P_{12}$:

$$\text{CP (Watt)} = \frac{720 \cdot P_{12} - 180 \cdot P_3}{720 - 180} = \frac{4 P_{12} - P_3}{3}$$

$$W' \text{ (Joule)} = (P_3 - \text{CP}) \times 180 = 240 \cdot (P_3 - P_{12})$$

### C. Pemetaan Zona CP Hasil Tes (`DgWiClVkVH5` & GAGAL v3)
- **Easy Heat / Tropic Lower Pocket (`Rule 5`)**: `70–74% CP`
- **Easy Aerobic Base**: `70–78% CP`
- **Sub-Threshold (GAGAL / NSA)**: `85–95% CP` *(pocket GAGAL v3: `88–94% CP`)*
- **Palladino Threshold**: `97–103% CP`

---

## 3. Aturan Penggunaan Garmin Wrist Power vs Stryd / Coros

1. **Bisa Dipakai, Asal CP Dites Sendiri (`DWndkZYmsi8`, `Dfls3GkGgYX`, `DMjbj2ATKda`, `DgbmG5cmuWg`)**:
   - Berbeda dengan power meter sepeda yang terstandarisasi secara absolut, **running power belum memiliki standar lintas-brand** (`Garmin > Coros > Stryd`).
   - Setiap sensor **tetap valid secara internal relatif terhadap CP yang diuji memakai sensor tersebut**. Jangan pernah mencampur nilai watt dari dua merek berbeda atau mengganti sumber power di tengah siklus.
   - Pastikan hanya **1 sumber power** yang terekam (matikan Garmin Running Power bawaan jika memakai Stryd).
2. **Larangan Keras Memakai Auto-Detected FTP Garmin (`DbfphkIGqXI`)**:
   - Nilai *auto-detected* FTP/power Garmin tanpa tes CP khusus sering *overestimate* dan memicu cedera; tidak sah dijadikan patokan latihan.
3. **Wajib Konfirmasi 20' Test atau 5K TT (`DfqXbUxml5K`)**:
   - Sensor *wrist power* cenderung melebih-lebihkan estimasi CP bila hanya dihitung dari segmen singkat 3' dan 12'. Konfirmasi secara berkala dengan tes 20 menit atau 5K Time Trial.
4. **Isolasi Brand untuk Klasifikasi Level GAGAL (`Dg6sobAGi6k`)**:
   - Tabel `W/kg` pada stratifikasi GAGAL v3 disusun khusus untuk **Stryd dan Coros**. Pelari pengguna **Garmin Running Power** **wajib** menentukan Level Plan (Lv 1–6) dari **Threshold Pace (`min/km`) + Catatan Lomba 0–90 Hari + Volume Mingguan**, sementara nilai Watt CP hasil tes Garmin tetap dipakai di Intervals.icu untuk penskalaan target `% power` pada jam tangan.
