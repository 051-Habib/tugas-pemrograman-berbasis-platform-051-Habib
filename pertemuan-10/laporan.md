# Laporan Praktikum Pertemuan 10
## Pencarian, Pagination, dan Tampilan Responsif

- Nama: Habibullah Sukron
- NIM: 2024520051
- Mata kuliah: Pemrograman Berbasis Platform
- Tanggal praktikum: 8-9 Desember 2026

## 1. Tujuan
Menjalankan fitur pencarian dan pagination jadwal, menjelaskan aliran datanya, menguji kasus berhasil dan gagal, serta memeriksa tampilan pada lebar 360 px dan penggunaan keyboard.

## 2. Lokasi File
| File | Isi yang dipelajari |
|---|---|
| `web/src/App.svelte` | State `q`, `page`, `total`, `limit`; fungsi `muat`, `jalankan`, `simpan`; form pencarian dan tombol halaman |
| `web/src/style.css` | Flex wrap, `min-width: 0`, `clamp`, media query, `focus-visible` |

Perubahan kode: tidak ada. Praktikum ini berupa verifikasi fitur dari implementasi akhir yang sudah tersedia.

## 3. Potongan Fungsi Penting

### Memuat daftar sesuai pencarian dan halaman
```ts
async function muat() {
  const hasil = await api<DaftarJadwal>(`/jadwal?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`);
  daftar = hasil.data; total = hasil.meta.total;
  if (token) milikSaya = (await api<{ data: Pendaftaran[] }>('/peserta/me', token)).data;
}
```
`encodeURIComponent` membuat karakter seperti `&` dikirim sebagai bagian dari teks pencarian, bukan pemisah parameter. `limit` bernilai 5.

### Pencarian mengembalikan halaman ke 1
```svelte
<form onsubmit={(event) => { event.preventDefault(); page = 1; void jalankan(muat); }}>
```
Tanpa reset, pengguna di halaman 2 bisa melihat daftar kosong walaupun hasil pencarian ada di halaman 1.

### Tombol halaman
```svelte
<button disabled={busy || page <= 1} ...>Sebelumnya</button>
<button disabled={busy || page * limit >= total} ...>Berikutnya</button>
```
Dengan 8 jadwal dan limit 5, di halaman 1 nilai `1 * 5 >= 8` salah, sehingga **Berikutnya** aktif. Di halaman 2 nilai `2 * 5 >= 8` benar, sehingga tombol nonaktif.

### Tampilan responsif
```css
form, nav { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
input { min-width: 0; width: 100%; }
@media (max-width: 480px) { main { padding: 12px; } section { padding: 16px; } }
```
Input dan tombol dapat berpindah baris, dan padding mengecil di layar ponsel.

## 4. Perintah Menjalankan
Prasyarat: database MySQL (Docker, port 3307) dan backend aktif di port 3000. Perintah web dijalankan dari root repository.

```bash
# folder lampiran-kode-lengkap/backend
node --env-file=.env src/server.js
# root repository, terminal lain
npm --prefix lampiran-kode-lengkap/web run dev
npm --prefix lampiran-kode-lengkap/web run check
npm --prefix lampiran-kode-lengkap/web run build
```

| Perintah | Hasil aktual | Bukti |
|---|---|---|
| Backend | `API siap pada port 3000` | Gambar 1 |
| `run dev` | Berhasil, Vite berjalan di port 5173 | Gambar 2 |
| Web setelah login admin | "Login berhasil", daftar kelas tampil | Gambar 3 |
| `run check` | Berhasil, 0 errors dan 0 warnings | Gambar 4 |
| `run build` | Berhasil, 110 modules transformed, built in 804ms | Gambar 4 |

Catatan: saat Gambar 3 diambil terdapat 7 jadwal; jadwal ke-8 (`Jaringan & API`) dibuat pada langkah 5.1.

Bukti backend berjalan:

![Backend berjalan di port 3000](Bukti/00-backend-jalan.png)

*Gambar 1. Backend menampilkan "API siap pada port 3000"*

Bukti web berjalan:

![Vite dev server berjalan](Bukti/00c-run-dev.png)

*Gambar 2. `npm run dev` menjalankan web di port 5173*

![Login admin berhasil](Bukti/00a-web-jalan.png)

*Gambar 3. Login admin berhasil dan daftar kelas tampil di `http://localhost:5173`*

Bukti pemeriksaan kode (`check` dan `build`):

![Hasil check dan build](Bukti/00b-check-build.png)

*Gambar 4. `svelte-check` menemukan 0 errors dan 0 warnings, `vite build` berhasil dalam 804ms*

## 5. Latihan Verifikasi

### 5.1 Pencarian dengan tanda &
Langkah: login admin, buat jadwal `Jaringan & API`, buka DevTools tab Network (Fetch/XHR), cari `Jaringan & API`, lalu lihat Request URL.

Hasil aktual: Request URL `http://localhost:3000/api/v1/jadwal?q=Jaringan%20%26%20API&page=1&limit=5`, status 200 OK. Tanda `&` pada judul terkirim sebagai `%26`, tidak menjadi parameter tambahan. Jadwal `Jaringan & API` tampil dengan keterangan "Halaman 1 · 1 jadwal".

![Pencarian dengan tanda &](Bukti/01-cari-ampersand.png)

*Gambar 5. Request URL memuat `q=Jaringan%20%26%20API` dengan status 200 OK, hasil pencarian tampil di sebelah kiri*

### 5.2 Delapan jadwal, pindah halaman, lalu cari
Hasil aktual: Dengan 8 jadwal, tombol **Berikutnya** membuka "Halaman 2 · 8 jadwal" berisi 3 jadwal; **Sebelumnya** aktif dan **Berikutnya** nonaktif. Setelah mencari `Jaringan` dari halaman 2, tampilan kembali ke "Halaman 1 · 1 jadwal".

![Halaman 2](Bukti/02a-halaman-2.png)

*Gambar 6. "Halaman 2 · 8 jadwal" berisi 3 jadwal, tombol Berikutnya nonaktif*

![Kembali ke halaman 1](Bukti/02b-kembali-halaman-1.png)

*Gambar 7. Setelah mencari `Jaringan`, tampilan kembali ke "Halaman 1 · 1 jadwal"*

### 5.3 Keyboard Tab dan lebar 360 px
Lebar diatur 360 px lewat mode perangkat di DevTools, lalu tombol Tab ditekan berulang.

| Yang diperiksa | Diharapkan | Hasil aktual |
|---|---|---|
| Label | NIM, Password, Cari judul terbaca | Terbaca jelas |
| Fokus | Garis fokus terlihat pada input dan tombol | Bingkai oranye tebal terlihat pada kotak NIM saat Tab ditekan (Gambar 8) |
| Pesan | Teks status terbaca | "Belum ada jadwal untuk pencarian ini." dan "Halaman 1 · 0 jadwal" terbaca (Gambar 9) |
| Tombol | Terbaca dan tidak terpotong | Masuk, Cari, Sebelumnya, Berikutnya terbaca; **Berikutnya** pindah ke baris bawah (Gambar 9) |
| Layout | Tidak ada geser horizontal | Seluruh konten muat dalam lebar 360 px; tidak terlihat bar scroll horizontal pada Gambar 8 dan Gambar 9 |

![Layar 360 px dengan fokus keyboard](Bukti/03-layar-360.png)

*Gambar 8. Lebar 360 px, bingkai fokus oranye pada kotak NIM*

![Pencarian tanpa hasil di 360 px](Bukti/04-kosong.png)

*Gambar 9. Pencarian `zzzz-tidak-ada` di lebar 360 px menampilkan keadaan kosong, request berstatus 200*

## 6. Tabel Hasil
| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | 8 jadwal, klik **Berikutnya** | Tampil "Halaman 2" berisi jadwal sisanya | "Halaman 2 · 8 jadwal" berisi 3 jadwal | Gambar 6 |
| Berhasil | Cari `Jaringan & API` | `&` terkirim sebagai `%26` | Request URL memuat `q=Jaringan%20%26%20API`, status 200 | Gambar 5 |
| Kosong | Cari `zzzz-tidak-ada` | "Belum ada jadwal untuk pencarian ini." | Pesan tampil, "Halaman 1 · 0 jadwal", request status 200 | Gambar 9 |
| Gagal (jaringan) | Backend dihentikan (Ctrl+C), klik **Cari** | Pesan error tampil, halaman tidak crash | Muncul "Failed to fetch"; halaman tetap tampil. Daftar saat itu kosong karena halaman berada dalam keadaan kosong/dimuat ulang saat backend mati | Gambar 10 |
| Gagal (akses) | Buka web lewat `http://127.0.0.1:5173` | Data dimuat | "Failed to fetch"; Console: diblokir CORS karena backend hanya mengizinkan origin `http://localhost:5173` | Gambar 11 |
| Pulih | Backend dihidupkan lagi, klik **Cari** | Daftar kembali normal | Pesan error hilang, "Halaman 1 · 8 jadwal" tampil | Gambar 12 |

Bukti kasus gagal dan pulih:

![Backend mati](Bukti/05-backend-mati.png)

*Gambar 10. Backend dihentikan, klik Cari menampilkan "Failed to fetch" tanpa halaman crash*

![Error CORS di 127.0.0.1](Bukti/06-cors-127.png)

*Gambar 11. Web dibuka lewat `127.0.0.1:5173`: request diblokir CORS policy karena origin yang diizinkan hanya `http://localhost:5173`*

![Pulih setelah backend hidup](Bukti/07-pulih.png)

*Gambar 12. Setelah backend dihidupkan lagi, "Halaman 1 · 8 jadwal" tampil tanpa pesan error*

## 7. Pertanyaan Penjelasan Kode

### 7.1 Dari mana input fitur ini berasal, dan di file mana diperiksa?
Input berasal dari pengguna: kolom **Cari judul** mengisi `q` melalui `bind:value`, dan tombol **Sebelumnya/Berikutnya** mengubah `page`. Nilai `limit` tetap 5 di kode.

Di sisi browser, pemeriksaan ada di `web/src/App.svelte`: kolom cari dibatasi `maxlength="120"`, tombol halaman dinonaktifkan di batas awal dan akhir, dan `q` di-encode sebelum masuk URL. Di sisi server, `page` dan `limit` dibatasi pada handler `GET /jadwal` di folder `backend/src`. Pemeriksaan server tetap diperlukan karena request bisa dikirim tanpa melalui halaman web.

### 7.2 Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan?
- `muat()` mengisi state `daftar`, `total`, dan `milikSaya`.
- `jalankan()` mengatur `busy` dan `pesan`, serta memanggil `logout()` jika status 401.
- `simpan()`, `hapus()`, `daftarKelas()`, dan `batal()` mengubah data di server, lalu memanggil `muat()`.

Selama proses, tampil "Memproses…" dan tombol aksi dinonaktifkan. Daftar diperbarui setelah respons diterima dan state diisi. Pesan berhasil atau error terlihat setelah `busy` kembali `false`.

### 7.3 Apa yang terjadi jika request gagal sebelum dan sesudah penyimpanan?
Contoh fungsi `simpan()`:

```ts
await api(editId ? `/jadwal/${editId}` : '/jadwal', token, editId ? 'PUT' : 'POST', { judul, kapasitas });
judul = ''; kapasitas = 20; editId = null; page = 1;
await muat(); pesan = 'Jadwal disimpan';
```

- **Gagal sebelum penyimpanan** (misalnya validasi ditolak atau server tidak terjangkau): baris sesudah `api(...)` tidak dijalankan. Isi form tetap ada, pesan error tampil, dan data tidak berubah. Kasus serupa terlihat pada pengujian backend mati (Gambar 10): pesan "Failed to fetch" muncul dan halaman tidak crash.
- **Gagal sesudah penyimpanan** (POST/PUT berhasil, tetapi `muat()` gagal): data sudah tersimpan dan form sudah dikosongkan, tetapi daftar belum diperbarui dan yang tampil pesan error. Pengguna sebaiknya memuat ulang daftar dengan **Cari** sebelum menyimpan lagi agar tidak membuat jadwal ganda.
- **Respons hilang setelah server menyimpan:** browser tidak dapat memastikan hasilnya. Form masih terisi, sehingga daftar perlu diperiksa dulu sebelum mengirim ulang.

Jika statusnya 401, pengguna juga dikeluarkan dari sesi.

## 8. Temuan dari Pembacaan Kode
Temuan berikut berasal dari membaca kode dan belum diuji langsung.
1. `page++`/`page--` dijalankan sebelum request. Jika gagal, nomor halaman berubah tetapi daftar masih yang lama.
2. Teks cari yang sudah diketik tetapi belum dikirim ikut terpakai saat menekan tombol halaman, tanpa kembali ke halaman 1.
3. Pagination offset bisa bergeser jika pengguna lain menambah atau menghapus jadwal di antara dua request.

## 9. Kendala
1. **CORS saat memakai `127.0.0.1`:** web yang dibuka lewat `http://127.0.0.1:5173` menampilkan "Failed to fetch" karena backend hanya mengizinkan origin `http://localhost:5173`. Solusi: membuka web lewat `http://localhost:5173`. Bukti: Gambar 11.
2. **Database belum menyala:** backend gagal dengan error `P1001` (tidak dapat menjangkau `localhost:3307`). Solusi: menyalakan Docker Desktop dan menjalankan `docker start lampiran-kode-lengkap-db-1`.
3. **Prisma Client belum di-generate:** muncul error "@prisma/client did not initialize yet". Solusi: `npx prisma generate` di folder `backend`.
4. **`JWT_SECRET` tidak valid:** backend menolak jalan karena `JWT_SECRET` di `.env` masih berawalan `GANTI_`. Solusi: mengganti dengan nilai acak 64 karakter. Nilai rahasia tidak dicantumkan di laporan dan file `.env` tidak di-commit.
5. **Port 3000 terpakai (`EADDRINUSE`):** backend sudah berjalan di terminal lain. Solusi: memakai terminal backend yang sudah hidup.

## 10. Kesimpulan
Fitur pencarian dan pagination berjalan sesuai kontrak: karakter `&` dikirim sebagai `%26`, tombol **Berikutnya** aktif pada jadwal lebih dari lima, pencarian mengembalikan tampilan ke halaman 1, dan pencarian tanpa hasil menampilkan keadaan kosong. Layout tetap terbaca pada lebar 360 px dengan fokus keyboard yang terlihat. Saat backend mati, aplikasi menampilkan pesan "Failed to fetch" tanpa crash dan pulih setelah backend dihidupkan lagi. Kendala selama praktikum bersumber dari lingkungan (database, Prisma Client, `JWT_SECRET`, CORS), bukan dari kode fitur.
