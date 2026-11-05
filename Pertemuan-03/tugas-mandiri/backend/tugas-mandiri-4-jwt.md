# Tugas Mandiri 4 — Menganalisis Struktur dan Validitas JWT

**Nama / NIM:** Habibullah Sukron / 2024520051
**Mata kuliah / Pertemuan:** Pemrograman Berbasis Platform / Pertemuan 3
**Akun yang dipakai:** akun praktikum pada API lokal (NIM 2024520051, peran MAHASISWA), bukan akun atau token layanan nyata.

---

## 1. Login dan pengambilan token

Login dilakukan ke API Pertemuan 3 (Tahap 5) yang berjalan di `http://localhost:3000`, memakai akun praktikum (NIM `2024520051`). Perintah dijalankan di PowerShell:

```powershell
$body = @{ nim = "2024520051"; password = "<password-praktikum>" } | ConvertTo-Json
$res = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login -ContentType "application/json" -Body $body
```

Server menjawab `Login berhasil.` dan menerbitkan token JWT (192 karakter) pada field `token`. Token lengkap **tidak** ditampilkan di laporan ini; token disimpan di variabel `$res.token` dan dipakai lewat variabel tersebut pada pengujian.

## 2. Payload token di jwt.io

Token ditempel ke [jwt.io](https://jwt.io) dan bagian **Payload** diamati. Header token memuat `alg: HS256` dan `typ: JWT`.

> **Tangkapan layar 1 — payload di jwt.io**

![payload jwt.io](gambar/payload-jwt.png)

Payload token saya:

```json
{
  "sub": "1",
  "nim": "2024520051",
  "role": "MAHASISWA",
  "iat": 1793777745,
  "exp": 1793781345
}
```

Catatan: jwt.io menampilkan peringatan "Invalid Signature" karena kolom *Secret* berisi secret contoh bawaan jwt.io, bukan `JWT_SECRET` milik server praktikum. Pada tugas ini hanya isi payload yang diamati, sehingga peringatan itu tidak memengaruhi hasil.

## 3. Jawaban pertanyaan analisis

**a. Klaim apa yang mengidentifikasi pengguna dalam payload token?**

Klaim `sub` (subject), bernilai `"1"`, adalah identitas utama pengguna, yaitu ID pengguna. Klaim `nim` (`"2024520051"`) juga memuat identitas pengguna yang bisa dibaca manusia. Server memakai klaim ini untuk mengetahui siapa pemilik token ketika permintaan masuk.

**b. Klaim apa yang digunakan server untuk memeriksa peran pengguna?**

Klaim `role`, bernilai `"MAHASISWA"`. Middleware `requireRole` membaca nilai `role` dari payload yang sudah terverifikasi, lalu membandingkannya dengan peran yang diizinkan pada endpoint. Jika tidak cocok, server menjawab 403.

**c. Klaim apa yang menunjukkan waktu penerbitan dan waktu kedaluwarsa? Apa beda fungsinya?**

- `iat` (*issued at*) bernilai `1793777745`. Ini waktu token diterbitkan, dalam detik sejak epoch Unix. Fungsinya mencatat kapan token dibuat, misalnya untuk audit atau untuk menolak token yang terbit sebelum perubahan kredensial.
- `exp` (*expiration time*) bernilai `1793781345`. Ini batas waktu token boleh dipakai. Server menolak token yang `exp`-nya sudah lewat, sehingga token yang bocor tidak berlaku selamanya.
- Selisih `exp − iat` adalah masa berlaku token. Pada token saya: 1793781345 − 1793777745 = **3.600 detik** (3.600 / 3.600 = **1 jam**).

Singkatnya, `iat` menjawab "kapan token dibuat", sedangkan `exp` menjawab "sampai kapan token sah". Hanya `exp` yang langsung dipakai server untuk menolak token.

## 4. Pengujian token asli dan token yang diubah

### 4.1 Token asli

```powershell
curl.exe -i http://localhost:3000/auth/me -H "Authorization: Bearer $($res.token)"
```

Respons server: `HTTP/1.1 200 OK` dengan body:

```json
{"message":"Token valid.","user":{"sub":"1","nim":"2024520051","role":"MAHASISWA","iat":1793777745,"exp":1793781345}}
```

### 4.2 Token dengan payload diubah

Satu karakter pada isi payload diubah, yaitu nilai `nim` dari `2024520051` menjadi `2024520052`, tanpa memperbarui tanda tangan (bagian ketiga token tetap sama).

```powershell
$p = $res.token.Split('.')
$b64 = $p[1].Replace('-','+').Replace('_','/')
$b64 += '=' * ((4 - $b64.Length % 4) % 4)
$json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64))
$json2 = $json.Replace('"nim":"2024520051"','"nim":"2024520052"')
$p[1] = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json2)).TrimEnd('=').Replace('+','-').Replace('/','_')
$bad = $p -join '.'
curl.exe -i http://localhost:3000/auth/me -H "Authorization: Bearer $bad"
```

### 4.3 Tabel hasil pengujian

| Token yang diuji | Endpoint | Hasil yang diharapkan | Hasil pengujian Anda |
|---|---|---|---|
| Token asli yang masih berlaku | `GET /auth/me` | `200` | `200 OK` — `{"message":"Token valid.","user":{"sub":"1","nim":"2024520051","role":"MAHASISWA","iat":1793777745,"exp":1793781345}}` |
| Token dengan payload yang diubah tanpa memperbarui tanda tangan | `GET /auth/me` | `401` |    `401 Unauthorized` — `{"message":"Token tidak valid atau kedaluwarsa.","detail":"invalid signature"}` |

> **Tangkapan layar 2 — `GET /auth/me` token asli (200)**
>![me 200](gambar/me-200.png)

> **Tangkapan layar 3 — `GET /auth/me` token diubah (401)**
![me 401](gambar/me-401.png)

## 5. Mengapa perubahan payload membuat verifikasi tanda tangan gagal?

JWT terdiri dari tiga bagian: `header.payload.signature`. Tanda tangan dihitung dari header dan payload menggunakan kunci rahasia server (`JWT_SECRET`), yaitu `HMAC-SHA256(base64url(header) + "." + base64url(payload), JWT_SECRET)`.

Payload hanya di-encode Base64URL, tidak dienkripsi, sehingga siapa pun dapat membaca dan mengubahnya (seperti yang terlihat di jwt.io). Yang melindungi token adalah tanda tangannya. Ketika satu karakter payload diubah, tanda tangan lama tetap dihitung dari payload yang asli. Server menghitung ulang tanda tangan dari payload yang masuk, lalu hasilnya tidak sama dengan tanda tangan di token. Verifikasi gagal dan server menjawab **401 Unauthorized**. Penyerang tidak bisa membuat tanda tangan yang cocok karena tidak memiliki `JWT_SECRET`, sehingga tidak dapat memalsukan klaim seperti `role` atau `sub`.

## 6. Kesimpulan

- Klaim utama: `sub`/`nim` (identitas), `role` (peran), `iat` (waktu terbit), `exp` (waktu kedaluwarsa).
- `iat` mencatat waktu penerbitan, `exp` menentukan batas berlaku token; pada token ini masa berlakunya 3.600 detik (1 jam).
- Token asli diterima server (`200`), sedangkan token yang payload-nya diubah ditolak dengan status `401` karena tanda tangan tidak lagi cocok, sehingga integritas klaim terjaga.
