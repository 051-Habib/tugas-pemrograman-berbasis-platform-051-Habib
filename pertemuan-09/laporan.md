# Laporan Praktikum Pertemuan 9: Web Svelte, CRUD Jadwal, dan Pendaftaran Kelas

- Mata kuliah: Pemrograman Berbasis Platform
- Nama / NIM: Habibullah Sukron / 2024520051
- Repo tugas individu: tugas-pemrograman-berbasis-platform-051-Habib (laporan ini di `pertemuan-09/laporan.md`)
- Repo proyek kelompok: tidak ada perubahan aplikasi pada pertemuan ini (hanya menjalankan dan menguji fitur)
- Tanggal praktik: 7 Desember 2026

---

## 1. Tujuan

Menjalankan fitur web (Svelte + Vite) yang terhubung ke API backend, menjelaskan fungsi utama dan aliran datanya, serta menguji satu kasus berhasil dan satu kasus gagal.

Yang diperagakan:

- Login admin menampilkan form tambah, ubah, dan hapus jadwal.
- Login mahasiswa menampilkan tombol Daftar dan daftar "Pendaftaran saya".
- Refresh halaman menghapus sesi di memori, sehingga pengguna harus login lagi.

## 2. Lingkungan dan perintah menjalankan

Prasyarat: backend aktif di port 3000 dan database sudah dimigrasi. Semua perintah dijalankan dari root repository.

```bash
# menjalankan web
npm --prefix lampiran-kode-lengkap/web run dev

# pengecekan setelah mengubah kode
npm --prefix lampiran-kode-lengkap/web run check
```

Urutan menyiapkan dan menjalankan backend (dijalankan sebelum web, dari root repository):

```bash
docker compose -f lampiran-kode-lengkap/compose.yaml up -d
npm --prefix lampiran-kode-lengkap/backend install
npm --prefix lampiran-kode-lengkap/backend run generate
npm --prefix lampiran-kode-lengkap/backend run db:deploy
npm --prefix lampiran-kode-lengkap/backend run db:seed
npm --prefix lampiran-kode-lengkap/backend run dev
```

Bukti database hidup (Docker Compose, status healthy di port 3307):

![Setup database](bukti/setup-database.png)

*Gambar 1. Container MySQL (Docker Compose) berstatus healthy di port 3307*

Bukti setup backend, bagian 1 (install, generate, db:deploy):

![Setup backend: install, generate, db:deploy](bukti/setup-backend-1.png)

*Gambar 2. Hasil npm install, prisma generate, dan db:deploy (tidak ada migrasi tertunda)*

Bukti setup backend, bagian 2 (db:seed):

![Setup backend: db:seed](bukti/setup-backend-2.png)

*Gambar 3. Hasil db:seed (3 akun dan 6 jadwal contoh)*

| Item | Nilai |
|---|---|
| Backend | `http://localhost:3000/api/v1` (database MySQL via Docker di port 3307) |
| Web (Vite) | http://localhost:5173 (terminal Vite menampilkan http://127.0.0.1:5173/) |
| Akun admin | NIM 2026001 / admin123 |
| Akun mahasiswa | NIM 2026002 / mhs123 |
| Hasil `npm run check` | svelte-check found 0 errors and 0 warnings |

![Hasil check web](bukti/check-web.png)

*Gambar 4. svelte-check: 0 errors dan 0 warnings*

Catatan: alamat yang dibuka di browser adalah `http://localhost:5173`, sesuai `WEB_ORIGIN` di `.env` backend (CORS).

## 3. Lokasi file yang dipelajari / diubah

| File | Peran | Diubah? |
|---|---|---|
| `web/src/App.svelte` | Seluruh UI, state, dan aksi (login, simpan, hapus, daftar, batal) | Tidak |
| `web/src/lib/api.ts` | Pembungkus `fetch`, token Bearer, timeout, `ApiError` | Tidak |

Tidak ada perubahan kode. Praktik berupa menjalankan dan menguji fitur, lalu mengamati method dan status di DevTools (tab Network).

## 4. Potongan fungsi penting dan alasannya

### 4.1 `api()` di `web/src/lib/api.ts`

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

Alasan: semua request lewat satu pintu, sehingga header `Authorization` dan penanganan error seragam. Timeout 10 detik mencegah UI menunggu tanpa batas. Status 204 (hasil DELETE) tidak punya body, jadi dikembalikan sebelum `response.json()`. Status non-2xx diubah menjadi `ApiError` yang membawa `status`, sehingga pemanggil bisa membedakan 401 dari error lain.

### 4.2 `jalankan()` di `App.svelte`

```ts
async function jalankan(action: () => Promise<void>) {
  if (busy) return;
  busy = true; pesan = '';
  try { await action(); }
  catch (error) {
    if (error instanceof ApiError && error.status === 401) logout();
    pesan = error instanceof Error ? error.message : 'Permintaan gagal';
  } finally { busy = false; }
}
```

Alasan: mengunci `busy` selama operasi async agar tombol tidak bisa ditekan dua kali (mencegah submit ganda). `finally` memastikan kunci selalu dilepas, termasuk saat error, sehingga tombol aktif lagi setelah login gagal. Kasus 401 memanggil `logout()` untuk membersihkan token, profil, dan pendaftaran di memori.

### 4.3 `simpan()` di `App.svelte`

```ts
async function simpan(event: SubmitEvent) {
  event.preventDefault();
  await jalankan(async () => {
    await api(editId ? `/jadwal/${editId}` : '/jadwal', token, editId ? 'PUT' : 'POST', { judul, kapasitas });
    judul = ''; kapasitas = 20; editId = null; page = 1;
    await muat(); pesan = 'Jadwal disimpan';
  });
}
```

Alasan: satu form dipakai untuk tambah dan ubah. `editId` null memilih POST, dan `editId` berisi angka memilih PUT. `preventDefault` mencegah halaman reload. Sesudah simpan, daftar dibaca ulang dari server (`muat()`) agar jumlah peserta aktual terlihat.

### 4.4 `hapus()` di `App.svelte`

```ts
async function hapus(id: number) {
  if (!confirm('Hapus jadwal beserta seluruh pendaftarannya?')) return;
  await jalankan(async () => { await api(`/jadwal/${id}`, token, 'DELETE'); page = 1; await muat(); pesan = 'Jadwal dihapus'; });
}
```

Alasan: penghapusan juga menghapus pendaftaran terkait, sehingga perlu konfirmasi. `confirm` hanya melindungi dari salah klik. Perlindungan sebenarnya tetap di server, karena endpoint DELETE hanya boleh untuk admin.

## 5. Hasil latihan dan pengujian

### 5.1 Latihan 1: CRUD jadwal sebagai admin (amati DevTools, tab Network)

Langkah: login admin, tambah satu jadwal, ubah judulnya, lalu hapus. Method dan status dicatat dari tab Network. Kolom Name di DevTools hanya menampilkan segmen terakhir alamat, sehingga `PUT` dan `DELETE` tampil sebagai `1022` (ID jadwal), alamat lengkapnya `/api/v1/jadwal/1022`.

| Aksi | Method dan endpoint yang diharapkan | Status diharapkan | Method dan endpoint aktual | Status aktual |
|---|---|---|---|---|
| Login | `POST /api/v1/auth/login` | 200 | `POST /api/v1/auth/login` | 200 |
| Ambil profil | `GET /api/v1/auth/me` | 200 | `GET /api/v1/auth/me` | 200 |
| Tambah jadwal | `POST /api/v1/jadwal` | 201 | `POST /api/v1/jadwal` | 201 |
| Ubah jadwal | `PUT /api/v1/jadwal/:id` | 200 | `PUT /api/v1/jadwal/1022` | 200 |
| Hapus jadwal | `DELETE /api/v1/jadwal/:id` | 204 | `DELETE /api/v1/jadwal/1022` | 204 |
| Muat ulang daftar | `GET /api/v1/jadwal?q=&page=1&limit=5` | 200 | `GET /api/v1/jadwal?q=&page=1&limit=5` | 200 |

Pengamatan: setelah setiap aksi tulis (POST, PUT, DELETE) berhasil, muncul `GET /jadwal?q=&page=1&limit=5` dan `GET /peserta/me` (tampil sebagai `me`). Keduanya berasal dari `muat()`, sehingga daftar yang tampil adalah data terbaru dari server. Setelah hapus, keterangan halaman berubah dari 8 menjadi 7 jadwal.

Bukti:

![Login admin](bukti/login-admin.png)

*Gambar 5. Login admin: login, me, dan GET jadwal berstatus 200, form Jadwal baru tampil*

![Tambah jadwal](bukti/crud-tambah.png)

*Gambar 6. Tambah jadwal: POST /jadwal berstatus 201, pesan "Jadwal disimpan"*

![Ubah jadwal](bukti/crud-ubah.png)

*Gambar 7. Ubah jadwal: PUT /jadwal/1022 berstatus 200*

![Hapus jadwal](bukti/crud-hapus.png)

*Gambar 8. Hapus jadwal: DELETE /jadwal/1022 berstatus 204, daftar menjadi 7 jadwal*

### 5.2 Latihan 2: mahasiswa mengirim POST jadwal secara manual (harus 403)

Login mahasiswa untuk mendapatkan token, lalu kirim POST ke endpoint admin (PowerShell):

```powershell
$res = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/v1/auth/login -ContentType "application/json" -Body '{"nim":"2026002","password":"mhs123"}'

try {
  Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/v1/jadwal -Headers @{ Authorization = "Bearer $($res.token)" } -ContentType "application/json" -Body '{"judul":"Percobaan mahasiswa","kapasitas":10}'
} catch {
  $_.Exception.Response.StatusCode.value__
  $_.ErrorDetails.Message
}
```

| Diharapkan | Aktual |
|---|---|
| Status 403 dan pesan penolakan dari backend (`requireRole`) | Status **403**, body `{"message":"Akses ditolak"}`. Jadwal tidak terbuat. |

Catatan: di UI mahasiswa, form tambah serta tombol Ubah dan Hapus tidak tampil, tetapi itu hanya guard tampilan. Pengujian manual ini membuktikan bahwa backend sendiri menolak.

Bukti:

![Mahasiswa ditolak 403](bukti/mahasiswa-403.png)

*Gambar 9. Mahasiswa mengirim POST /jadwal manual: status 403 "Akses ditolak"*

![Tampilan UI mahasiswa](bukti/ui-mahasiswa.png)

*Gambar 10. Tampilan mahasiswa: tanpa form admin, hanya tombol Daftar*

### 5.3 Latihan 3: password salah, lalu benar

| Langkah | Diharapkan | Aktual |
|---|---|---|
| Login NIM 2026002 dengan password salah | Pesan error (401), UI tetap di form masuk, tombol Masuk aktif lagi | `POST /auth/login` **401**, pesan "NIM atau password salah", tombol Masuk aktif lagi |
| Login dengan password benar | Pesan "Login berhasil", nama dan peran tampil, tombol Daftar tampil | `POST /auth/login` **200**, tampil "Login berhasil", Citra Contoh · MAHASISWA, tombol Daftar |
| Refresh halaman (F5) setelah login | Sesi hilang, kembali ke form Masuk | Kembali ke form Masuk, tombol Ubah/Hapus tidak tampil |

Bukti:

![Password salah](bukti/password-salah.png)

*Gambar 11. Password salah: POST /auth/login berstatus 401, tombol Masuk aktif lagi*

![Login benar](bukti/login-benar.png)

*Gambar 12. Login dengan password benar setelah gagal: POST /auth/login berstatus 200*

Setelah login sebagai admin lalu refresh (F5), halaman kembali ke form Masuk. Hanya `GET /jadwal` yang dikirim ulang (status 304, data belum berubah). Ini karena token hanya disimpan di memori, bukan di localStorage.

![Refresh menghapus sesi](bukti/refresh-logout.png)

*Gambar 13. Setelah refresh (F5), halaman kembali ke form Masuk (sesi di memori hilang)*

### 5.4 Tabel kasus uji

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Login admin 2026001/admin123, isi Judul dan Kapasitas 20, klik Simpan, lalu ubah dan hapus | `POST /jadwal` sukses, pesan "Jadwal disimpan", jadwal muncul di daftar. Ubah dan hapus berhasil. | `POST` 201, `PUT` 200, `DELETE` 204. Pesan "Jadwal disimpan" dan "Jadwal dihapus" tampil, daftar menjadi 7 jadwal. | Gambar 6, 7, 8 |
| Gagal | Login mahasiswa 2026002/mhs123, kirim `POST /jadwal` manual dengan token mahasiswa | Status 403, jadwal tidak dibuat | 403 `{"message":"Akses ditolak"}`, jadwal tidak terbuat | Gambar 9 |
| Gagal (tambahan) | Login 2026002 dengan password salah | Pesan dan status 401, tombol aktif lagi | 401 "NIM atau password salah", tombol Masuk aktif lagi | Gambar 11 |

## 6. Kendala dan prasyarat yang belum terpenuhi

1. **Backend yang salah dijalankan lebih dulu.** `lampiran-api-praktikum` (port 4000) membalas 404 pada `/auth/login` karena hanya API contoh. Diganti dengan `lampiran-kode-lengkap/backend` di port 3000.
2. **Database belum hidup.** Koneksi ke port 3307 gagal (`Test-NetConnection`). Diperbaiki dengan menjalankan `docker compose -f lampiran-kode-lengkap/compose.yaml up -d` sampai container berstatus healthy, lalu `db:deploy` dan `db:seed`.

Semua langkah latihan akhirnya dapat dijalankan.

## 7. Pertanyaan penjelasan kode

### 7.1 Dari mana input fitur ini berasal, dan di file mana input tersebut diperiksa?

Contoh fitur: simpan jadwal.

Input berasal dari dua field form di `web/src/App.svelte`, yaitu **Judul** (`bind:value={judul}`) dan **Kapasitas** (`bind:value={kapasitas}`), yang dihubungkan dua arah ke state `judul` dan `kapasitas`. Untuk login, input berasal dari state `nim` dan `password`. Pencarian memakai state `q`.

Pemeriksaan terjadi di dua lapis:

1. **Di browser (`App.svelte`)**: atribut `required`, `minlength="3"`, `maxlength="120"` pada Judul, serta `required`, `min="1"`, `max="500"` pada Kapasitas. Ini hanya membantu pengguna dan bisa dilewati (mis. lewat curl atau PowerShell).
2. **Di backend**: validasi sebenarnya memakai Zod (dependensi `zod` di `lampiran-kode-lengkap/backend/package.json`, kode di folder `lampiran-kode-lengkap/backend/src`), sesuai penjelasan modul. Izin akses diperiksa di backend oleh `requireRole`, yang terbukti dari respons 403 pada Latihan 2.

### 7.2 Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan kepada pengguna?

- **Mengubah data di server**: `api()` di `api.ts` yang mengirim `POST`/`PUT`/`DELETE`. Fungsi pemanggilnya adalah `simpan()`, `hapus()`, `daftarKelas()`, dan `batal()` di `App.svelte`.
- **Mengubah state UI**: `muat()` mengisi `daftar`, `total`, dan `milikSaya`. `login()` mengisi `token` dan `user`. `logout()` mengosongkan `token`, `user`, `milikSaya`, dan `editId`.
- **Kapan respons tampil**: selama request berjalan, `busy = true`, sehingga teks status menampilkan "Memproses…" dan tombol nonaktif. Pesan sukses (mis. "Jadwal disimpan") baru diisi setelah request tulis **dan** `muat()` selesai, sehingga daftar yang tampil adalah data terbaru dari server (terlihat di Network sebagai `GET /jadwal` setelah setiap `POST`/`PUT`/`DELETE`). Jika gagal, `catch` di `jalankan()` mengisi `pesan` dengan pesan error.

### 7.3 Apa yang terjadi jika request gagal pada titik sebelum penyimpanan dan sesudah penyimpanan? (fungsi konkret: `simpan()`)

**Gagal sebelum penyimpanan** (mis. validasi 400, token kedaluwarsa 401, mahasiswa ditolak 403, jaringan putus, atau timeout 10 detik sebelum server memproses): `await api(...)` di `simpan()` melempar error, sehingga baris reset (`judul = ''; ...`) dan `muat()` tidak dijalankan. `catch` di `jalankan()` menampilkan pesan error dan `finally` melepas `busy`. Isi form tetap utuh, sehingga pengguna bisa memperbaiki dan mengirim ulang, dan data di server tidak berubah. Jika statusnya 401, `logout()` juga dipanggil dan pengguna kembali ke form masuk. Perilaku yang sama teramati pada login dengan password salah (401, tombol aktif lagi).

**Gagal sesudah penyimpanan** (POST/PUT sudah sukses di server, tetapi `muat()` sesudahnya gagal, mis. timeout atau jaringan putus): data sudah tersimpan, tetapi error dari `muat()` ikut tertangkap oleh `catch` yang sama, sehingga pesan error tampil, bukan "Jadwal disimpan". Form sudah direset karena reset terjadi sebelum `muat()`, sedangkan daftar di layar masih data lama. Pengguna bisa mengira penyimpanan gagal lalu mengirim ulang, yang pada tambah jadwal (POST) dapat membuat data ganda. Kasus serupa terjadi jika timeout 10 detik memutus koneksi saat server sebenarnya sudah menyimpan.

Mitigasi yang mungkin: pisahkan pesan "tersimpan, tetapi gagal memuat ulang", atau gunakan aturan unik di database agar data ganda ditolak.

## 8. Kesimpulan

Fitur berjalan sesuai kontrak. Admin dapat menambah, mengubah, dan menghapus jadwal (201, 200, 204), sedangkan mahasiswa ditolak backend dengan 403 meskipun tombol admin disembunyikan di UI. Hal ini menunjukkan bahwa guard tampilan hanya untuk kenyamanan, dan keputusan izin ada di backend. Sesi hanya disimpan di memori sehingga refresh mengharuskan login ulang, dan setiap aksi tulis diikuti pembacaan ulang data dari server lewat `muat()`.
