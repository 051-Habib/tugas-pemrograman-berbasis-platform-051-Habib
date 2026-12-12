# Laporan Praktikum Pertemuan 12 – Flutter: Login, Pendaftaran Jadwal, dan Penanganan Error

Nama : Habibullah Sukron
NIM  : 2024520051
Mata kuliah : Pemrograman Berbasis Platform

## 1. Tujuan

Menjalankan client Flutter untuk API jadwal praktikum, menjelaskan fungsi utama dan aliran datanya, serta menguji satu kasus berhasil dan beberapa kasus gagal (validasi lokal, password salah, backend mati).

## 2. Lokasi file

Tidak ada kode yang saya ubah. File yang dipelajari dan dijalankan:

| File | Peran |
|---|---|
| `lampiran-kode-lengkap/mobile/lib/api.dart` | Kelas `Api`, `ApiException`, model `Jadwal`; semua request HTTP |
| `lampiran-kode-lengkap/mobile/lib/main.dart` | `PraktikumPage`: form login, daftar jadwal, daftar/batal |
| `lampiran-kode-lengkap/mobile/test/api_test.dart` | 3 test dengan `MockClient` |

## 3. Potongan fungsi penting

`Api.request` (api.dart): satu pintu semua request. Memasang header `Accept`, `Authorization: Bearer <token>` hanya jika token tidak kosong, body JSON, timeout 10 detik, 204 tidak diparse, status >= 400 menjadi `ApiException`, dan 401 mengosongkan token.

```dart
final request = http.Request(method, Uri.parse('$baseUrl$path'));
request.headers['Accept'] = 'application/json';
if (token.isNotEmpty) request.headers['Authorization'] = 'Bearer $token';
if (body != null) {
  request.headers['Content-Type'] = 'application/json';
  request.body = jsonEncode(body);
}
...
if (response.statusCode == 204) return null;
final data = jsonDecode(response.body) as Map<String, dynamic>;
if (response.statusCode >= 400) {
  if (response.statusCode == 401) token = '';
  throw ApiException(response.statusCode, data['message'] as String? ?? 'Permintaan gagal');
}
```

`jalankan` (main.dart): pembungkus semua aksi. Mencegah klik ganda (`busy`), menangkap error menjadi pesan, dan selalu mengembalikan `busy` di `finally`.

```dart
Future<void> jalankan(Future<void> Function() action) async {
  if (busy) return;
  setState(() { busy = true; pesan = ''; });
  try { await action(); }
  catch (error) {
    if (!mounted) return;
    setState(() {
      pesan = error.toString();
      if (error is ApiException && error.status == 401) { nama = ''; milikSaya = []; }
    });
  } finally {
    if (mounted) setState(() { busy = false; });
  }
}
```

`batal` (main.dart): memanggil API, memuat ulang data (`muat()`), baru menampilkan pesan sukses.

```dart
Future<void> batal(int id) => jalankan(() async {
  await api.batal(id); await muat();
  if (mounted) setState(() { pesan = 'Pendaftaran dibatalkan'; });
});
```

## 4. Alasan / penjelasan singkat

- Validasi form (NIM 7–20 digit, password minimal 6 karakter) dijalankan di klien sebelum request, sehingga input yang jelas salah tidak membebani server.
- `Api` menerima `http.Client` agar bisa diuji dengan `MockClient` tanpa server.
- `mounted` dicek sebelum `setState` setelah `await`, karena pengguna bisa meninggalkan halaman saat jaringan berjalan.
- 401 membersihkan token dan sesi di UI; 403 (izin) tidak perlu menghapus sesi.
- Timeout 10 detik membatasi lama menunggu, tetapi tidak membatalkan proses di server, sehingga mutasi tidak boleh diulang otomatis.

## 5. Perintah menjalankan dan hasil test

```
# terminal 1: backend (port 3000)
cd lampiran-kode-lengkap\backend
npm run dev

# terminal 2: Flutter
cd lampiran-kode-lengkap\mobile
flutter pub get
flutter test
flutter run -d chrome --web-port=5173 --dart-define=API_URL=http://localhost:3000/api/v1
```

Bukti `flutter test` (`00:03 +3: All tests passed!`):

![Hasil flutter test](bukti/01-flutter-test-lulus.png)

*Gambar 1. Hasil `flutter test`: ketiga test lulus (`+3: All tests passed!`)*

## 6. Hasil pengujian

Ringkasan kasus yang diuji:

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | NIM `2026002`, password `mhs123`, klik Masuk | Login berhasil, nama dan pendaftaran Citra tampil | "Login berhasil", "Selamat datang, Citra Contoh", "Pendaftaran saya" berisi *Dasar HTTP dan Routing*; `POST login` 200 | Gambar 2–4 |
| Gagal (validasi lokal) | NIM `123456` (6 digit), klik Masuk | Pesan validasi, tidak ada request login | "NIM 7–20 digit"; tidak ada request `login` di Network | Gambar 5 |
| Gagal (password salah) | NIM `2026002`, password salah (panjang valid) | API 401 dan pesan API tampil | "NIM atau password salah"; `POST /auth/login` 401 | Gambar 6–8 |
| Gagal (backend mati) | Login, matikan backend, klik Batal | Pesan error, UI tetap bisa dipakai, data tidak berubah | `ClientException: Failed to fetch ... /jadwal/1001/peserta/me`; daftar tidak berubah | Gambar 9–10 |
| Pulih | Nyalakan backend, login, klik Batal | Aplikasi bekerja normal | "Pendaftaran dibatalkan"; `DELETE` 204 | Gambar 11 |

### 6.1 Kasus berhasil: login dan token terpasang

Login dengan NIM `2026002` dan password `mhs123` menampilkan nama dan pendaftaran milik Citra. Network berurutan: `POST login` 200, lalu `GET me` (`/peserta/me`) dan `GET jadwal` yang berstatus 304 (data tidak berubah, browser memakai cache).

Bukti halaman setelah login berhasil:

![Login berhasil](bukti/02-login-berhasil-citra.png)

*Gambar 2. Login berhasil: "Selamat datang, Citra Contoh" dan daftar "Pendaftaran saya"*

Bukti token terpasang pada request berikutnya (`GET me`):

![Header Authorization Bearer](bukti/02b-header-bearer.png)

*Gambar 3. Header `Authorization: Bearer <token>` pada request `me`, bersama `Accept: application/json`*

Bukti body login dikirim sebagai JSON:

![Payload login](bukti/02c-payload-login.png)

*Gambar 4. Payload request `login`: `{"nim":"2026002","password":"..."}`*

### 6.2 Kasus gagal: validasi lokal

NIM `123456` hanya 6 digit, sehingga validator di `main.dart` menahan request. Di Network hanya ada request `GET jadwal` dari pemuatan awal, tanpa `login`.

![NIM kurang dari 7 digit](bukti/03-nim-kurang-7-digit.png)

*Gambar 5. Pesan "NIM 7–20 digit" dan tidak ada request `login` di Network (1 request)*

### 6.3 Kasus gagal: password salah (401)

NIM `2026002` dengan password salah yang panjangnya valid lolos validasi lokal dan sampai ke API, yang membalas 401. Pesan dari API ditampilkan apa adanya.

Bukti pesan di halaman dan status di Network:

![Password salah 401](bukti/04-password-salah-401.png)

*Gambar 6. Pesan "NIM atau password salah" dan baris `login` berstatus 401 di Network*

Bukti detail request:

![Detail request login 401](bukti/04b-detail-request-login.png)

*Gambar 7. Detail request: `POST http://localhost:3000/api/v1/auth/login`, status 401 Unauthorized*

Bukti isi respons:

![Respons 401](bukti/04c-payload-response.png)

*Gambar 8. Respons API: `{"message":"NIM atau password salah"}`*

### 6.4 Kasus gagal: backend mati

Setelah login, backend dimatikan (Ctrl+C), lalu tombol Batal diklik pada *Dasar HTTP dan Routing*. Request DELETE gagal sebelum sampai ke server, sehingga data tidak berubah, `busy` kembali false, dan kolom pencarian tetap bisa diisi.

![Backend mati saat membatalkan](bukti/05-backend-mati-error.png)

*Gambar 9. Pesan `ClientException: Failed to fetch, uri=.../jadwal/1001/peserta/me`; request `me` berstatus failed dan daftar pendaftaran tidak berubah*

Halaman kemudian dimuat ulang saat backend masih mati. Sesi hilang karena token hanya di memori, dan daftar jadwal tidak dapat dimuat.

![Gagal memuat daftar](bukti/05b-gagal-memuat-daftar.png)

*Gambar 10. "Gagal memuat: ClientException: Failed to fetch ... Tekan muat ulang." setelah halaman dimuat ulang saat backend mati*

### 6.5 Pemulihan setelah backend hidup kembali

Backend dinyalakan lagi dan login dilakukan ulang. Aksi Batal sekarang berhasil: `DELETE .../peserta/me` berstatus 204 (respons kosong yang tidak diparse sebagai JSON), lalu `GET me` dan `GET jadwal` berstatus 200. Kuota *Dasar HTTP dan Routing* kembali 0/20 dan tombol Daftar aktif lagi.

![Pulih setelah backend hidup](bukti/06-pulih-setelah-backend-hidup.png)

*Gambar 11. "Pendaftaran dibatalkan"; `DELETE` 204 dan request lain berstatus sukses tanpa baris merah*

## 7. Perbandingan request Flutter dan Svelte

Aplikasi Svelte dijalankan dari folder `lampiran-kode-lengkap/web` dengan `npm install` lalu `npm run dev`, dibuka di `http://localhost:5173` (Flutter dihentikan lebih dulu agar port 5173 bebas), login dengan akun yang sama (`2026002` / `mhs123`), lalu menekan Daftar dan Batal pada satu jadwal. Hasil pengamatan di tab Network:

| Hal | Flutter | Svelte | Sama? |
|---|---|---|---|
| Login | `POST /auth/login` → 200 (`http://localhost:3000/api/v1/auth/login`) | `POST login` → 200 | Sama (endpoint, method, status) |
| Body login | `{"nim":"2026002","password":"..."}` (JSON, Gambar 4) | `{"nim":"2026002","password":"..."}` (JSON, Gambar 12) | Sama |
| Pendaftaran saya | `GET /peserta/me` → 200/304 | `GET me` → 200 | Sama |
| Daftar jadwal | `GET /jadwal?limit=100&q=` | `GET jadwal?q=&page=1&limit=5` | Path dan method sama; parameter query berbeda |
| Daftar ke jadwal | `POST /jadwal/{id}/peserta` (dari `api.dart`) | `POST peserta` → 201 | Sama (path dan method) |
| Batal | `DELETE /jadwal/1001/peserta/me` → 204 (Gambar 11) | `DELETE me` → 204 | Sama |
| Authorization | `Bearer <token>` pada request setelah login (Gambar 3) | `Bearer <token>` pada request `peserta` | Sama |
| Origin / Referer | `Origin: http://localhost:5173` | `Referer: http://localhost:5173/` | Sama (origin yang diizinkan backend) |

Kesimpulan: kedua client mengikuti kontrak API yang sama. Urutan alur (login lalu `me`, daftar jadwal, daftar, batal) dan header `Authorization: Bearer` identik. Satu-satunya perbedaan teramati ada pada parameter query daftar jadwal: Svelte memakai pagination (`page=1&limit=5`, Pertemuan 10), sedangkan Flutter mengambil sampai 100 data (`limit=100`) tanpa halaman.

Bukti request dari aplikasi Svelte (daftar request lengkap dengan Method dan Status, header `Authorization` pada request `peserta`, lalu payload request `login`):

![Daftar request aplikasi Svelte](bukti/07-request-svelte.png)

![Header Authorization pada request peserta Svelte](bukti/07b-header-authorization-svelte.png)

![Payload request login Svelte](bukti/07c-payload-login-svelte.png)

*Gambar 12. Request aplikasi Svelte di tab Network: `login` POST 200, `me` GET 200, `jadwal` GET 200, `peserta` POST 201, `me` DELETE 204 (atas); header `Authorization: Bearer <token>` pada request `peserta` (tengah); payload request `login` berupa JSON `nim` dan `password` (bawah)*

## 8. Jawaban pertanyaan penjelasan kode

**1. Dari mana input fitur ini berasal, dan di file mana input diperiksa?**
Input berasal dari `TextFormField` NIM dan password di `main.dart`, dibaca lewat `TextEditingController` `nim` dan `password`. Pemeriksaan lokal dilakukan oleh `validator` di `main.dart` (regex `^\d{7,20}$` untuk NIM, minimal 6 karakter untuk password) yang dipicu `form.currentState!.validate()` di `login()` (lihat Gambar 5). `api.dart` hanya mengirim data. Validasi kredensial yang sebenarnya dilakukan backend, yang membalas 401 untuk NIM atau password salah (Gambar 6–8).

**2. Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan?**
Data di server berubah lewat `Api.daftar()` (POST) dan `Api.batal()` (DELETE) di `api.dart`. State tampilan berubah lewat `setState` di `login()`, `muat()`, `daftar()`, dan `batal()` pada `main.dart`, yang semuanya dibungkus `jalankan()`. Respons ditampilkan setelah `await` selesai: pesan sukses muncul setelah `muat()` berhasil menyegarkan daftar (Gambar 11), sedangkan error ditampilkan oleh blok `catch` di `jalankan()` (Gambar 9).

**3. Apa yang terjadi jika request gagal sebelum dan sesudah penyimpanan?** (fungsi konkret: `batal(id)` di `main.dart`)
- *Sebelum penyimpanan* (backend mati, jaringan putus, timeout): `api.batal()` melempar exception sebelum server memproses, `catch` di `jalankan()` menampilkan pesan error, `milikSaya` tidak berubah, dan `busy` kembali false. Ini yang teramati pada Gambar 9: pendaftaran *Dasar HTTP dan Routing* tetap ada.
- *Sesudah penyimpanan*: jika `api.batal()` sudah berhasil di server tetapi `muat()` gagal (misalnya backend mati atau timeout tepat setelahnya), exception tetap ditangkap dan pesan "Pendaftaran dibatalkan" tidak muncul, padahal data di server sudah berubah. Tampilan menjadi basi sampai pengguna menekan muat ulang (seperti kegagalan memuat pada Gambar 10). Mutasi tidak boleh diulang otomatis karena bisa menghasilkan duplikat atau konflik, dan timeout di sisi klien tidak menjamin server belum memproses request.

## 9. Kendala dan catatan

- Pada percobaan login pertama, request gagal dengan `ClientException: Failed to fetch` (preflight 204, request aslinya failed). Diduga backend sedang restart oleh watcher setelah perubahan di `node_modules`. Setelah backend stabil, percobaan ulang berhasil dan menghasilkan bukti 401 pada Gambar 6–8.
- Tombol "Cari / muat ulang" hanya mengganti `future` dan tidak memanggil `jalankan()`, sehingga pesan error lama tetap tampil sampai aksi berikutnya (login, daftar, atau batal) dijalankan.
- Token hanya disimpan di memori: setelah halaman dimuat ulang, sesi hilang dan pengguna harus login lagi (Gambar 10). Contoh belum punya refresh token atau persistensi sesi.
- Saat Svelte pertama kali dibuka di `http://127.0.0.1:5173` (alamat yang dicetak Vite), daftar jadwal gagal dimuat dengan "Failed to fetch". Console menunjukkan kebijakan CORS memblokirnya: backend mengirim `Access-Control-Allow-Origin: http://localhost:5173`, sedangkan origin halaman adalah `http://127.0.0.1:5173`. Masalah selesai dengan membuka `http://localhost:5173`, tanpa mengubah kode. Port 5173 juga harus kosong, jadi Flutter dihentikan lebih dulu.
- Bagian 7 membandingkan request Svelte dengan Flutter berdasarkan tab Network. Body login Svelte difoto pada Gambar 12 (bagian bawah) dan sama dengan Flutter; header `Content-Type` Svelte tidak difoto secara terpisah.
