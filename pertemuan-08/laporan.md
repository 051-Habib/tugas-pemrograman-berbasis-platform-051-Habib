# Laporan Praktikum Pertemuan 8: Web Svelte dan Checkpoint UTS

- Nama: Habibullah Sukron
- NIM: 2024520051
- Mata kuliah: Pemrograman Berbasis Platform
- Tanggal pengujian: 5 Desember 2026
- HEAD repository saat pengujian: `e95b849` (folder `lampiran-kode-lengkap` belum dilacak Git di repository ini)

## 1. Tujuan

Menjalankan web Svelte yang terhubung ke API, menjelaskan aliran datanya, serta menguji kasus berhasil dan gagal.

## 2. Lokasi file

| File | Fungsi |
|---|---|
| `lampiran-kode-lengkap/web/package.json` | Script `dev`, `build`, `preview`, `check` |
| `lampiran-kode-lengkap/web/src/main.ts` | Memasang komponen `App` ke elemen `app` |
| `lampiran-kode-lengkap/web/src/lib/api.ts` | Tipe data, `ApiError`, dan helper HTTP `api()` |
| `lampiran-kode-lengkap/web/.env` | Disalin dari `.env.example`, berisi konfigurasi `VITE_API_URL` |

Berkas lain yang dipelajari: `web/src/App.svelte` (tampilan dan state), `backend/src/app.js` (route dan validasi).

**Perubahan:** source aplikasi tidak diubah. `web/.env` disalin dari `.env.example` untuk konfigurasi alamat API, dan `pertemuan-08/demo-uts.mjs` ditambahkan untuk menjalankan demo UTS secara berurutan.

## 3. Potongan fungsi penting

```ts
export async function api<T>(path: string, token = '', method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    method, signal: AbortSignal.timeout(10000),
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok) throw new ApiError(response.status, data.message || 'Permintaan gagal');
  return data as T;
}
```

Fungsi ini menjadi satu pintu untuk request ke API: menambahkan token bila ada, mengubah body menjadi JSON, membatasi waktu tunggu 10 detik, menangani status 204 sebelum membaca JSON, dan melempar `ApiError` bila respons tidak berhasil.

## 4. Perintah menjalankan

Dari root repository, dengan backend aktif di port 3000 dan database sudah dimigrasi serta di-seed:

```powershell
npm --prefix lampiran-kode-lengkap/web install
cp lampiran-kode-lengkap/web/.env.example lampiran-kode-lengkap/web/.env
npm --prefix lampiran-kode-lengkap/web run dev
```

Di terminal lain:

```powershell
npm --prefix lampiran-kode-lengkap/web run check
npm --prefix lampiran-kode-lengkap/web run build
```

Web dibuka di `http://localhost:5173`. Database berjalan di Docker (port 3307):

```powershell
docker start lampiran-kode-lengkap-db-1
cd lampiran-kode-lengkap\backend
node --env-file=.env src/server.js
```

Demo UTS dijalankan dari root repository:

```powershell
node pertemuan-08/demo-uts.mjs
```

![Persiapan](Bukti/00-persiapan.png)

*Gambar 1. Backend siap pada port 3000*

## 5. Latihan implementasi dan verifikasi

### 5.1 Alur index.html sampai MySQL

1. **index.html** menyediakan `div` dengan id `app` dan memuat `main.ts` sebagai module.
2. **main.ts** memanggil `mount(App, ...)` untuk memasang komponen pada `div` tersebut, sekaligus memuat `style.css`.
3. **App.svelte** adalah titik masuk tampilan. Komponen ini menerima aksi pengguna dan menampilkan hasilnya.
4. **api.ts** menyusun request HTTP ke alamat dasar API (bawaan: `http://localhost:3000/api/v1`).
5. **Express** (proses terpisah di port 3000) menerima request, memeriksa asal (CORS), autentikasi bila perlu, dan input.
6. **Prisma** menerjemahkan operasi data menjadi query.
7. **MySQL** menyimpan atau mengambil data. Hasilnya kembali lewat Prisma, Express, `api()`, lalu ditampilkan oleh `App.svelte`.

Web (port 5173) dan API (port 3000) berbeda origin, sehingga `WEB_ORIGIN` di backend harus sesuai dengan alamat web.

### 5.2 Backend dimatikan

1. Matikan backend (Ctrl+C pada terminalnya).
2. Muat ulang web dan catat pesannya.
3. Hidupkan backend lagi, lalu klik **Cari**.

- Saat backend mati: muncul pesan `Failed to fetch`, daftar menjadi 0 jadwal, dan halaman tetap tampil. Tulisan "Belum ada jadwal untuk pencarian ini." juga muncul, walaupun penyebabnya API mati.
- Setelah backend hidup dan klik **Cari**: pesan error hilang dan 6 jadwal tampil kembali.

![API mati](Bukti/02-api-mati.png)

*Gambar 2. Tampilan web saat backend dimatikan*

![API pulih](Bukti/03-api-pulih.png)

*Gambar 3. Jadwal tampil kembali setelah backend dinyalakan*

### 5.3 Demo UTS

| Pemeriksaan | Diharapkan | Hasil aktual |
|---|---|---|
| Health | 200 | 200 |
| Login mahasiswa dan admin | 200 | 200 |
| Login password salah | 401 | 401, "NIM atau password salah" |
| Mahasiswa menambah jadwal | 403 | 403, "Akses ditolak" |
| Tambah / baca / ubah / hapus jadwal | 201 / 200 / 200 / 204 | 201 / 200 / 200 / 204 |
| Pendaftaran pertama / kedua | 201 / 409 | 201 / 409, "Sudah terdaftar" |

Jumlah hasil yang tidak sesuai: 0. Jadwal uji dihapus setelah demo.

![Demo UTS](Bukti/07-demo-uts.png)

*Gambar 4. Hasil demo UTS*

## 6. Hasil praktikum

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Buka web dengan API aktif | Enam jadwal contoh | Total 6 jadwal, 5 di halaman pertama | `Bukti/01-daftar-jadwal.png` |
| Berhasil | Cari `zzzz` | Daftar kosong | 0 jadwal, "Belum ada jadwal untuk pencarian ini." | `Bukti/04-cari-kosong.png` |
| Gagal | Backend dimatikan, muat ulang | Pesan kegagalan, bukan layar kosong | `Failed to fetch`, halaman tetap tampil | `Bukti/02-api-mati.png` |
| Berhasil | `run check` | 0 error | 0 errors, 0 warnings | `Bukti/05-check.png` |
| Berhasil | `run build` | `web/dist` terbentuk | 110 modules, built in 742ms | `Bukti/06-build.png` |

![Daftar jadwal](Bukti/01-daftar-jadwal.png)

*Gambar 5. Daftar jadwal dengan API aktif*

![Pencarian kosong](Bukti/04-cari-kosong.png)

*Gambar 6. Pencarian yang tidak cocok*

![Check](Bukti/05-check.png)

*Gambar 7. Pemeriksaan svelte-check*

![Build](Bukti/06-build.png)

*Gambar 8. Build produksi*

## 7. Pertanyaan penjelasan kode

### 7.1 Dari mana input fitur berasal, dan di file mana diperiksa?

Fitur pencarian jadwal menerima input dari kotak **Cari judul** di `web/src/App.svelte`, yang terhubung ke state `q` lewat `bind:value` dan dibatasi `maxlength="120"`. Fungsi `muat()` mengirimnya sebagai `GET /jadwal?q=...&page=...&limit=5`, dengan `q` diamankan memakai `encodeURIComponent`.

Pemeriksaan di server ada di `backend/src/app.js` melalui `querySchema.parse(req.query)`: `q` dipangkas spasinya dan maksimal 120 karakter, `page` bilangan bulat 1 sampai 10000, `limit` bilangan bulat 1 sampai 100. Pemeriksaan di browser hanya membantu pengguna; pemeriksaan di server tetap diperlukan karena request bisa dikirim tanpa web.

### 7.2 Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan?

- `muat()` mengubah state `daftar`, `total`, dan `milikSaya` (jika sudah login). Fungsi ini hanya membaca data.
- `login()` mengubah `token` dan `user`.
- `simpan()`, `hapus()`, `daftarKelas()`, dan `batal()` mengubah data di database lewat API, lalu memanggil `muat()`.
- `jalankan()` mengatur `busy` dan `pesan`, menangkap error, dan memanggil `logout()` bila status 401.

Respons ditampilkan setelah `await` selesai dan nilainya dimasukkan ke variabel `$state`; Svelte lalu memperbarui tampilan.

### 7.3 Bagaimana jika request gagal sebelum dan sesudah penyimpanan?

Fungsi yang dibahas: `daftarKelas(id)`, yang menjalankan `api(.../peserta, token, 'POST')`, lalu `muat()`, lalu mengisi pesan "Pendaftaran berhasil".

**Gagal sebelum penyimpanan.** Contohnya backend mati, token tidak sah (401), atau sudah terdaftar (409). Pendaftaran baru tidak tersimpan. `jalankan()` menampilkan pesan error, dan pada 401 pengguna dikeluarkan.

**Gagal sesudah penyimpanan.** Contohnya `POST` sudah tersimpan tetapi responsnya tidak sampai, atau `POST` berhasil lalu `muat()` gagal. Data ada di database, tetapi pesan "Pendaftaran berhasil" tidak muncul dan daftar di layar bisa masih lama. Pengguna perlu memuat ulang daftar sebelum mencoba lagi; pendaftaran ulang akan ditolak dengan 409.

Skenario ini dijelaskan dari pembacaan kode, bukan dari pengujian.

## 8. Kendala

| Kendala | Penanganan |
|---|---|
| `Can't reach database server at localhost:3307` | Container database dinyalakan dengan `docker start` |
| `EADDRINUSE` pada port 3000 | Proses Node lama dihentikan dengan `Stop-Process`, lalu backend dijalankan ulang |
| `Failed to fetch` saat web dibuka lewat `127.0.0.1:5173` | Dibuka lewat `localhost:5173`. Diduga karena CORS: origin kedua alamat berbeda |

**Belum terpenuhi:**
- Test MySQL pendaftaran pada Pertemuan 6 dan 7 gagal (`undefined !== 409`, diagnosis P2028) dan belum diuji ulang. Demo 201/409 di atas mengirim request satu per satu, sehingga tidak membuktikan perilaku saat request bersamaan.
- Folder `lampiran-kode-lengkap` belum dilacak Git, sehingga hash `e95b849` belum mewakili kode aplikasi yang diuji.

## 9. Kesimpulan

Web Svelte berhasil terhubung ke API dan menampilkan 6 jadwal. Kasus pencarian kosong dan API mati sesuai harapan, `check` tanpa error, `build` berhasil, dan seluruh status pada demo UTS sesuai. Dari praktikum ini dipahami bahwa web, API, dan database adalah proses terpisah, origin harus cocok dengan pengaturan CORS, dan validasi utama dilakukan di server.
