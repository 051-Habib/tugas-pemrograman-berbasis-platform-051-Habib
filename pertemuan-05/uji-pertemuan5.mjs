// Uji Latihan Pertemuan 5. Jalankan saat backend aktif: node uji-pertemuan5.mjs
import { createInterface } from 'node:readline/promises';

const BASE = 'http://localhost:3000/api/v1';
const rl = createInterface({ input: process.stdin, output: process.stdout });
const antrean = rl[Symbol.asyncIterator]();
const tanya = async (teks) => { process.stdout.write(teks); return (await antrean.next()).value?.trim() ?? ''; };

async function kirim(label, method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const teks = await res.text();
  const json = teks ? JSON.parse(teks) : null;
  // Token tidak dicetak agar aman untuk screenshot.
  const tampil = json?.token ? '(token disembunyikan)' : teks || '(tanpa body)';
  console.log(`\n[${new Date().toLocaleTimeString('id-ID')}] ${label}\n${method} ${path}${body && !body.password ? ' ' + JSON.stringify(body) : ''}\n-> ${res.status} ${tampil}`);
  return { status: res.status, json };
}

async function login(peran) {
  const nim = await tanya(`NIM akun ${peran}: `);
  const password = await tanya(`Password akun ${peran}: `);
  const r = await kirim(`Login ${peran}`, 'POST', '/auth/login', { body: { nim, password } });
  if (r.status !== 200) throw new Error(`Login ${peran} gagal`);
  return r.json.token;
}

try {
  const admin = await login('ADMIN');
  const mhs = await login('MAHASISWA');
  console.clear(); // menghapus password dari layar

  console.log('=== LATIHAN 1: VALIDASI KAPASITAS ===');
  for (const [nama, kapasitas] of [['nol', 0], ['501', 501], ['pecahan', 2.5], ['string', '10']]) {
    const r = await kirim(`Kapasitas ${nama}`, 'POST', '/jadwal', { token: admin, body: { judul: 'Uji Kapasitas', kapasitas } });
    if (r.status === 201) console.log(`PERHATIAN: data id ${r.json.data.id} tersimpan, periksa validasinya.`);
  }
  await tanya('\nScreenshot Latihan 1, lalu tekan Enter...');

  console.log('\n=== LATIHAN 2: PATH DAN METHOD TIDAK TERDAFTAR ===');
  await kirim('Path tidak terdaftar', 'GET', '/tidak-ada');
  await kirim('Method tidak terdaftar', 'PATCH', '/jadwal');
  await tanya('\nScreenshot Latihan 2, lalu tekan Enter...');

  console.log('\n=== LATIHAN 3: DELETE DAN CASCADE (memakai jadwal baru khusus uji) ===');
  const baru = await kirim('Buat jadwal uji', 'POST', '/jadwal', { token: admin, body: { judul: 'Uji Cascade P5', kapasitas: 5 } });
  if (baru.status !== 201) throw new Error('Jadwal uji gagal dibuat');
  const id = baru.json.data.id;
  await kirim('Daftarkan mahasiswa', 'POST', `/jadwal/${id}/peserta`, { token: mhs });
  await kirim('Sebelum DELETE', 'GET', `/jadwal/${id}`);
  await tanya(`\nBuka Prisma Studio: screenshot tabel Jadwal (id ${id}) dan Peserta (jadwalId ${id}). Lalu tekan Enter untuk DELETE...`);
  await kirim('DELETE jadwal uji', 'DELETE', `/jadwal/${id}`, { token: admin });
  await kirim('Read sesudah DELETE', 'GET', `/jadwal/${id}`);
  await kirim('Peserta milik mahasiswa', 'GET', '/peserta/me', { token: mhs });
  console.log(`\nRefresh Prisma Studio: screenshot lagi dan periksa jadwalId ${id} di tabel Peserta.`);
} catch (error) {
  console.error('\nBERHENTI:', error.message, error.cause?.code ?? '');
  process.exitCode = 1;
} finally {
  rl.close();
}
