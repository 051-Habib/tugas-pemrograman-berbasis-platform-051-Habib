# Tugas Mandiri 2 — Menyusun Tata Letak dengan Class Utility

Halaman: `pertemuan-03/tugas-mandiri/frontend/web/tugas-mandiri-2-layout.html`

Halaman "Profil Mahasiswa" dibuat dengan Tailwind CDN (`<script src="https://cdn.tailwindcss.com"></script>`) tanpa CSS buatan sendiri (tidak ada tag `<style>` maupun file `.css`). Halaman memuat navigasi, bagian pembuka, tiga kartu konten, dan bagian penutup.

## Class utama pada setiap bagian

### Body

| Class | Fungsi |
|---|---|
| `flex flex-col` | Menyusun header, main, dan footer secara vertikal. |
| `min-h-screen` | Tinggi minimal setara layar, sehingga footer berada di bawah. |
| `bg-slate-50 text-slate-800` | Warna latar dan warna teks dasar. |

### Navigasi (`<header>` + `<nav>`)

| Class | Fungsi |
|---|---|
| `bg-indigo-700 text-white` | Latar biru tua dengan teks putih. |
| `mx-auto max-w-5xl px-4 py-4` | Membatasi lebar konten, memusatkannya, dan memberi padding. |
| `flex flex-col gap-3` | Pada layar kecil, logo dan menu tersusun ke bawah dengan jarak 0,75rem. |
| `md:flex-row md:items-center md:justify-between` | Mulai layar `md`, logo dan menu berada dalam satu baris, sejajar vertikal, dan terpisah ke kiri-kanan. |
| `flex gap-6` (pada `<ul>`) | Tautan menu berjajar horizontal dengan jarak antartautan. |
| `hover:text-yellow-300 hover:underline` | Saat kursor di atas tautan, teks menjadi kuning dan bergaris bawah. |

### Bagian pembuka (hero)

| Class | Fungsi |
|---|---|
| `bg-indigo-100` | Latar bagian pembuka. |
| `grid grid-cols-1 gap-6` | Isi tersusun dalam satu kolom pada layar kecil dengan jarak antarelemen. |
| `md:grid-cols-2` | Mulai layar `md`, isi menjadi dua kolom (teks di kiri, ringkasan di kanan). |
| `items-center` | Isi kedua kolom disejajarkan di tengah secara vertikal. |
| `text-3xl md:text-5xl` | Judul berukuran 3xl pada layar kecil dan 5xl pada layar lebar. |
| `hover:bg-indigo-900` (tombol) | Warna tombol menjadi lebih gelap saat kursor berada di atasnya. |

### Tiga kartu

| Class | Fungsi |
|---|---|
| `grid grid-cols-1 gap-4` | Kartu tersusun dalam satu kolom dengan jarak 1rem. |
| `md:grid-cols-3` | Mulai layar `md`, kartu tersusun dalam tiga kolom. |
| `rounded-xl bg-white p-6 shadow` | Kartu putih bersudut membulat, berpadding, dan berbayangan. |
| `transition hover:-translate-y-1 hover:shadow-lg` | Saat kursor di atas kartu, kartu naik sedikit dan bayangan membesar secara halus. |
| `space-y-1` | Jarak vertikal antarbaris daftar isi kartu. |

### Bagian penutup (footer)

| Class | Fungsi |
|---|---|
| `bg-slate-800 text-slate-200` | Latar gelap dengan teks terang. |
| `flex flex-col gap-2` | Nama dan tahun tersusun ke bawah pada layar kecil. |
| `md:flex-row md:items-center md:justify-between` | Pada layar lebar, nama di kiri dan tahun di kanan dalam satu baris. |

## Penjelasan contoh

Wadah tiga kartu menggunakan `grid grid-cols-1 gap-4 md:grid-cols-3`. Class `grid-cols-1` menyusun kartu dalam satu kolom. Class `md:grid-cols-3` mengubah susunannya menjadi tiga kolom mulai ukuran layar `md`. Class `gap-4` memberikan jarak antarkartu.

## Bagian yang mudah dan sulit disusun

Bagian yang paling mudah disusun dengan class utility adalah kumpulan kartu dan bagian pembuka. Cukup dengan `grid grid-cols-1 md:grid-cols-3 gap-4`, perubahan dari satu kolom menjadi tiga kolom serta jaraknya langsung terbaca dari nama class, tanpa membuka file CSS lain. Efek hover seperti `hover:shadow-lg` juga mudah dipahami karena awalan `hover:` menjelaskan kapan gaya berlaku. Sebaliknya, susunan class yang sulit dibaca muncul pada elemen yang memiliki banyak class sekaligus, misalnya tombol atau kartu dengan lebih dari sepuluh class untuk warna, ukuran, jarak, bentuk, bayangan, dan transisi. Daftar yang panjang dalam satu baris membuat sulit melihat class mana yang mengatur apa, terutama jika dicampur dengan varian `md:` dan `hover:`. Pada kasus itu, urutan class yang konsisten (tata letak, jarak, warna, lalu efek) dan pemisahan baris membantu keterbacaan.

## Tangkapan layar

### Tampilan laptop

![Tampilan laptop](screenshot-laptop.png)

### Tampilan lebar layar 360 px

![Tampilan 360 px](screenshot-360px.png)

## Kriteria penyelesaian

- [x] Seluruh bagian halaman tersedia (navigasi, pembuka, tiga kartu, penutup).
- [x] Tata letak menyesuaikan ukuran layar (`md:grid-cols-3`, `md:grid-cols-2`, `md:flex-row`).
- [x] Gaya hover bekerja (`hover:underline`, `hover:shadow-lg`, `hover:bg-indigo-900`).
- [x] Tidak ada CSS buatan sendiri.
