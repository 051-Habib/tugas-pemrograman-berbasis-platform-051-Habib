# Tugas Mandiri 3 — Menganalisis Authentication (Autentikasi) dan Authorization (Otorisasi)

**Proyek:** Sistem Manajemen Parkir (SvelteKit + Express + MySQL)

## 1. Peran Pengguna

| No | Peran | Keterangan |
|----|-------|------------|
| 1 | Petugas | Petugas gerbang yang mencatat kendaraan masuk dan keluar setiap hari. |
| 2 | Admin | Pengelola sistem yang mengatur tarif, akun pengguna, dan data transaksi. |
| 3 | Pimpinan | Pemilik atau penanggung jawab lahan parkir yang memantau laporan pendapatan. |

## 2. Fitur Proyek

1. Mencatat kendaraan masuk
2. Mencatat kendaraan keluar dan menghitung biaya parkir
3. Melihat daftar kendaraan yang sedang parkir
4. Mengubah tarif parkir
5. Menambah akun pengguna baru
6. Melihat laporan pendapatan parkir
7. Menghapus data transaksi parkir

## 3. Tabel Hak Akses

Tanda ✅ berarti akses diizinkan. Tanda ❌ berarti akses ditolak dengan kode `403` bagi pengguna yang identitasnya sudah terverifikasi.

| Fitur | Petugas | Admin | Pimpinan | Endpoint |
|-------|:-------:|:-----:|:--------:|----------|
| Mencatat kendaraan masuk | ✅ | ✅ | ❌ | `POST /parkir/masuk` |
| Mencatat kendaraan keluar dan menghitung biaya | ✅ | ✅ | ❌ | `POST /parkir/keluar` |
| Melihat daftar kendaraan yang sedang parkir | ✅ | ✅ | ✅ | `GET /parkir` |
| Mengubah tarif parkir | ❌ | ✅ | ✅ | `PUT /tarif/:id` |
| Menambah akun pengguna baru | ❌ | ✅ | ❌ | `POST /pengguna` |
| Melihat laporan pendapatan parkir | ❌ | ✅ | ✅ | `GET /laporan/pendapatan` |
| Menghapus data transaksi parkir | ❌ | ✅ | ❌ | `DELETE /parkir/:id` |

## 4. Alasan Penggunaan Kode 401 dan 403

**Kode `401 Unauthorized`** dipakai ketika permintaan datang tanpa token, atau tokennya tidak valid atau sudah kedaluwarsa. Pada kondisi ini sistem belum bisa memastikan siapa pengirim permintaan, sehingga identitasnya dianggap belum terverifikasi. Contohnya, permintaan `POST /pengguna` tanpa header `Authorization` ditolak dengan `401` karena sistem tidak tahu siapa yang meminta.

**Kode `403 Forbidden`** dipakai ketika token valid sehingga identitas pengguna sudah terverifikasi, tetapi perannya tidak memiliki izin untuk fitur yang diminta. Sistem tahu siapa pengirimnya, namun aturan hak akses melarangnya. Contohnya, Petugas yang sudah login lalu memanggil `POST /pengguna` ditolak dengan `403` karena menambah akun hanya boleh dilakukan Admin.

Singkatnya, `401` menjawab pertanyaan "siapa kamu?", sedangkan `403` menjawab pertanyaan "kamu tahu siapa, tetapi kamu tidak boleh melakukan ini".

### Contoh Skenario pada Endpoint `POST /pengguna` (Menambah Akun Pengguna)

| Keadaan | Pemeriksaan | Hasil yang diharapkan pada endpoint terlindungi |
|---------|-------------|:-----------------------------------------------:|
| Pengguna tidak menyertakan token | Identitas belum terverifikasi | `401` |
| Admin menyertakan token valid dan menambah akun pengguna | Identitas dan hak akses memenuhi aturan | Permintaan diizinkan |
| Petugas menyertakan token valid dan menambah akun pengguna | Identitas valid, tetapi hak akses tidak memenuhi aturan | `403` |

## 5. Analisis: Hanya `requireAuth` Tanpa `requireRole`

Jika endpoint `POST /pengguna` hanya menggunakan `requireAuth`, sistem hanya memastikan bahwa pengguna sudah login dan tokennya valid. Akibatnya, Petugas atau Pimpinan yang sudah login tetap dapat menambah akun pengguna baru, termasuk akun dengan peran Admin, sehingga terjadi penyalahgunaan hak akses dan data sistem menjadi tidak aman. Karena itu endpoint sensitif harus dipasang `requireAuth` untuk memeriksa identitas, lalu `requireRole('admin')` untuk memeriksa hak akses.

```js
router.post('/pengguna', requireAuth, requireRole('admin'), tambahPengguna);
```
