# Laporan Praktikum Pertemuan 4: Database dengan Prisma dan MySQL

- **Nama:** Habibullah Sukron
- **NIM:** 2024520051
- **Mata kuliah:** Pemrograman Berbasis Platform
- **Tanggal pengujian:** 30 November 2026
- **Lingkungan:** Windows, PowerShell di VS Code, Node.js v24.22.1, Prisma 6.19.3, MySQL melalui Docker Compose

## 1. Tujuan
Menjalankan backend dengan database MySQL, memahami schema, seed, dan siklus koneksi, serta menguji satu kasus berhasil dan satu kasus gagal.

## 2. Lokasi file

| File | Peran | Perubahan |
|---|---|---|
| `backend/.env` | `DATABASE_URL` dan `JWT_SECRET` | `JWT_SECRET` diganti dengan nilai acak baru. File ini tidak di-commit |
| `backend/prisma/fixtures.json` | Data awal seed | Nama satu akun diubah sementara untuk Latihan 2 |
| `backend/prisma/schema.prisma` | Struktur database | Dipelajari, tidak diubah |
| `backend/prisma/seed.js`, `seed-data.js` | Pengisian data | Dipelajari, tidak diubah |
| `backend/src/db.js`, `server.js` | Koneksi dan server | Dipelajari, tidak diubah |
| `backend/src/app.js` | Route dan validasi input | Dipelajari, tidak diubah |

**Alasan perubahan:** `JWT_SECRET` diganti agar tidak memakai nilai contoh. `fixtures.json` diubah untuk membuktikan bahwa seed tidak menimpa data lama.

## 3. Perintah menjalankan

```bash
cd lampiran-kode-lengkap
docker compose up -d --wait
cd backend
npm install
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
# salin hasilnya ke JWT_SECRET di .env
npm run generate
npm run db:deploy
npm run db:seed
npm run dev
```

Dari terminal lain (di Windows PowerShell gunakan `curl.exe`):

```bash
curl -i http://localhost:3000/api/v1/health
```

Hasil yang diharapkan: status `200` dan `{"status":"ok"}`.

## 4. Potongan fungsi penting

Seed memakai `upsert` dengan `update` kosong:

```js
const stored = await tx.user.upsert({ where: { nim: user.nim }, update: {}, create: user });
```

Jika NIM belum ada, akun dibuat. Jika sudah ada, tidak ada field yang diubah.

Pemeriksaan pendaftaran dan kapasitas:

```js
if (existing) continue;
const jadwal = await tx.jadwal.findUnique({ where: { id: item.jadwalId } });
const jumlah = await tx.peserta.count({ where: { jadwalId: item.jadwalId } });
if (jumlah < jadwal.kapasitas) await tx.peserta.create({ data: key });
```

Pendaftaran yang sudah ada dilewati. Peserta baru hanya ditambahkan jika kapasitas masih tersedia.

Server terhubung ke database sebelum menerima request:

```js
await db.$connect();
const server = app.listen(/* port, host, callback */);
```

(Potongan kedua diringkas.)

## 5. Latihan implementasi

### Setup
`db:deploy` menemukan 1 migrasi dan menampilkan `No pending migrations to apply`, sehingga migrasi sudah diterapkan sebelumnya. Seed dijalankan dua kali. API menampilkan pesan siap pada port 3000, dan health pada pukul 16.50.13 WIB menghasilkan `200 OK` dengan `{"status":"ok"}`. Jumlah akun diperiksa pada Latihan 2b.

![01a-setup](Bukti/01a-setup.png)

*Gambar 1. Seed berhasil dan API siap pada port 3000*

![01b-health](Bukti/01b-health.png)

*Gambar 2. Health menghasilkan 200 OK*

### Latihan 1: Restart API dan login ulang
Login memakai `POST /api/v1/auth/login` dengan akun seed `2026002`.

| Waktu (WIB) | Tindakan | Hasil aktual |
|---|---|---|
| 17.16.51 | Login sebelum restart | Status 200, id 2, Citra Contoh, MAHASISWA |
| Setelahnya | API dihentikan, lalu dijalankan lagi dengan `npm run dev`, tanpa seed | API siap pada port 3000 |
| 18.10.14 | Login sesudah restart | Status 200, id 2, Citra Contoh, MAHASISWA |

**Penjelasan:** data di array JavaScript hilang saat proses berhenti. Di `app.js`, login membaca akun dengan `db.user.findUnique`, yaitu dari MySQL. Akun yang sama tetap bisa dipakai setelah API dijalankan ulang, sehingga penyimpanannya tidak bergantung pada memori proses API.

![02-login-sebelum](Bukti/02-login-sebelum.png)

*Gambar 3. Login sebelum API di-restart*

![03a-api-berhenti](Bukti/03a-api-berhenti.png)

*Gambar 4. API berhenti dan prompt terminal muncul kembali*

![03b-api-nyala](Bukti/03b-api-nyala.png)

*Gambar 5. API dijalankan kembali*

![03c-login-sesudah](Bukti/03c-login-sesudah.png)

*Gambar 6. Login sesudah API di-restart*

### Latihan 2a: Foreign key
| Foreign key | Merujuk ke | Saat dihapus | Saat diubah | Cocok dengan schema? |
|---|---|---|---|---|
| `Peserta.jadwalId` | `Jadwal.id` | CASCADE | CASCADE | Cocok |
| `Peserta.userId` | `User.id` | CASCADE | CASCADE | Cocok |

`ON DELETE CASCADE` sesuai dengan `onDelete: Cascade`. `ON UPDATE CASCADE` tidak ditulis di schema karena merupakan bawaan Prisma untuk relasi ini.

![04-foreign-key](Bukti/04-foreign-key.png)

*Gambar 7. Foreign key pada SQL migrasi*

### Latihan 2b: Mengubah nama pada seed
Nama akun `2026002` di `fixtures.json` diubah dari `Citra Contoh` menjadi `Citra Uji`, lalu `npm run db:seed` dijalankan.

**Hasil aktual:** seed berhasil. Di Prisma Studio, akun `2026002` tetap bernama **Citra Contoh**. Tabel `User` berisi 3 akun, NIM `2026002` muncul satu kali, dan tabel `Peserta` berisi 2 data.

**Alasan:** `upsert` mencari akun berdasarkan `nim`. Akun yang ditemukan diproses dengan `update: {}`, sehingga nama baru tidak diterapkan. Nama dari fixture hanya dipakai ketika akun dibuat. Hal yang sama berlaku untuk password, jadi seed bukan perintah reset password.

![05a-fixture-diubah](Bukti/05a-fixture-diubah.png)

*Gambar 8. Nama pada fixtures.json diubah menjadi Citra Uji*

![05b-seed-ulang](Bukti/05b-seed-ulang.png)

*Gambar 9. Seed dijalankan ulang*

![05c-database-user](Bukti/05c-database-user.png)

*Gambar 10. Nama di database tetap Citra Contoh*

(Kolom `passwordHash` pada gambar terakhir sengaja ditutup.)

### Latihan 3: Akses database ditolak
Penolakan akses karena username atau password tidak ditemui selama praktikum. Jika terjadi, kredensial di `DATABASE_URL` dicocokkan dengan file compose, tanpa menghapus volume database.

## 6. Hasil pengujian

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Login akun `2026002` sebelum dan sesudah restart API | Login berhasil pada keduanya | Status 200 dengan akun yang sama | `02`, `03a`, `03b`, `03c` |
| Gagal | `docker compose stop`, lalu `npm run db:seed` | Error koneksi database, tanpa pesan sukses | `Can't reach database server at localhost:3307`, kode `P1001`, exit code 1 | `06a-1`, `06a-2` |
| Gagal | Panggil `/api/v1/health` saat database mati | Respons bukan 200 | `500 Internal Server Error`, `{"message":"Gangguan server"}` (19.57.55 WIB) | `06b` |
| Pemulihan | `docker compose up -d --wait`, lalu panggil health | Database sehat dan health 200 | `Healthy`, `200 OK`, `{"status":"ok"}` (20.06.47 WIB) | `06c` |

Header `Date` pada respons HTTP memakai GMT. Waktu di atas sudah diubah ke WIB (GMT+7).

![06a-1-database-mati](Bukti/06a-1-database-mati.png)

*Gambar 11. Database dihentikan, lalu seed dijalankan*

![06a-2-seed-gagal](Bukti/06a-2-seed-gagal.png)

*Gambar 12. Seed gagal dengan kode P1001*

![06b-health-gagal](Bukti/06b-health-gagal.png)

*Gambar 13. Health menghasilkan 500 saat database mati*

![06c-pulih](Bukti/06c-pulih.png)

*Gambar 14. Database pulih dan health kembali 200 OK*

## 7. Pertanyaan penjelasan kode
Fungsi yang dibahas adalah `seedDemo(db)`.

### 1. Dari mana input berasal, dan di mana diperiksa?
Data seed berasal dari `fixtures.json`. File ini dibaca di `seed-data.js` dengan `readFileSync`, lalu diubah menjadi objek dengan `JSON.parse`. Alamat database berasal dari `DATABASE_URL` di `.env`.

Input dari pengguna lewat API, misalnya login, berasal dari `req.body` dan diperiksa di `app.js` dengan skema Zod. `akunSchema` mewajibkan `nim` berupa 7 sampai 20 digit dan `password` 6 sampai 72 karakter. Pada register, `nama` juga diperiksa, field tambahan ditolak dengan `strict()`, dan `role` ditetapkan server sebagai `MAHASISWA`. Pemeriksaan Zod ini tidak dipakai oleh seed.

Pemeriksaan data seed ada di beberapa tempat:
- **`seed-data.js`:** `JSON.parse` memeriksa format JSON. `seedDemo` memeriksa apakah pendaftaran sudah ada dan apakah kapasitas masih tersedia.
- **Prisma dan database, berdasarkan `schema.prisma`:** tipe data, pilihan `Role` (`ADMIN` atau `MAHASISWA`), keunikan `nim`, keunikan pasangan `jadwalId` dan `userId`, serta relasi foreign key.

Pada source yang dibahas, `seedDemo` tidak memiliki validasi eksplisit untuk isi setiap field, misalnya nama kosong atau kapasitas negatif. Schema yang ditampilkan juga tidak menyatakan batas kapasitas harus positif.

### 2. Fungsi mana yang mengubah data, dan kapan hasilnya ditampilkan?
`seedDemo` mengubah database melalui `tx.user.upsert`, `tx.jadwal.upsert`, dan `tx.peserta.create` di dalam `db.$transaction`. Dengan `update: {}`, `upsert` hanya menambah data yang belum ada.

Sebelum transaksi, password di-hash dengan `bcrypt.hash`. Langkah ini belum mengubah database.

Pada API, contohnya register, data diubah oleh `db.user.create`, lalu respons `201` dikirim setelah penyimpanan selesai. Login hanya membaca data dengan `db.user.findUnique`, kemudian mengirim token dan data pengguna jika password cocok. Jika tidak cocok, kode melempar error `401`.

Seed dijalankan lewat terminal, jadi hasilnya berupa log, bukan respons HTTP. Di `seed.js`, pesan "Data fiktif siap" baru dicetak setelah `await seedDemo(db)` selesai tanpa error, yaitu setelah transaksi di-commit. Setelah itu blok `finally` menutup koneksi dengan `db.$disconnect()`.

### 3. Apa yang terjadi jika gagal sebelum dan sesudah penyimpanan?
Di sini "request" adalah satu kali eksekusi seed, dan titik penyimpanan adalah commit transaksi.

| Titik gagal | Contoh | Akibat |
|---|---|---|
| Sebelum transaksi | JSON rusak atau `bcrypt.hash` gagal | `seedDemo` belum menulis apa pun ke database |
| Di dalam transaksi, sebelum commit | `jadwalId` pada peserta tidak ditemukan, sehingga `jadwal.kapasitas` menimbulkan error | Transaksi di-rollback; akun dan jadwal yang baru dibuat pada eksekusi itu ikut dibatalkan |
| Sesudah commit | Proses terhenti sebelum pesan sukses tercetak, atau `db.$disconnect()` gagal | Data tetap tersimpan walaupun pengguna mungkin tidak melihat hasil sukses |

Jika koneksi putus tepat saat commit, status transaksi bisa tidak diketahui dari sisi aplikasi, sehingga database perlu diperiksa. Seed dirancang untuk dapat diulang: akun dan jadwal memakai `upsert`, sedangkan pendaftaran yang sudah ada dilewati.

Pada percobaan dengan database mati, jejak error menunjukkan kegagalan saat `db.$transaction` dipanggil (`Qr.transaction`) dengan kode `P1001`. Database tidak dapat dihubungi, dan pesan sukses tidak tercetak. Skenario gagal di tengah transaksi dan sesudah commit dalam tabel di atas merupakan analisis kode, tidak diuji.

Level isolasi `Serializable` membatasi gangguan antartransaksi yang berjalan bersamaan. Transaksi yang berkonflik dapat gagal, dan kode ini tidak mencoba ulang secara otomatis. Nomor auto increment juga bisa meloncat setelah rollback.

## 8. Kendala dan catatan
- `npm install` melaporkan 4 kerentanan tingkat *high*. `npm audit fix --force` tidak dijalankan agar versi paket tidak berubah.
- Prisma memberi peringatan bahwa `package.json#prisma` akan dihapus di Prisma 7, serta menawarkan pembaruan. Versi tetap 6.19.3 sesuai panduan.
- Prisma Studio sempat menampilkan `Unable to run script`. Tabel `User` kemudian dapat ditampilkan. Penyebab error tidak dipastikan.
- Mode `node --watch` sempat me-restart API otomatis setelah mendeteksi perubahan file di `node_modules`. Restart ini tidak dihitung sebagai restart untuk Latihan 1.
- Kecocokan yang ditunjukkan pada Latihan 2a mencakup foreign key. SQL untuk unique index tidak disertakan dalam bukti.

## 9. Kesimpulan
Backend berhasil berjalan dengan database MySQL. Akun yang sama dapat dipakai login sebelum dan sesudah restart API. Kedua foreign key pada SQL migrasi cocok dengan schema. Menjalankan ulang seed tidak mengubah nama akun lama dan jumlah akun tetap tiga. Saat database dimatikan, seed gagal dengan `P1001` dan health menghasilkan 500. Setelah database dinyalakan lagi, health kembali menghasilkan 200.
