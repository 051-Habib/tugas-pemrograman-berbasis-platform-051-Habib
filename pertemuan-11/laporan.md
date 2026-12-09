# Laporan Praktikum Pertemuan 11 — Client Flutter Jadwal Praktikum

**Nama:** Habibullah Sukron
**NIM:** 2024520051
**Mata kuliah:** Pemrograman Berbasis Platform
**Tanggal:** 09-12-2026

---

## 1. Ringkasan

Pertemuan ini menjalankan aplikasi Flutter (`mobile/`) yang memanggil backend Express (`http://localhost:3000/api/v1`) dan menampilkan daftar jadwal di Chrome. Logika jaringan dan model ada di `mobile/lib/api.dart`, sedangkan widget ada di `mobile/lib/main.dart`. Semua langkah berhasil dijalankan di Windows (VS Code, Chrome). Bukti berupa gambar diletakkan di bagian masing-masing dan diberi keterangan Gambar 1 sampai Gambar 8.

## 2. Lokasi file

| File | Peran |
|---|---|
| `mobile/pubspec.yaml` | SDK Dart >=3.4, Flutter, paket `http ^1.2.2` |
| `mobile/lib/api.dart` | `ApiException`, model `Jadwal`, kelas `Api` (request generik, login, jadwal, pendaftaranSaya, daftar, batal) |
| `mobile/lib/main.dart` | Widget UI (form login, pencarian, daftar jadwal) |
| `mobile/android/`, `mobile/web/` | Hasil `flutter create`, disalin dari folder sementara |

Tidak ada source yang diubah. Latihan hanya mengubah nilai `--dart-define=API_URL` saat menjalankan.

---

## 3. Persiapan dan perintah menjalankan

### 3.1 Backend aktif

Prasyarat: database MySQL (Docker) aktif, backend dijalankan dengan `npm run dev` di port 3000, dan server Vite dimatikan agar port 5173 bebas. Backend diuji dengan membuka `http://localhost:3000/api/v1/jadwal?limit=100&q=` di browser.

Bukti backend aktif dan mengembalikan JSON jadwal (total 8):

![Gambar 1](Bukti/01-json-jadwal.png)

*Gambar 1. Respons `GET /api/v1/jadwal?limit=100&q=` berisi 8 jadwal (`"total": 8`)*

### 3.2 Scaffolding Flutter, analisis, dan pengujian

```powershell
cd lampiran-kode-lengkap\mobile
flutter create --platforms=android,web --project-name praktikum_mobile $env:TEMP\praktikum-mobile-shell
Copy-Item -Recurse -Force $env:TEMP\praktikum-mobile-shell\android .\android
Copy-Item -Recurse -Force $env:TEMP\praktikum-mobile-shell\web .\web
flutter pub get
flutter analyze
flutter test
```

Hanya folder `android/` dan `web/` yang disalin; `lib/` dan `pubspec.yaml` tidak ditimpa. Hasil aktual:

```
> flutter analyze
Analyzing mobile...
No issues found! (ran in 17.2s)

> flutter test
00:13 +3: All tests passed!
```

Bukti hasil analisis dan pengujian:

![Gambar 2](Bukti/02-analyze-test.png)

*Gambar 2. Hasil `flutter analyze` (No issues found) dan `flutter test` (3 tes lulus)*

---

## 4. Latihan 1 — Memetakan JSON `GET /jadwal` ke objek `Jadwal`

Respons asli backend pada Gambar 1 (total 8 jadwal), salah satu elemen:

```json
{
  "data": [
    { "id": 1001, "judul": "Dasar HTTP dan Routing", "kapasitas": 20,
      "createdAt": "2026-11-24T13:59:25.218Z", "_count": { "peserta": 1 } }
  ],
  "meta": { "page": 1, "limit": 100, "total": 8 }
}
```

Pemetaan di `api.dart`:

```dart
factory Jadwal.fromJson(Map<String, dynamic> json) => Jadwal(
  json['id'] as int, json['judul'] as String, json['kapasitas'] as int,
  (json['_count']?['peserta'] as int?) ?? 0,
);
```

| Field JSON | Field Dart | Tipe | Nilai contoh |
|---|---|---|---|
| `id` | `id` | `int` | 1001 |
| `judul` | `judul` | `String` | "Dasar HTTP dan Routing" |
| `kapasitas` | `kapasitas` | `int` | 20 |
| `_count.peserta` | `jumlah` | `int` (default 0) | 1 |

Objek hasil: `Jadwal(1001, "Dasar HTTP dan Routing", 20, 1)`. Field `createdAt` dan `meta` tidak dipakai oleh model. Di layar, objek ini tampil sebagai "Dasar HTTP dan Routing — 1/20 peserta" (lihat Gambar 4).

**Mengapa angka tidak dibaca sebagai `String`?**

1. `jsonDecode` mengikuti tipe JSON. Nilai tanpa tanda kutip (`20`) menjadi `int`, sedangkan `"20"` (dengan kutip) baru menjadi `String`. Backend mengirim `id`, `kapasitas`, dan `peserta` sebagai angka, sehingga hasilnya `int`.
2. `as int` adalah cast, bukan konversi. Jika nilainya `String`, cast ini melempar `TypeError`, jadi ketidakcocokan kontrak API langsung ketahuan.
3. Tipe numerik diperlukan untuk logika: membandingkan `jumlah` dengan `kapasitas` (mis. "Kelas Contoh Penuh" 1/1) dan memakai `id` di URL (`/jadwal/$id/peserta`). Dengan `String`, perbandingan akan salah secara leksikografis ("9" > "20").
4. `_count` tidak ada pada respons `/peserta/me`, sehingga `jumlah` memakai fallback `?? 0` agar tidak error null.

---

## 5. Latihan 2 — `flutter devices` dan URL API per perangkat

Perintah: `flutter devices`

```
Found 3 connected devices:
  Windows (desktop) • windows • windows-x64    • Microsoft Windows [Version 10.0.26300.10075]
  Chrome (web)      • chrome  • web-javascript • Google Chrome 158.0.8127.108
  Edge (web)        • edge    • web-javascript • Microsoft Edge 158.0.4370.61
```

Bukti daftar perangkat:

![Gambar 3](Bukti/03-flutter-devices.png)

*Gambar 3. Hasil `flutter devices`: Windows, Chrome, dan Edge terdeteksi*

| Perangkat | ID perangkat | `API_URL` |
|---|---|---|
| Windows (desktop) | `windows` | tidak dipakai di praktikum ini |
| **Chrome (web)** | **`chrome`** | **`http://localhost:3000/api/v1`** |
| Edge (web) | `edge` | `http://localhost:3000/api/v1` |
| (referensi) Emulator Android standar | `emulator-xxxx` | `http://10.0.2.2:3000/api/v1` |
| (referensi) HP fisik | dari `flutter devices` | `http://<IP-LAN-komputer>:3000/api/v1` |

Perangkat yang dipakai: **Chrome (web), ID `chrome`**, dengan `API_URL=http://localhost:3000/api/v1`. Chrome berjalan di komputer yang sama dengan backend sehingga memakai `localhost`. Pada emulator Android, `localhost` menunjuk ke emulator itu sendiri, sehingga alamat host harus `10.0.2.2`.

### 5.1 Menjalankan aplikasi pada Chrome (kasus berhasil)

```powershell
flutter run -d chrome --web-port=5173 --dart-define=API_URL=http://localhost:3000/api/v1
```

Aplikasi terbuka di `localhost:5173` dan menampilkan 8 jadwal dengan format jumlah/kapasitas peserta, misalnya "Jaringan & API 0/20", "Kelas Contoh Penuh 1/1", dan "Dasar HTTP dan Routing 1/20". Data sama dengan JSON pada Gambar 1.

![Gambar 4](Bukti/04-berhasil-app.png)

*Gambar 4. Aplikasi Flutter di Chrome menampilkan 8 jadwal dari backend*

![Gambar 5](Bukti/05-berhasil-terminal.png)

*Gambar 5. Terminal `flutter run` dengan `API_URL=http://localhost:3000/api/v1`*

---

## 6. Latihan 3 — `API_URL` salah (port salah), amati error, lalu pulihkan

Perintah dengan port salah:

```powershell
flutter run -d chrome --web-port=5173 --dart-define=API_URL=http://localhost:3999/api/v1
```

Setelah tombol "Cari / muat ulang" diklik, daftar jadwal tidak tampil dan aplikasi menampilkan pesan error:

![Gambar 6](Bukti/06-gagal-app.png)

*Gambar 6. Aplikasi menampilkan "Gagal memuat: ClientException: Failed to fetch" untuk `localhost:3999`*

Console Chrome (F12) mencatat kegagalan koneksi:

![Gambar 7](Bukti/07-gagal-console.png)

*Gambar 7. Console Chrome: `net::ERR_CONNECTION_REFUSED` pada `:3999/api/v1/jadwal?limit=100&q=`*

**Error aktual**

- Di aplikasi: `Gagal memuat: ClientException: Failed to fetch, uri=http://localhost:3999/api/v1/jadwal?limit=100&q=. Tekan muat ulang.`
- Di Console: `Failed to load resource: net::ERR_CONNECTION_REFUSED`.

Penjelasan: tidak ada server di port 3999, sehingga tidak ada respons HTTP sama sekali. Karena tidak ada status code, `request()` tidak sampai ke pengecekan `statusCode >= 400`, dan yang muncul adalah `ClientException` dari paket `http`, bukan `ApiException`. Pesan ini ditangkap UI dan ditampilkan sebagai teks "Gagal memuat".

**Pemulihan**

Aplikasi dihentikan dengan `q`, lalu dijalankan ulang dengan `API_URL=http://localhost:3000/api/v1`. Hot reload tidak cukup karena `String.fromEnvironment` dibaca saat compile.

![Gambar 8](Bukti/08-pulih.png)

*Gambar 8. Setelah `API_URL` dipulihkan dan app dijalankan ulang, 8 jadwal tampil kembali*

---

## 7. Tabel pengujian

| Kasus | Langkah/input | Hasil diharapkan | Hasil aktual | Bukti |
|---|---|---|---|---|
| Berhasil | Backend aktif di port 3000. Jalankan app dengan `API_URL=http://localhost:3000/api/v1`, buka `localhost:5173` | Status 200; daftar jadwal tampil dengan judul dan jumlah/kapasitas peserta | App terbuka dan menampilkan 8 jadwal, mis. "Jaringan & API 0/20 peserta", "Kelas Contoh Penuh 1/1 peserta", "Dasar HTTP dan Routing 1/20 peserta". Data sama dengan JSON `GET /jadwal` (total 8) | Gambar 1, Gambar 4, Gambar 5 |
| Gagal | Jalankan dengan `API_URL=http://localhost:3999/api/v1` (port salah), lalu klik "Cari / muat ulang" | Tidak ada respons HTTP; muncul error koneksi; daftar kosong dan ada pesan error | Muncul "Gagal memuat: ClientException: Failed to fetch, uri=http://localhost:3999/api/v1/jadwal?limit=100&q=. Tekan muat ulang." Console: `net::ERR_CONNECTION_REFUSED`. Daftar tidak tampil | Gambar 6, Gambar 7 |
| Pulih | Jalankan ulang dengan `API_URL` port 3000 | Daftar tampil lagi | 8 jadwal tampil kembali | Gambar 8 |

---

## 8. Pertanyaan penjelasan kode

**1. Dari mana input fitur ini berasal, dan di file mana input tersebut diperiksa?**

Input berasal dari pengguna melalui widget di `main.dart` (NIM, password, kata kunci "Cari judul", tombol "Cari / muat ulang") dan dari konfigurasi build `API_URL`. Nilai itu diteruskan ke method di `api.dart`, misalnya `login(nim, password)` dan `jadwal(query)`. Di sisi client, kata kunci pencarian di-encode dengan `Uri.encodeQueryComponent` agar karakter khusus (mis. `&` pada "Jaringan & API") tidak merusak query string. Validasi isi input (NIM kosong, password salah, kapasitas penuh, dsb.) dilakukan oleh **backend** (Express), bukan di `api.dart`. Di `api.dart`, yang diperiksa adalah **respons**: `request()` memeriksa `statusCode` (204, >=400, 401).

**2. Fungsi mana yang mengubah data atau state, dan kapan respons ditampilkan kepada pengguna?**

- Mengubah data di server: `daftar(id)` (`POST /jadwal/$id/peserta`) dan `batal(id)` (`DELETE /jadwal/$id/peserta/me`).
- Mengubah state client: `login()` mengisi `token`; `request()` mengosongkan `token` saat 401.
- Respons ditampilkan setelah `await` pada `request()` selesai: `client.send` → `Response.fromStream` → `jsonDecode` → cek status. Jika sukses, UI memperbarui daftar; jika gagal, exception ditangkap dan pesannya ditampilkan, seperti teks "Gagal memuat: ..." pada Gambar 6. Selama menunggu, UI tidak terblokir karena `await` pada `Future`.

**3. Apa yang terjadi jika request gagal pada titik sebelum penyimpanan dan sesudah penyimpanan? (fungsi konkret: `daftar(int id)`)**

`daftar(id)` memanggil `request('POST', '/jadwal/$id/peserta')`.

- **Gagal sebelum penyimpanan** (port salah seperti pada Gambar 6, koneksi putus sebelum sampai server, 401 token tidak valid, 400/404/409 karena validasi atau jadwal penuh): server tidak menyimpan pendaftaran. Client menerima `ClientException`/`TimeoutException` atau `ApiException(status, message)`. Data tidak berubah, jadi aman mencoba lagi. Pada 401, token dikosongkan sehingga pengguna harus login ulang.
- **Gagal sesudah penyimpanan** (server sudah menyimpan peserta, tetapi respons hilang karena koneksi putus atau melewati batas 10 detik, atau `jsonDecode` gagal pada body yang bukan JSON): client mengira gagal padahal data sudah tersimpan. Jika pengguna menekan daftar lagi, server kemungkinan menolak karena sudah terdaftar. Cara memverifikasi: muat ulang daftar lewat `pendaftaranSaya()` sebelum mengulang request.

---

## 9. Kendala dan prasyarat

- Percobaan pertama `flutter create` tanpa argumen hanya menampilkan bantuan karena folder tujuan belum diberikan. Setelah dijalankan dengan folder sementara (`$env:TEMP\praktikum-mobile-shell`), scaffolding berhasil dibuat.
- Tidak ada kendala lain. Pengujian di emulator Android dan HP fisik tidak dilakukan karena hanya perangkat Windows, Chrome, dan Edge yang tersedia (Gambar 3).

## 10. Kesimpulan

`api.dart` memisahkan jaringan dari UI: `request()` menangani token, timeout, dan status error; `Jadwal.fromJson` menjaga tipe data; `API_URL` ditentukan saat compile sehingga harus disesuaikan per perangkat dan aplikasi perlu dijalankan ulang (bukan hot reload) saat URL berubah. Kegagalan koneksi (port salah) muncul sebagai `ClientException`, sedangkan kegagalan dari server muncul sebagai `ApiException` dengan status code.
