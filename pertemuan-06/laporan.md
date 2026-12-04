# Laporan Praktikum Pertemuan 6: Aturan Pendaftaran dan Transaksi

- **Nama:** Habibullah Sukron
- **NIM:** 2024520051
- **Mata kuliah:** Pemrograman Berbasis Platform
- **Tanggal pengujian:** 4 dan 5 Desember 2026
- **Lingkungan:** Windows, PowerShell di VS Code, Node.js v24.22.1, Prisma 6.19.3, MySQL melalui Docker Compose

## 1. Tujuan
Menjalankan fitur pendaftaran peserta, memahami aturan kapasitas dan duplikat di dalam transaksi, serta menguji kasus berhasil dan gagal.

## 2. Lokasi file

| File | Peran | Perubahan |
|---|---|---|
| `backend/src/jadwal-service.js` | `serializable`, `daftarPeserta`, `ubahJadwal` | Dipelajari, tidak diubah |
| `backend/prisma/schema.prisma` | Model, constraint unik, relasi | Dipelajari, tidak diubah |
| `backend/src/app.js` | Route dan validasi input | Dipelajari, tidak diubah |
| `pertemuan-06/uji-otomatis-p6.mjs` | Skrip uji latihan 1, 2, dan pembatalan | File baru |
| `pertemuan-06/diag-p6.mjs` | Skrip diagnosis test MySQL (dijalankan dari folder `backend`) | File baru |

**Alasan:** latihan berupa verifikasi perilaku, sehingga source aplikasi tidak perlu diubah. Skrip uji dipakai agar langkah dapat diulang.

## 3. Perintah menjalankan

```bash
# Terminal 1
cd lampiran-kode-lengkap
docker compose up -d --wait
cd backend
npm install
npx prisma generate
node --env-file=.env src/server.js

# Terminal 2, dari root lampiran-kode-lengkap
node scripts/demo.mjs
npm --prefix backend test

# Terminal 2, dari folder pertemuan-06
node uji-otomatis-p6.mjs

# Uji dengan database (PowerShell), dari folder backend
$env:RUN_DB_TESTS="1"; npm test
Remove-Item Env:RUN_DB_TESTS

# Diagnosis: salin diag-p6.mjs ke folder backend, lalu
node diag-p6.mjs
```

## 4. Potongan fungsi penting

```js
export function daftarPeserta(db, jadwalId, userId) {
  return serializable(db, async (tx) => {
    const jadwal = await tx.jadwal.findUnique({ where: { id: jadwalId } });
    if (!jadwal) throw new HttpError(404, 'Jadwal tidak ditemukan');
    const existing = await tx.peserta.findUnique({
      where: { jadwalId_userId: { jadwalId, userId } },
    });
    if (existing) throw new HttpError(409, 'Sudah terdaftar');
    const jumlah = await tx.peserta.count({ where: { jadwalId } });
    if (jumlah >= jadwal.kapasitas) throw new HttpError(409, 'Kelas penuh');
    return tx.peserta.create({ data: { jadwalId, userId } });
  });
}
```

Urutan pemeriksaan: jadwal ada, belum terdaftar, kursi masih tersedia, baru disimpan. Semuanya memakai `tx` yang sama dengan isolasi `Serializable`, agar dua request tidak sama-sama mengambil kursi terakhir. `serializable` mengulang transaksi hanya untuk konflik `P2034`, maksimal tiga percobaan.

## 5. Latihan implementasi dan verifikasi

### Setup
Database `Healthy` dan API siap pada port 3000.

![01a-backend](Bukti/01a-backend.png)

*Gambar 1. Backend siap pada port 3000*

### Demo dan unit test

| Pemeriksaan | Diharapkan | Hasil aktual |
|---|---|---|
| `node scripts/demo.mjs` | Daftar kedua ditolak 409, pembatalan berhasil, jadwal dibersihkan | 17 request sesuai `expected`, exit code 0. Daftar kedua 409, pembatalan 204, hapus jadwal 204, baca ulang 404 |
| `npm --prefix backend test` | Semua test lulus | 5 test: 4 pass, 0 fail, 1 skipped (test MySQL) |

![01-demo](Bukti/01-demo.png)

*Gambar 2. Demo selesai dengan exit code 0*

![05a-unit-test](Bukti/05a-unit-test.png)

*Gambar 3. Unit test tanpa database*

### Latihan 1: Kapasitas 1

| Input | Diharapkan | Hasil aktual |
|---|---|---|
| Mahasiswa 1 mendaftar | 201 | 201 (jadwal `id` 1017) |
| Mahasiswa 1 mendaftar lagi | 409, `Sudah terdaftar` | 409, `Sudah terdaftar` |
| Mahasiswa 2 mendaftar | 409, `Kelas penuh` | 409, `Kelas penuh` |
| Daftar ke jadwal yang tidak ada | 404, `Jadwal tidak ditemukan` | 404, `Jadwal tidak ditemukan` |

![02-latihan1](Bukti/02-latihan1.png)

*Gambar 4. Duplikat, kelas penuh, dan jadwal tidak ada*

### Latihan 2: Validasi angka dan aturan bisnis

| Kondisi | Input kapasitas | Diharapkan | Hasil aktual |
|---|---|---|---|
| 1 peserta | 0 | 400, ditolak validasi `min(1)` | 400, `Too small: expected number to be >=1` |
| 1 peserta | 1 | 200, karena 1 tidak lebih kecil dari 1 | 200 |
| 1 peserta | 2 | 200 | 200, lalu mahasiswa 2 mendaftar: 201 |
| 2 peserta | 1 | 409, `Kapasitas di bawah jumlah peserta` | 409, `Kapasitas di bawah jumlah peserta` |

**Perbedaannya:** kapasitas 0 salah sebagai angka input, apa pun jumlah pesertanya, sehingga ditolak skema validasi dengan 400 sebelum data disimpan. Kapasitas 1 adalah angka yang sah, tetapi menjadi pelanggaran aturan bisnis jika peserta sudah 2. Aturan ini diperiksa `ubahJadwal` dengan membaca database, dan hasilnya 409.

![03-latihan2](Bukti/03-latihan2.png)

*Gambar 5. Validasi angka (400) dan aturan bisnis (409)*

### Latihan 3: Test dengan database

**Hasil aktual `RUN_DB_TESTS=1 npm test`:** 5 test: 4 pass, **1 fail**, 0 skipped. Test `MySQL: dua request berebut satu kursi` gagal pada `test/mysql.test.js` baris 25 dengan `undefined !== 409`. Dijalankan dua kali dengan hasil sama.

![05b-db-test](Bukti/05b-db-test.png)

*Gambar 6. Test MySQL gagal*

**Diagnosis:** `diag-p6.mjs` mengulang dua pendaftaran bersamaan sebanyak 5 kali. Pada kelima percobaan:
- 1 request berhasil dan 1 peserta tersimpan, sehingga kapasitas tidak terlampaui.
- Request lainnya gagal dengan `PrismaClientKnownRequestError`, kode `P2028` (`Unable to start a transaction in the given time`), tanpa properti `status`.

![05c-diagnosis](Bukti/05c-diagnosis.png)

*Gambar 7. Request yang kalah gagal dengan P2028*

**Analisis:** `serializable` hanya mengulang `P2034`, sehingga `P2028` langsung dilempar. Test memanggil `daftarPeserta` secara langsung dan mengharapkan `status` 409, sedangkan yang diterima `undefined`. `errorHandler` juga tidak menangani `P2028`, sehingga berdasarkan pembacaan kode, lewat API hasilnya akan menjadi 500. Dampak lewat HTTP belum diuji. Penyebab transaksi kedua tidak dapat dimulai belum diketahui. Pemeriksaan sesudah baris 25 (pembacaan oleh client kedua dan cascade) tidak sempat dijalankan oleh test ini.

**Usulan tindak lanjut (belum diterapkan):** selidiki penyebab `P2028`, lalu tentukan penanganannya, misalnya mengatur batas tunggu transaksi atau memetakan error ini ke respons yang meminta pengguna mencoba lagi.

**Mengapa unit test saja belum cukup:** unit test berjalan tanpa database, sehingga hanya membuktikan logika JavaScript, misalnya urutan pemeriksaan dan retry saat muncul `P2034`. Isolasi `Serializable`, penguncian, deteksi konflik, dan constraint unik dikerjakan oleh MySQL. Hal tersebut baru dapat dibuktikan dengan database asli dan request yang berjalan bersamaan.

### Pembatalan

| Input | Diharapkan | Hasil aktual |
|---|---|---|
| Mahasiswa 1 membatalkan | Berhasil (2xx) | 204 |
| Membatalkan lagi | 404 | 404, `Data tidak ditemukan` |
| Admin menghapus jadwal uji | 204, pendaftaran ikut terhapus (`onDelete: Cascade`) | 204 |

Saat jadwal dihapus, pendaftaran mahasiswa 2 masih ada. Isi tabel `Peserta` sesudahnya tidak diperiksa langsung pada pertemuan ini.

![04-pembatalan](Bukti/04-pembatalan.png)

*Gambar 8. Pembatalan dan pembersihan jadwal uji*

## 6. Hasil pengujian

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Mahasiswa 1 mendaftar ke jadwal berkapasitas 1 | 201 | 201 | `Bukti/02-latihan1.png` |
| Gagal | Mahasiswa 2 mendaftar ke kelas penuh | 409, `Kelas penuh` | 409, `Kelas penuh` | `Bukti/02-latihan1.png` |
| Gagal | Turunkan kapasitas ke 1 saat ada 2 peserta | 409 | 409, `Kapasitas di bawah jumlah peserta` | `Bukti/03-latihan2.png` |
| Gagal | Dua request bersamaan berebut satu kursi (test MySQL) | 1 berhasil, 1 ditolak 409 | 1 berhasil, 1 gagal `P2028` tanpa status | `Bukti/05c-diagnosis.png` |

## 7. Pertanyaan penjelasan kode
Fungsi yang dibahas adalah `daftarPeserta`.

### 1. Dari mana input berasal, dan di file mana diperiksa?
`jadwalId` berasal dari alamat request (`POST /api/v1/jadwal/:id/peserta`). `userId` berasal dari `req.user.id`, yaitu hasil verifikasi token, bukan dari body. Karena itu pengguna tidak bisa mendaftarkan orang lain dengan mengganti ID di body. Token diperiksa middleware autentikasi (`auth.js`) dan route berada di `backend/src/app.js`. Keadaan datanya (jadwal ada, belum terdaftar, belum penuh) diperiksa di `backend/src/jadwal-service.js`.

### 2. Fungsi mana yang mengubah data, dan kapan respons ditampilkan?
`tx.peserta.create` di dalam `daftarPeserta` menambah data. Perubahan baru permanen setelah transaksi di-commit. Respons sukses dikirim route setelah `daftarPeserta` selesai ditunggu. Tampilan kepada pengguna bergantung pada client yang menerima respons tersebut.

### 3. Apa yang terjadi jika gagal sebelum dan sesudah penyimpanan?

| Titik gagal | Contoh | Akibat |
|---|---|---|
| Sebelum `create` | Jadwal tidak ada, duplikat, atau kelas penuh | Muncul 404 atau 409, tidak ada data yang ditulis |
| Saat commit | Konflik transaksi `P2034` | Transaksi dibatalkan lalu diulang, maksimal tiga percobaan. Jika tetap konflik, hasilnya 409 |
| Sesudah commit | Koneksi client putus sebelum respons diterima | Pendaftaran sudah tersimpan. Jika diulang, hasilnya 409 `Sudah terdaftar` |

Untuk kasus terakhir, client dapat memeriksa `GET /api/v1/peserta/me` sebelum mencoba lagi. Skenario konflik `P2034` dan koneksi putus pada tabel ini adalah analisis kode. Yang teramati pada pengujian bersamaan justru `P2028`: transaksi gagal dimulai, tidak diulang, dan data request tersebut tidak tersimpan.

## 8. Kendala dan catatan
- **Backend gagal dinyalakan:** `ERR_MODULE_NOT_FOUND`, package `dotenv` tidak ditemukan. Diatasi dengan `npm install` dan `npx prisma generate`.
- `npm install` melaporkan 4 kerentanan tingkat high. `npm audit fix --force` tidak dijalankan agar versi package tidak berubah.
- Test MySQL gagal karena `P2028` (lihat Latihan 3). Source aplikasi dan file test tidak diubah.

![00-error-dotenv](Bukti/00-error-dotenv.png)

*Gambar 9. Error package dotenv*

## 9. Kesimpulan
Demo, kasus duplikat, kelas penuh, jadwal tidak ada, perubahan kapasitas, dan pembatalan berjalan sesuai harapan. Kapasitas 0 ditolak validasi angka (400), sedangkan kapasitas di bawah jumlah peserta ditolak aturan bisnis (409). Pada uji bersamaan dengan MySQL, kursi terakhir hanya diberikan kepada satu request, tetapi request yang kalah gagal dengan `P2028`, bukan 409. Karena itu test integrasi belum lulus dan penanganan error konkurensi masih perlu diperbaiki.
