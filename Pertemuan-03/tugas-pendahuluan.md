# Tugas Pendahuluan — Pertemuan 03

## Soal 1 — Bandingkan Bootstrap dan Tailwind

| Elemen | Bootstrap | Tailwind CSS |
|--------|-----------|--------------|
| Kartu | `card`, `card-img-top`, `card-body`, `card-title`, `card-text` | `rounded-lg`, `border`, `bg-white`, `p-4`, `shadow` (disusun sendiri, tidak ada class `card` bawaan) |
| Tombol | `btn`, `btn-primary` | `bg-blue-600`, `text-white`, `px-4`, `py-2`, `rounded`, `hover:bg-blue-700` |

**Pendekatan yang lebih mudah bagi pemula:** Bootstrap, karena sudah menyediakan class komponen jadi (`card`, `btn`) sehingga pemula cukup memakai nama class tanpa memikirkan detail tampilan. Tailwind menuntut pemula mengenal banyak class utility dan menyusunnya sendiri.

---

## Soal 2 — Kartu biodata dengan dua pendekatan

**Sketsa kartu:**

```
+----------------------+
|      .---------.     |
|      |  FOTO   |     |
|      '---------'     |
|     Nama Mahasiswa   |
|     NIM 12345678     |
|    [ Lihat Profil ]  |
+----------------------+
```

**Versi komponen (class semantik + CSS sendiri):**

```html
<div class="kartu-biodata">
  <img class="kartu-foto" src="foto.jpg" alt="Foto">
  <h3 class="kartu-nama">Nama Mahasiswa</h3>
  <p class="kartu-nim">12345678</p>
  <button class="kartu-tombol">Lihat Profil</button>
</div>
```

```css
.kartu-biodata { width: 16rem; padding: 1rem; border: 1px solid #ddd; border-radius: 8px; text-align: center; }
.kartu-foto { width: 6rem; height: 6rem; border-radius: 50%; object-fit: cover; }
.kartu-nama { margin-top: .75rem; font-size: 1.125rem; font-weight: 600; }
.kartu-nim { font-size: .875rem; color: #6b7280; }
.kartu-tombol { margin-top: .75rem; padding: .5rem 1rem; border: 0; border-radius: 4px; background: #2563eb; color: #fff; }
.kartu-tombol:hover { background: #1d4ed8; }
```

**Versi utility (Tailwind):**

```html
<div class="w-64 rounded-lg border bg-white p-4 text-center shadow">
  <img class="mx-auto h-24 w-24 rounded-full object-cover" src="foto.jpg" alt="Foto">
  <h3 class="mt-3 text-lg font-semibold">Nama Mahasiswa</h3>
  <p class="text-sm text-gray-500">12345678</p>
  <button class="mt-3 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">Lihat Profil</button>
</div>
```

**Perhitungan:**
- Versi komponen: **6 aturan CSS** (`.kartu-biodata`, `.kartu-foto`, `.kartu-nama`, `.kartu-nim`, `.kartu-tombol`, `.kartu-tombol:hover`).
- Versi utility: **24 class utility** (div 7 + img 5 + h3 3 + p 2 + button 7).

**Kesimpulan:** Versi komponen lebih mudah diubah warnanya karena cukup mengubah satu aturan di CSS dan semua kartu ikut berubah, sedangkan versi utility harus mengganti class warna di setiap elemen pada HTML.

---

## Soal 3 — Amati isi token

- **Jumlah bagian token:** 3 bagian, dipisah tanda titik: *header*, *payload*, dan *signature*.
- **Data pada payload:** `sub` (ID pengguna, `1234567890`) dan `name` (`John Doe`), ditambah field lain yang tampil di jwt.io (misalnya `iat`) — *lengkapi sesuai yang muncul di kolom payload jwt.io milikmu, karena token pada tangkapan layar terpotong.*
- **Mengapa password tidak boleh disimpan di payload:** payload hanya di-encode Base64URL, bukan dienkripsi, sehingga siapa pun yang memegang token dapat membacanya dengan mudah (seperti yang terlihat di jwt.io). Password yang ada di sana akan bocor.

---

## Soal 4 — Analogi gerbang kampus

- **Authentication (gerbang UNIRA):** satpam memeriksa identitasku, misalnya kartu mahasiswa atau KTP, untuk memastikan aku benar-benar siapa yang kuklaim.
- **Authorization (depan ruang server):** petugas memeriksa apakah identitasku terdaftar punya izin masuk ruang server laboratorium.
- **Contoh lolos identitas tapi tidak diizinkan:** aku mahasiswa sah dan lolos gerbang kampus, tetapi namaku tidak ada dalam daftar yang berhak masuk ruang server, sehingga ditolak di depan ruangan.

---

## Soal 5 — Peran di aplikasi nyata

**Aplikasi: SIAKAD**

- **Peran:** Mahasiswa, Dosen, dan Admin Akademik.
- **Fitur khusus peran tertentu:** menginput/mengubah nilai mahasiswa, hanya boleh oleh Dosen.
- **Respons yang tepat:**
  - Pengguna **belum login** → **401 Unauthorized**, karena identitasnya belum terbukti sehingga ia diminta login terlebih dahulu.
  - Pengguna **sudah login tetapi tidak punya izin** (mahasiswa mencoba menginput nilai) → **403 Forbidden**, karena identitasnya dikenali tetapi perannya tidak berhak mengakses fitur tersebut.
