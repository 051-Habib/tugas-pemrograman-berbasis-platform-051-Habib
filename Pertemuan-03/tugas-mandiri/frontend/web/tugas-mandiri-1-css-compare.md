# Tugas Mandiri 1 — Membandingkan Dua Pendekatan Penataan Kartu

## 1. Berkas yang Dikerjakan

| Berkas | Pendekatan |
|---|---|
| `tugas-mandiri-1-component.html` | Berbasis komponen: CSS ditulis di dalam `<style>`, memakai class `.card` dan `.btn` |
| `tugas-mandiri-1-utility.html` | Utility-first: Tailwind CDN, tanpa `<style>` dan tanpa atribut `style` |

Kedua kartu memuat konten yang sama: foto profil, nama "Citra", NIM "2026002", dan tombol "Lihat Profil".

## 2. Ukuran Kode

| Pendekatan | Hasil hitung |
|---|---|
| Komponen | 55 baris CSS (tidak termasuk baris kosong) dalam 8 aturan |
| Utility-first | 39 class utility pada seluruh elemen (38 class unik), 0 baris CSS buatan sendiri |

Perhitungan dilakukan dengan skrip pada kedua berkas, bukan perkiraan.

## 3. Perbandingan Proses Pengerjaan

| Aspek | Komponen | Utility-first |
|---|---|---|
| Waktu pengerjaan | **[isi menit Anda]** menit | **[isi menit Anda]** menit |
| Berpindah berkas/bagian | Perlu bolak-balik antara `<style>` dan elemen HTML | Cukup satu tempat, yaitu atribut `class` |
| Memberi nama | Harus memikirkan nama class (`.card`, `.card-photo`, `.card-nim`) | Tidak perlu, nama class sudah tersedia |
| Keterbacaan HTML | HTML pendek dan bersih | HTML lebih panjang karena banyak class |

> Catatan: waktu pengerjaan adalah pengalaman Anda sendiri. Isi kedua angka di atas dengan waktu yang benar-benar Anda catat.

## 4. Perbandingan Kemudahan Perubahan Tema

Percobaan: mengganti warna tombol dari biru ke hijau.

- **Komponen:** saya mengubah warna tombol versi komponen melalui aturan CSS `.btn` (dan `.btn:hover`), yaitu 2 nilai warna di satu tempat. Perubahan otomatis berlaku untuk semua elemen yang memakai class `btn`, sehingga lebih mudah diubah ketika beberapa kartu memakai class yang sama.
- **Utility-first:** saya mengganti class warna pada elemen tombol (`bg-blue-600` menjadi `bg-green-600` dan `hover:bg-blue-700` menjadi `hover:bg-green-700`). Jika ada banyak kartu, perubahan ini harus diulang pada setiap elemen, kecuali markup tersebut dijadikan komponen/template.

**Kesimpulan percobaan:** untuk perubahan tema yang menyeluruh, versi komponen lebih cepat karena cukup satu aturan. Untuk perubahan pada satu elemen saja, versi utility-first lebih praktis karena tidak perlu membuka bagian CSS.

## 5. Pendekatan yang Dipilih untuk Proyek Akhir

| Jenis halaman | Pendekatan | Alasan |
|---|---|---|
| Halaman dengan elemen berulang dan harus seragam (daftar kartu, tabel, form) | Komponen | Satu aturan dipakai ulang di banyak tempat, sehingga perubahan tema cukup sekali |
| Halaman dengan tata letak unik dan jarang berulang (landing page, halaman login) | Utility-first | Penyesuaian cepat langsung pada elemen tanpa membuat nama class baru |
| Prototipe cepat | Utility-first | Tampilan bisa jadi tanpa menulis berkas CSS |

Secara keseluruhan, saya akan memakai gabungan keduanya: utility-first untuk penataan lokal, dan komponen untuk elemen yang dipakai berulang.

## 6. Tangkapan Layar

### Versi komponen

Tampilan laptop:

![Versi komponen, tampilan laptop](screenshots/component-laptop.png)

Lebar layar 360 px:

![Versi komponen, lebar layar 360 px](screenshots/component-360.png)

### Versi utility-first

Tampilan laptop:

![Versi utility-first, tampilan laptop](screenshots/utility-laptop.png)

Lebar layar 360 px:

![Versi utility-first, lebar layar 360 px](screenshots/utility-360.png)
