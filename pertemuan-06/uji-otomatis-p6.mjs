// Uji Latihan Pertemuan 6. Jalankan saat backend aktif: node uji-otomatis-p6.mjs
import { createInterface } from 'node:readline/promises';
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost:3000/api/v1';
const rl = createInterface({ input: process.stdin, output: process.stdout });
const antrean = rl[Symbol.asyncIterator]();
const tanya = async (teks) => { process.stdout.write(teks); return (await antrean.next()).value?.trim() ?? ''; };

async function kirim(label, method, path, { token, body, rahasia } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const teks = await res.text();
  let json = null;
  try { json = teks ? JSON.parse(teks) : null; } catch { /* respons bukan JSON */ }
  // Token dan password tidak dicetak agar aman untuk screenshot.
  const tampil = json?.token ? '(token disembunyikan)' : teks || '(tanpa body)';
  console.log(`\n[${new Date().toLocaleTimeString('id-ID')}] ${label}\n${method} ${path}${body && !rahasia ? ' ' + JSON.stringify(body) : ''}\n-> ${res.status} ${tampil}`);
  return { status: res.status, json };
}

async function login(label, nim, password) {
  const r = await kirim(`Login ${label}`, 'POST', '/auth/login', { body: { nim, password }, rahasia: true });
  if (r.status !== 200) throw new Error(`Login ${label} gagal`);
  return r.json.token;
}

// Akun contoh dibaca otomatis dari fixtures.json milik proyek.
function bacaAkun() {
  const file = new URL('../lampiran-kode-lengkap/backend/prisma/fixtures.json', import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const akun = [];
  const cari = (nilai, passwordInduk) => {
    if (!nilai || typeof nilai !== 'object') return;
    const password = nilai.password ?? passwordInduk;
    if (nilai.nim) akun.push({ nim: String(nilai.nim), role: nilai.role, password });
    for (const anak of Object.values(nilai)) cari(anak, password);
  };
  cari(data);
  return akun;
}

async function masuk(label, akun) {
  const password = akun.password ?? await tanya(`Password untuk NIM ${akun.nim}: `);
  return login(label, akun.nim, password);
}

let admin;
let id;
try {
  const akun = bacaAkun();
  const akunAdmin = akun.find((u) => u.role === 'ADMIN');
  const mahasiswa = akun.filter((u) => u.role !== 'ADMIN');
  if (!akunAdmin || mahasiswa.length < 2) throw new Error('fixtures.json tidak memuat 1 admin dan 2 mahasiswa');
  admin = await masuk('ADMIN', akunAdmin);
  const mhs1 = await masuk('MAHASISWA 1', mahasiswa[0]);
  const mhs2 = await masuk('MAHASISWA 2', mahasiswa[1]);
  console.clear(); // menghapus password dari layar

  console.log('=== LATIHAN 1: KELAS PENUH DAN DUPLIKAT ===');
  const baru = await kirim('Buat jadwal uji', 'POST', '/jadwal', { token: admin, body: { judul: 'Uji Kapasitas P6', kapasitas: 1 } });
  if (baru.status !== 201) throw new Error('Jadwal uji gagal dibuat');
  id = baru.json.data.id;
  const peserta = `/jadwal/${id}/peserta`;
  await kirim('Mahasiswa 1 mendaftar', 'POST', peserta, { token: mhs1 });
  await kirim('Mahasiswa 1 mendaftar lagi', 'POST', peserta, { token: mhs1 });
  await kirim('Mahasiswa 2 mendaftar saat penuh', 'POST', peserta, { token: mhs2 });
  await kirim('Jadwal tidak ada', 'POST', '/jadwal/999999999/peserta', { token: mhs1 });
  await tanya('\nScreenshot Latihan 1, lalu tekan Enter...');
  console.clear();

  console.log('=== LATIHAN 2: UBAH KAPASITAS ===');
  const ubah = (label, kapasitas) => kirim(label, 'PUT', `/jadwal/${id}`, { token: admin, body: { judul: 'Uji Kapasitas P6', kapasitas } });
  await ubah('1 peserta, kapasitas 0', 0);
  await ubah('1 peserta, kapasitas 1', 1);
  await ubah('Naikkan ke 2', 2);
  await kirim('Mahasiswa 2 mendaftar', 'POST', peserta, { token: mhs2 });
  await ubah('2 peserta, kapasitas 1', 1);
  await tanya('\nScreenshot Latihan 2, lalu tekan Enter...');
  console.clear();

  console.log('=== PEMBATALAN ===');
  await kirim('Mahasiswa 1 membatalkan', 'DELETE', `${peserta}/me`, { token: mhs1 });
  await kirim('Membatalkan lagi', 'DELETE', `${peserta}/me`, { token: mhs1 });
} catch (error) {
  console.error('\nBERHENTI:', error.message, error.cause?.code ?? '');
  process.exitCode = 1;
} finally {
  // Hanya menghapus jadwal yang dibuat skrip ini.
  if (id) await kirim('Bersihkan jadwal uji', 'DELETE', `/jadwal/${id}`, { token: admin }).catch((e) => console.error(e.message));
  await tanya('\nScreenshot hasil terakhir, lalu tekan Enter untuk selesai...');
  rl.close();
}
