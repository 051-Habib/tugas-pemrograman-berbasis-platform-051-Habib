# Tugas Mandiri 5 — Membandingkan Hashing dan Enkripsi serta Menjaga Kunci Rahasia

**Nama / NIM:** Habibullah Sukron / 2024520051
**Mata kuliah / Pertemuan:** Pemrograman Berbasis Platform / Pertemuan 3

---

## 1. Hasil hashing kata sandi (dua kali)

Perintah berikut dijalankan dua kali dengan kata sandi yang sama (`sama`) dan cost `10`:

```powershell
node -e "console.log(require('bcryptjs').hashSync('sama', 10))"
```

| Percobaan | Kata sandi masukan | Nilai hash |
|---|---|---|
| Pertama | `sama` | `$2a$10$3noXHDyajQw.sOruYLcqRegrejf0nDODET6ZFNkMJstyLZqv1ZCyK` |
| Kedua | `sama` | `$2a$10$VgBWKTJfqE4EoZh3Yz6gU.1ppgUfBsF33tTJHtLL1VFQkNTOnCzp6` |

Kedua hash berawalan `$2a$10$` (algoritma bcrypt, cost 10) dan berbeda pada 22 karakter salt (`3noXHDyajQw.sOruYLcqRe` pada percobaan pertama dan `VgBWKTJfqE4EoZh3Yz6gU.` pada percobaan kedua), sehingga keseluruhan hash juga berbeda.

## 2. Penjelasan perbedaan hasil

Kedua percobaan memakai kata sandi yang sama, tetapi menghasilkan hash yang berbeda. Penyebabnya, bcrypt membuat **salt** acak yang baru pada setiap proses hashing, lalu menggabungkannya dengan kata sandi sebelum dihitung. Karena salt berbeda, hasil hash juga berbeda. Salt tidak dirahasiakan, tetapi disimpan di dalam string hash itu sendiri (setelah awalan `$2a$10$`, sepanjang 22 karakter), sehingga aplikasi tetap dapat memeriksa kecocokan kata sandi melalui `bcrypt.compare`.

**Fungsi salt:** membuat setiap hash unik walaupun dua pengguna memakai kata sandi yang sama, dan menggagalkan serangan yang memakai tabel hash yang sudah dihitung sebelumnya (rainbow table).

**Pengaruh cost `10`:** cost adalah faktor biaya komputasi. Nilai `10` berarti proses pengacakan diulang 2^10 = 1.024 putaran. Setiap kenaikan cost sebesar 1 menggandakan waktu pemrosesan. Hashing sengaja dibuat lambat: bagi pengguna yang login satu kali, jeda itu tidak terasa, tetapi bagi penyerang yang mencoba jutaan tebakan, waktu yang dibutuhkan menjadi jauh lebih lama.

## 3. Jawaban pertanyaan

**a. Apa perbedaan hashing dan enkripsi dalam hal pemulihan data asli?**

Hashing adalah proses satu arah: hasilnya tidak dapat dikembalikan menjadi data asli. Enkripsi bersifat dua arah: data asli dapat dipulihkan melalui dekripsi dengan kunci yang sesuai.

**b. Mengapa aplikasi menyimpan hash kata sandi untuk memverifikasi login?**

Dengan menyimpan hash, kata sandi asli tidak tersimpan di basis data, sehingga jika basis data bocor, kata sandi pengguna tidak langsung terbaca. Saat login, aplikasi cukup membandingkan hasil hash masukan dengan hash yang tersimpan.

**c. Bagaimana `bcrypt.compare` memeriksa kecocokan kata sandi tanpa menyimpan kata sandi asli?**

`bcrypt.compare` mengambil salt dan cost yang tertanam di hash tersimpan, menghitung hash dari kata sandi yang dimasukkan dengan salt dan cost yang sama, lalu membandingkan hasilnya dengan hash tersimpan. Jika sama, kata sandi cocok; kata sandi asli tidak pernah disimpan.

**d. Apa yang dimaksud dengan rainbow table, dan bagaimana salt mengurangi efektivitas serangan yang menggunakan tabel tersebut?**

Rainbow table adalah tabel pasangan kata sandi dan hash yang dihitung sebelumnya, dipakai untuk mencari kata sandi asli dari sebuah hash dengan cepat. Salt acak yang unik pada setiap hash membuat tabel umum tidak berlaku, karena penyerang harus menghitung tabel baru untuk setiap salt.

**e. Mengapa pengembang harus menjaga kerahasiaan `JWT_SECRET` dan mencegah nilainya tersimpan dalam riwayat Git?**

`JWT_SECRET` adalah kunci untuk menandatangani dan memverifikasi token, sehingga siapa pun yang mengetahuinya dapat membuat token palsu dan mengaku sebagai pengguna lain atau peran lain. Riwayat Git bersifat permanen dan dapat dibaca oleh siapa pun yang memiliki akses repositori, jadi kunci yang pernah ter-commit tetap terbaca walaupun file-nya dihapus kemudian dan harus diganti.

## 4. Pemeriksaan repositori

Pemeriksaan dijalankan dari direktori utama repositori (`tugas-pemrograman-berbasis-platform-051-Habib`).

**Pemeriksaan 1: apakah berkas `.env` dilacak Git**

```powershell
git ls-files | Select-String -Pattern "\.env$"
```

Hasil: tidak ada keluaran (berkas `.env` tidak dilacak Git).

**Pemeriksaan 2: apakah ada token JWT lengkap pada berkas yang dilacak**

```powershell
git grep -nE "eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+"
```

Hasil: tidak ada keluaran (tidak ditemukan token JWT lengkap pada berkas yang dilacak Git).

**Catatan pemeriksaan:** Pemeriksaan menunjukkan bahwa berkas `.env` tidak dilacak Git; berkas yang ikut dilacak pada folder API hanya `.env.example`, `.gitignore`, `package.json`, `package-lock.json`, dan `server.js`, dan `.gitignore` memuat `.env` serta `node_modules`. Saya juga memeriksa seluruh berkas yang dilacak, termasuk berkas laporan dan kode client; hasil pemeriksaan tidak menemukan token JWT lengkap. Karena tidak ada temuan, tidak diperlukan langkah penanganan tambahan.

## 5. Kesimpulan

- Dua kali hashing kata sandi yang sama menghasilkan dua hash berbeda karena salt acak yang berbeda pada setiap proses; `bcrypt.compare` tetap dapat memverifikasinya karena salt dan cost tersimpan di dalam hash.
- Hashing bersifat satu arah, sedangkan enkripsi dapat dipulihkan dengan kunci; karena itu kata sandi disimpan dalam bentuk hash.
- `JWT_SECRET` dan berkas `.env` tidak boleh dilacak Git, dan token JWT lengkap tidak boleh tercantum dalam laporan atau kode client.
