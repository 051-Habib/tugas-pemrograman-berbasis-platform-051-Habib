# Laporan Praktikum Pertemuan 7: Autentikasi, Hak Akses, dan Pengujian

- **Nama:** Habibullah Sukron
- **NIM:** 2024520051
- **Mata kuliah:** Pemrograman Berbasis Platform
- **Tanggal pengujian:** 5 Desember 2026
- **Lingkungan:** Windows, PowerShell di VS Code, Node.js v24.22.1
- **Commit:** `a352dc8` (HEAD repo tugas saat pengujian; folder `lampiran-kode-lengkap` belum dilacak Git)

## 1. Tujuan
Memverifikasi autentikasi token, pembatasan role, penolakan pendaftaran dengan role ADMIN, dan aturan bisnis melalui test otomatis.

## 2. Lokasi file

| File | Peran | Perubahan |
|---|---|---|
| `backend/src/auth.js` | `publicUser`, `requireAuth`, `requireRole` | Diubah sementara untuk latihan 1, lalu dikembalikan |
| `backend/test/api.test.js` | Test HTTP, aturan bisnis, retry | Ditambah pemeriksaan register dengan role ADMIN |
| `backend/test/mysql.test.js` | Test dua request berebut satu kursi | Dipelajari, tidak diubah |

## 3. Perintah menjalankan

```powershell
# Dari root repository
npm --prefix lampiran-kode-lengkap/backend test

# Hanya jika MySQL, migrasi, dan DATABASE_URL siap
cd lampiran-kode-lengkap/backend
$env:RUN_DB_TESTS="1"; npm test
Remove-Item Env:RUN_DB_TESTS
```

## 4. Potongan fungsi penting

```js
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) return next(new HttpError(403, 'Akses ditolak'));
    next();
  };
}
```

`requireAuth` memeriksa header Bearer, memverifikasi token dengan algoritma HS256 beserta masa berlakunya, lalu membaca ulang pengguna dari database. Karena role diambil dari database, bukan dari token, perubahan role langsung berlaku. `requireRole` kemudian membandingkan role tersebut.

- **401:** identitas belum terbukti (tanpa token, token palsu, atau kedaluwarsa).
- **403:** identitas valid, tetapi role tidak cukup.

## 5. Latihan implementasi dan verifikasi

### Test awal

| Pemeriksaan | Diharapkan | Hasil aktual |
|---|---|---|
| `npm --prefix lampiran-kode-lengkap/backend test` | Semua lulus, test MySQL skipped | 5 test: 4 pass, 0 fail, 1 skipped (test MySQL) |

![01-test-awal](Bukti/01-test-awal.png)

*Gambar 1. Test awal tanpa database. Perhatikan ringkasan: 4 pass, 0 fail, 1 skipped (MySQL).*

### Latihan 1: Guard ADMIN dibuat selalu lolos

Perubahan sementara pada `requireRole`:

```js
if (false && req.user.role !== role) return next(new HttpError(403, 'Akses ditolak'));
```

| Kondisi | Diharapkan | Hasil aktual |
|---|---|---|
| Guard dirusak | Test HTTP gagal: mahasiswa menambah jadwal mendapat 201, bukan 403 | 5 test: 3 pass, 1 fail, 1 skipped. Test HTTP gagal: `201 !== 403` (`AssertionError`) |
| Guard dikembalikan | Test lulus kembali | 5 test: 4 pass, 0 fail, 1 skipped |

**Alasan:** membuktikan bahwa test benar-benar mendeteksi hilangnya pembatasan role. Perubahan ini tidak ikut di-commit.

![02-guard-rusak](Bukti/02-guard-rusak.png)

*Gambar 2. Guard ADMIN dirusak. Perhatikan `false &&` pada `auth.js` baris 27 dan error `201 !== 403` di terminal.*

![03-guard-pulih](Bukti/03-guard-pulih.png)

*Gambar 3. Test setelah guard dikembalikan: 4 pass, 0 fail, 1 skipped.*

### Latihan 2: Register dengan role ADMIN

Test bawaan sudah memeriksa status 400. Tambahan berikut juga memeriksa bahwa data tidak sampai disimpan:

```js
  let jumlahCreate = 0;
  const createAsli = db.user.create;
  db.user.create = async (args) => { jumlahCreate++; return createAsli(args); };
  const cobaAdmin = await request('/auth/register', '', 'POST', {
    nim: '2026004', nama: 'Penyusup', password: 'susup123', role: 'ADMIN',
  });
  assert.equal(cobaAdmin.status, 400);
  assert.equal(jumlahCreate, 0);
  db.user.create = createAsli;
```

| Input | Diharapkan | Hasil aktual |
|---|---|---|
| Register dengan `role: "ADMIN"` | 400, `db.user.create` tidak dipanggil | Test lulus (status 400, `jumlahCreate` 0). Seluruh test: 4 pass, 0 fail, 1 skipped |

![04-test-register](Bukti/04-test-register.png)

*Gambar 4. Tambahan test register role ADMIN di `api.test.js`, mulai komentar `// Tambahan P7` (baris 44 sampai 58).*

![04b-test-register-hasil](Bukti/04b-test-register-hasil.png)

*Gambar 5. Hasil test setelah tambahan: 4 pass, 0 fail, 1 skipped.*

### Test dengan database

| Pemeriksaan | Diharapkan | Hasil aktual |
|---|---|---|
| `RUN_DB_TESTS=1 npm test` | Semua test berjalan dan lulus, 0 skipped | 5 test: 4 pass, **1 fail**, 0 skipped. Test MySQL gagal di `test/mysql.test.js` baris 25: `undefined !== 409` |

![05-test-db](Bukti/05-test-db.png)

*Gambar 6. Test dengan MySQL: 4 pass, 1 fail. Perhatikan `undefined !== 409` pada `mysql.test.js` baris 25.*

**Analisis:** container database berstatus `Healthy`. Pemeriksaan sebelum baris 25 lolos, yaitu tepat satu request berhasil dan satu peserta tersimpan. Request yang kalah gagal tanpa properti `status`, padahal test mengharapkan 409. Pemeriksaan sesudah baris 25 (pembacaan oleh client kedua dan cascade) tidak sempat dijalankan.

Gejalanya sama dengan Pertemuan 6. Saat itu diagnosis menunjukkan error `P2028`. Diagnosis tersebut tidak diulang pada pertemuan ini.

## 6. Hasil pengujian

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Login `2026002` dengan password benar, lalu `GET /auth/me` | 200, data tanpa `passwordHash` | Test HTTP lulus | `Bukti/01-test-awal.png` |
| Gagal | `GET /auth/me` tanpa token, token palsu, atau kedaluwarsa | 401 | Test HTTP lulus | `Bukti/01-test-awal.png` |
| Gagal | Mahasiswa menambah jadwal | 403 | Test HTTP lulus | `Bukti/01-test-awal.png` |
| Gagal | Register dengan `role: "ADMIN"` | 400 | Test HTTP lulus | `Bukti/04b-test-register-hasil.png` |
| Gagal | Dua request berebut satu kursi (MySQL) | 1 berhasil, 1 ditolak 409 | 1 berhasil, 1 gagal tanpa status | `Bukti/05-test-db.png` |

Test HTTP memakai database palsu, sehingga hasilnya tidak membuktikan perilaku MySQL.

## 7. Pertanyaan penjelasan kode

### 1. Dari mana input berasal, dan di file mana diperiksa?
Token berasal dari header `Authorization: Bearer <token>` yang dikirim client. Token diperiksa oleh `requireAuth` di `backend/src/auth.js`: format header, tanda tangan, algoritma, masa berlaku, isi `sub`, dan keberadaan akun. Role diperiksa `requireRole` di file yang sama. Input body seperti data register atau jadwal berasal dari client dan divalidasi di sisi route (`backend/src/app.js`).

### 2. Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan?
`requireAuth` mengubah state request dengan mengisi `req.user = publicUser(user)`. Fungsi ini tidak mengubah database. Jika lolos, `next()` meneruskan request ke middleware atau handler berikutnya. Perubahan database dilakukan sesudahnya, misalnya saat jadwal dibuat. Respons sukses dikirim setelah handler selesai, sedangkan respons 401 atau 403 dikirim lewat penanganan error tanpa mencapai handler. Tampilan kepada pengguna bergantung pada client.

### 3. Apa yang terjadi jika gagal sebelum dan sesudah penyimpanan?
Contoh fungsi: `requireAuth`, yang menyimpan identitas ke `req.user`.

| Titik gagal | Contoh | Akibat |
|---|---|---|
| Sebelum `req.user` diisi | Header kosong, token tidak valid, akun tidak ditemukan | 401, handler tidak dijalankan, tidak ada data yang ditulis |
| Sesudah `req.user` diisi, sebelum database ditulis | Role tidak cukup (403) atau input tidak valid (400) | Request berhenti, database tidak berubah |
| Sesudah database ditulis | Koneksi putus sebelum respons diterima client | Data sudah tersimpan walau client mengira gagal. Client perlu membaca ulang sebelum mengirim lagi |

Baris terakhir adalah analisis kode, belum diuji.

## 8. Kendala dan catatan
- Test MySQL gagal (`undefined !== 409`). Source aplikasi dan file test MySQL tidak diubah, sehingga masalah ini belum teratasi.
- Token lengkap tidak disimpan sebagai bukti.

## 9. Kesimpulan
Tanpa database, 4 test lulus dan test MySQL dilewati. Saat guard ADMIN dibuat selalu lolos, test gagal dengan `201 !== 403`, lalu lulus kembali setelah dipulihkan. Register dengan role ADMIN ditolak 400 tanpa memanggil `db.user.create`. Dengan database asli, test MySQL gagal karena request yang kalah tidak menghasilkan 409, sehingga integrasi database belum lulus.
