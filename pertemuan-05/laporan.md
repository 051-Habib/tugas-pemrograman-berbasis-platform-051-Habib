# Laporan Praktikum Pertemuan 5: REST API dengan Express

- **Nama:** Habibullah Sukron
- **NIM:** 2024520051
- **Mata kuliah:** Pemrograman Berbasis Platform
- **Tanggal pengujian:** 4 Desember 2026 (percobaan pertama yang gagal: 1 Desember 2026)
- **Lingkungan:** Windows, PowerShell di VS Code, Node.js v24.22.1, MySQL melalui Docker Compose, Prisma Studio

## 1. Tujuan
Menjalankan CRUD jadwal, memahami validasi, hak akses, dan penanganan error, serta menguji kasus berhasil dan gagal.

## 2. Lokasi file

| File | Peran | Perubahan |
|---|---|---|
| `backend/src/app.js` | Middleware, route, validasi Zod | Dipelajari, tidak diubah |
| `backend/src/errors.js` | `HttpError`, `asyncRoute`, `errorHandler` | Dipelajari, tidak diubah |
| `pertemuan-05/uji-pertemuan5.mjs` | Skrip bantu pengujian | File baru, tidak mengubah source aplikasi |

**Alasan:** latihan berupa verifikasi perilaku, sehingga source aplikasi tidak perlu diubah. Skrip uji dipakai agar langkah pengujian dapat diulang. Skrip hanya memakai akun dan jadwal uji, serta menghapus jadwal yang dibuatnya sendiri.

## 3. Perintah menjalankan

```bash
# Terminal 1
cd lampiran-kode-lengkap
docker compose up -d --wait
cd backend
node --env-file=.env src/server.js

# Terminal 2, dari root lampiran-kode-lengkap
node scripts/demo.mjs
echo $LASTEXITCODE

# Terminal 2, dari folder pertemuan-05
node uji-pertemuan5.mjs

# JSON rusak (Windows PowerShell)
curl.exe -i -X POST http://localhost:3000/api/v1/auth/login -H "Content-Type: application/json" -d "{rusak"

# Terminal 3, dari folder backend (untuk melihat tabel)
npx prisma studio
```

Backend dijalankan tanpa mode pantau. Alasannya ada di bagian 8.

## 4. Potongan fungsi penting

Aturan input jadwal:

```js
const jadwalSchema = z.object({ judul: z.string().trim().min(3).max(120), kapasitas: z.number().int().min(1).max(500) }).strict();
```

Route membuat jadwal:

```js
api.post('/jadwal', auth, admin, asyncRoute(async (req, res) => {
  const data = await db.jadwal.create({ data: jadwalSchema.parse(req.body) });
  res.status(201).json({ data });
}));
```

Penerus error async:

```js
export const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
```

`auth` dan `admin` berjalan sebelum handler. `jadwalSchema.parse` berjalan sebelum `db.jadwal.create`, sehingga input tidak valid tidak disimpan. Jika terjadi error, `asyncRoute` meneruskannya ke `errorHandler`.

## 5. Latihan implementasi dan verifikasi

### Setup
Database `Healthy`, API siap pada port 3000, dan health pada pukul 01.59.07 WIB menghasilkan `200 OK` dengan `{"status":"ok"}`.

![01a-backend](Bukti/01a-backend.png)

*Gambar 1. Database aktif dan API siap pada port 3000*

![01b-health](Bukti/01b-health.png)

*Gambar 2. Health menghasilkan 200 OK*

### Demo CRUD
`node scripts/demo.mjs` selesai dengan exit code `0`. Semua status sesuai dengan `expected` pada skrip.

| Langkah | Diharapkan | Hasil aktual |
|---|---|---|
| Login | 200 | 200 (password salah: 401, sesuai harapan) |
| Create | 201 | 201 (`POST /jadwal`) |
| Read | 200 | 200 (`GET /jadwal/1007`) |
| Update | 200 | 200 (`PUT /jadwal/1007`) |
| Delete | 204 | 204 (`DELETE /jadwal/1007`) |
| Read sesudah delete | 404 | 404 |

Demo juga menguji akses tanpa token (401), pengguna biasa membuat jadwal (403), input tidak valid (400), dan pendaftaran ganda (409). Semuanya sesuai `expected`.

![02-demo](Bukti/02-demo.png)

*Gambar 3. Demo CRUD selesai dengan exit code 0*

### Latihan 1: Validasi kapasitas
Dikirim ke `POST /api/v1/jadwal` dengan token admin pada pukul 02.41.10 WIB.

| Input | Diharapkan | Aturan yang gagal | Hasil aktual |
|---|---|---|---|
| `0` | 400 | `min(1)` | 400, `Too small: expected number to be >=1` |
| `501` | 400 | `max(500)` | 400, `Too big: expected number to be <=500` |
| `2.5` | 400 | `int()` | 400, `Invalid input: expected int, received number` |
| `"10"` | 400 | `z.number()`: string tidak dikonversi | 400, `Invalid input: expected number, received string` |

Semua respons berisi `Input tidak valid`, dan tidak ada data yang tersimpan.

![03-kapasitas](Bukti/03-kapasitas.png)

*Gambar 4. Empat input kapasitas ditolak dengan 400*

### Latihan 2: JSON rusak, path, dan method

| Input | Diharapkan | Hasil aktual |
|---|---|---|
| Body `{rusak` (02.47.06 WIB) | 400 | 400, `Expected property name or '}' in JSON at position 1 (line 1 column 2)` |
| `GET /api/v1/tidak-ada` (02.43.50 WIB) | 404 | 404, `Route tidak ditemukan` |
| `PATCH /api/v1/jadwal` (02.43.50 WIB) | 404 | 404, `Route tidak ditemukan` |

**Penjelasan:** JSON rusak gagal di `express.json`, sebelum mencapai route dan Zod. Karena itu pesannya berasal dari parser, bukan `Input tidak valid`. Error parser membawa status 400, yang dipakai `errorHandler`. Path atau method yang tidak cocok dengan route mana pun jatuh ke fallback `Route tidak ditemukan`. Aplikasi ini tidak membuat respons 405 khusus.

![04a-json-rusak](Bukti/04a-json-rusak.png)

*Gambar 5. JSON rusak menghasilkan 400*

![04b-route-404](Bukti/04b-route-404.png)

*Gambar 6. Path dan method tidak terdaftar menghasilkan 404*

### Latihan 3: DELETE dan cascade
Pengujian memakai jadwal baru khusus uji (`Uji Cascade P5`, kapasitas 5), dengan akun mahasiswa `2026002` didaftarkan sebagai peserta.

| Pemeriksaan | Diharapkan | Hasil aktual |
|---|---|---|
| Buat jadwal dan daftarkan peserta | 201 dan 201 | 201 (jadwal `id` 1008) dan 201 (peserta `id` 4) pada 02.55.59 WIB |
| Sebelum DELETE | Jadwal ada, 1 peserta | 200, `"_count":{"peserta":1}`. Tabel `Jadwal` 7 baris, tabel `Peserta` 3 baris |
| DELETE | 204 tanpa body | 204 (03.15.00 WIB) |
| Read sesudah DELETE | 404 | 404, `Jadwal tidak ditemukan` |
| `GET /peserta/me` sesudah DELETE | Tidak memuat jadwal 1008 | 200, hanya memuat pendaftaran jadwal 1001 |
| Tabel `Jadwal` sesudah DELETE | Baris jadwal uji hilang | 6 baris (`1001` sampai `1006`), `1008` hilang |
| Tabel `Peserta` sesudah DELETE | Tidak ada baris `jadwalId` 1008 | 2 baris (`id` 1 dan 2), baris `id` 4 hilang |

**Dampak cascade:** pada Pertemuan 4, foreign key `Peserta.jadwalId` ke `Jadwal.id` tercatat memakai `ON DELETE CASCADE`. Percobaan ini membuktikannya: ketika jadwal 1008 dihapus, pendaftaran milik jadwal itu ikut terhapus dari tabel `Peserta`. Akun di tabel `User` tidak ikut terhapus oleh relasi ini. Handler DELETE yang dipelajari memanggil `db.jadwal.delete` secara langsung, tanpa pemeriksaan jumlah peserta atau fitur pemulihan. Artinya, menghapus jadwal yang sudah punya peserta menghilangkan data pendaftaran tanpa peringatan.

**Saran untuk proyek kelompok:** tampilkan konfirmasi berisi jumlah peserta sebelum menghapus, siapkan backup, dan pertimbangkan pembatalan jadwal dengan status (soft delete) jika riwayat perlu disimpan. Saran ini belum diterapkan.

![05-setup-terminal](Bukti/05-setup-terminal.png)

*Gambar 7. Jadwal uji dibuat dan satu peserta didaftarkan*

![05a-sebelum-jadwal](Bukti/05a-sebelum-jadwal.png)

*Gambar 8. Tabel Jadwal sebelum DELETE*

![05b-sebelum-peserta](Bukti/05b-sebelum-peserta.png)

*Gambar 9. Tabel Peserta sebelum DELETE*

![05c-delete](Bukti/05c-delete.png)

*Gambar 10. DELETE menghasilkan 204, lalu read menghasilkan 404*

![05d-sesudah-jadwal](Bukti/05d-sesudah-jadwal.png)

*Gambar 11. Tabel Jadwal sesudah DELETE*

![05e-sesudah-peserta](Bukti/05e-sesudah-peserta.png)

*Gambar 12. Tabel Peserta sesudah DELETE*

## 6. Hasil pengujian

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Admin membuat jadwal valid (`Uji Cascade P5`, kapasitas 5) | 201 dan data jadwal | 201, jadwal `id` 1008 | `05-setup-terminal` |
| Gagal | Admin mengirim kapasitas 501 | 400, `Input tidak valid` | 400, `Too big: expected number to be <=500` | `03-kapasitas` |
| Gagal | Body JSON rusak ke `/auth/login` | 400 | 400, pesan dari parser JSON | `04a-json-rusak` |
| Gagal | `GET /api/v1/tidak-ada` | 404 | 404, `Route tidak ditemukan` | `04b-route-404` |

## 7. Pertanyaan penjelasan kode
Fungsi yang dibahas adalah handler `POST /api/v1/jadwal`.

### 1. Dari mana input berasal, dan di file mana diperiksa?
Input berasal dari client, misalnya curl, skrip uji, atau aplikasi web. Data jadwal dikirim sebagai body JSON, lalu dibaca `express.json` menjadi `req.body`. Pemeriksaan isinya ada di `backend/src/app.js` melalui `jadwalSchema.parse(req.body)`: `judul` 3 sampai 120 karakter setelah `trim`, `kapasitas` angka bulat 1 sampai 500, dan field tambahan ditolak. Token dikirim lewat header `Authorization` dan diproses oleh `requireAuth`. Peran diperiksa oleh `requireRole('ADMIN')`; keduanya diimpor dari `auth.js`. Error validasi diubah menjadi respons 400 di `errors.js`.

### 2. Fungsi mana yang mengubah data, dan kapan respons ditampilkan?
`db.jadwal.create` mengubah database. Karena dipanggil dengan `await`, `res.status(201).json({ data })` baru dijalankan setelah penyimpanan berhasil. Server hanya mengirim respons. Tampilan kepada pengguna bergantung pada client, misalnya terminal mencetak hasilnya setelah respons diterima.

### 3. Apa yang terjadi jika gagal sebelum dan sesudah penyimpanan?

| Titik gagal | Contoh | Akibat |
|---|---|---|
| Sebelum penyimpanan | JSON rusak, akses ditolak, atau kapasitas 501 (diuji: 400) | `db.jadwal.create` tidak dipanggil, jadi jadwal tidak tersimpan |
| Saat penyimpanan | `create` gagal karena database tidak dapat dihubungi | `asyncRoute` meneruskan error ke `errorHandler`; error tanpa penanganan khusus atau status menjadi 500 |
| Sesudah penyimpanan | Koneksi client terputus sebelum respons 201 diterima | Jadwal bisa sudah tersimpan walaupun client menganggap gagal. Handler ini tidak membatalkan penyimpanan |

Untuk kasus terakhir, client sebaiknya memeriksa daftar jadwal sebelum mengirim ulang. Handler ini tidak memiliki mekanisme untuk mengenali request yang diulang, sehingga pengiriman ulang berisiko membuat data ganda jika database tidak membatasinya. Hanya skenario sebelum penyimpanan yang diuji. Skenario saat dan sesudah penyimpanan merupakan analisis kode.

## 8. Kendala dan catatan
- **Demo gagal pada percobaan pertama (1 Desember 2026).** `node scripts/demo.mjs` berhenti dengan `fetch failed` dan `ECONNRESET` setelah dua pemeriksaan pertama. Backend dijalankan dengan `npm run dev` (mode pantau), dan terminalnya menampilkan `Change detected in ... node_modules\iconv-lite\encodings\dbcs-data.js` lalu `Restarting 'src/server.js'`. Dugaan saya, backend ter-restart di tengah demo sehingga koneksi terputus. Penyebab pastinya tidak diverifikasi, dan folder proyek yang berada di OneDrive mungkin ikut berperan.
- **Solusi:** backend dijalankan tanpa mode pantau dengan `node --env-file=.env src/server.js`. Source aplikasi tidak diubah. Setelah itu demo selesai dengan exit code 0.
- Saat backend belum menyala, skrip uji berhenti dengan `fetch failed ECONNREFUSED`. Setelah backend dinyalakan lagi, skrip berjalan normal.
- Jadwal `1007` dan `1008` dibuat dan dihapus oleh demo dan skrip uji. Data seed `1001` sampai `1006` tidak berubah.
- Tabel `User` tidak ditampilkan pada bukti agar `passwordHash` tidak ikut terlihat.

![02a-demo-gagal](Bukti/02a-demo-gagal.png)

*Gambar 13. Demo berhenti dengan ECONNRESET*

![02b-backend-restart](Bukti/02b-backend-restart.png)

*Gambar 14. Backend ter-restart oleh mode pantau*

## 9. Kesimpulan
Demo CRUD berjalan dengan semua status sesuai harapan dan exit code 0. Kapasitas 0, 501, pecahan, dan string ditolak dengan 400 karena aturan `min(1)`, `max(500)`, `int()`, dan `z.number()`. JSON rusak menghasilkan 400 dari parser, sedangkan path dan method yang tidak terdaftar menghasilkan 404. DELETE jadwal menghasilkan 204, dan pembacaan ulang menghasilkan 404. Pendaftaran peserta pada jadwal itu ikut terhapus karena `ON DELETE CASCADE`, sehingga operasi ini perlu konfirmasi sebelum dipakai di proyek kelompok.
