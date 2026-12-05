// Demo UTS. Jalankan: node pertemuan-08/demo-uts.mjs
const BASE = 'http://localhost:3000/api/v1';
let gagal = 0;
const dibuat = new Set();

async function cek(label, harapan, method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const teks = await res.text();
  const data = teks ? JSON.parse(teks) : {};
  const cocok = res.status === harapan;
  if (!cocok) gagal++;
  console.log(`${cocok ? 'OK   ' : 'BEDA '} ${label}: ${method} ${path} -> ${res.status} (harapan ${harapan})${data.message ? ' | ' + data.message : ''}`);
  return { status: res.status, data };
}

async function login(label, nim, password) {
  const { data } = await cek(label, 200, 'POST', '/auth/login', { body: { nim, password } });
  if (!data.token) throw new Error(`Login ${label} gagal`);
  return data.token;
}

let admin;
try {
  console.log('\n=== 07 HEALTH ===');
  await cek('Health', 200, 'GET', '/health');

  console.log('\n=== 08 LOGIN ===');
  const mhs = await login('Login mahasiswa benar', '2026002', 'mhs123');
  await cek('Login password salah', 401, 'POST', '/auth/login', { body: { nim: '2026002', password: 'salah123' } });
  admin = await login('Login admin benar', '2026001', 'admin123');

  console.log('\n=== 09 AKSES ADMIN OLEH MAHASISWA ===');
  const percobaan = await cek('Mahasiswa tambah jadwal', 403, 'POST', '/jadwal', { token: mhs, body: { judul: 'Tidak boleh', kapasitas: 5 } });
  if (percobaan.data.data?.id) dibuat.add(percobaan.data.data.id);

  console.log('\n=== 10 CRUD JADWAL ===');
  const baru = await cek('Tambah', 201, 'POST', '/jadwal', { token: admin, body: { judul: 'Demo UTS CRUD', kapasitas: 5 } });
  const id = baru.data.data?.id;
  if (!id) throw new Error('Jadwal CRUD tidak terbuat');
  dibuat.add(id);
  await cek('Baca', 200, 'GET', `/jadwal/${id}`);
  await cek('Ubah', 200, 'PUT', `/jadwal/${id}`, { token: admin, body: { judul: 'Demo UTS diubah', kapasitas: 10 } });
  const hapus = await cek('Hapus', 204, 'DELETE', `/jadwal/${id}`, { token: admin });
  if (hapus.status === 204) dibuat.delete(id);

  console.log('\n=== 11 PENDAFTARAN ===');
  const kelas = await cek('Siapkan jadwal uji', 201, 'POST', '/jadwal', { token: admin, body: { judul: 'Demo UTS Daftar', kapasitas: 5 } });
  const idDaftar = kelas.data.data?.id;
  if (!idDaftar) throw new Error('Jadwal pendaftaran tidak terbuat');
  dibuat.add(idDaftar);
  await cek('Daftar pertama', 201, 'POST', `/jadwal/${idDaftar}/peserta`, { token: mhs });
  await cek('Daftar kedua (ditolak)', 409, 'POST', `/jadwal/${idDaftar}/peserta`, { token: mhs });
} catch (error) {
  gagal++;
  console.log('ERROR', error.message);
} finally {
  // Hapus jadwal buatan skrip agar data contoh tetap seperti semula.
  console.log('\n=== BERSIH-BERSIH ===');
  for (const id of dibuat) {
    try { await cek('Hapus jadwal uji', 204, 'DELETE', `/jadwal/${id}`, { token: admin }); }
    catch (error) { gagal++; console.log('ERROR', error.message); }
  }
  console.log(`\nSelesai. Jumlah hasil yang tidak sesuai: ${gagal}`);
}
