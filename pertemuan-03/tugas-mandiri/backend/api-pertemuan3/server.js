require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'rahasia-praktikum-ganti-di-env';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// Akun praktikum (data contoh, disimpan di memori). Password disimpan sebagai hash bcrypt.
const users = [
  { id: 1, nim: '2024520051', nama: 'Mahasiswa Praktikum', role: 'MAHASISWA', passwordHash: bcrypt.hashSync('admin123', 10) },
  { id: 2, nim: 'DOSEN01', nama: 'Dosen Praktikum', role: 'DOSEN', passwordHash: bcrypt.hashSync('dosen123', 10) },
];

// Middleware: wajib login (401 jika token tidak ada / tidak valid / kedaluwarsa)
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Token tidak ditemukan. Silakan login.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa.', detail: err.message });
  }
}

// Middleware: wajib peran tertentu (403 jika peran tidak sesuai)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak: peran tidak diizinkan.' });
    }
    next();
  };
}

// POST /auth/login -> menerbitkan JWT
app.post('/auth/login', (req, res) => {
  const { nim, password } = req.body || {};
  if (!nim || !password) {
    return res.status(400).json({ message: 'nim dan password wajib diisi.' });
  }
  const user = users.find((u) => u.nim === String(nim));
  if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
    return res.status(401).json({ message: 'NIM atau password salah.' });
  }
  const token = jwt.sign(
    { sub: String(user.id), nim: user.nim, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
  res.json({ message: 'Login berhasil.', token });
});

// GET /auth/me -> data pengguna dari token yang terverifikasi
app.get('/auth/me', requireAuth, (req, res) => {
  const { sub, nim, role, iat, exp } = req.user;
  res.json({ message: 'Token valid.', user: { sub, nim, role, iat, exp } });
});

// Contoh endpoint khusus peran (untuk demonstrasi 403)
app.get('/dosen/nilai', requireAuth, requireRole('DOSEN'), (req, res) => {
  res.json({ message: 'Halaman input nilai (khusus DOSEN).' });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
