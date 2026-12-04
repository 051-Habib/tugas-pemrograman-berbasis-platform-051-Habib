// Diagnosis: melihat error pada request yang kalah. Simpan di folder backend, lalu: node diag-p6.mjs
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { daftarPeserta } from './src/jadwal-service.js';

const db = new PrismaClient();
try {
  for (let percobaan = 1; percobaan <= 5; percobaan++) {
    let jadwal;
    const userIds = [];
    try {
      for (let i = 0; i < 2; i++) {
        const user = await db.user.create({ data: { nim: `diag-${Date.now()}-${i}`, nama: 'Diag', passwordHash: 'unused' } });
        userIds.push(user.id);
      }
      jadwal = await db.jadwal.create({ data: { judul: 'Diagnosis kursi terakhir', kapasitas: 1 } });
      const hasil = await Promise.allSettled(userIds.map((id) => daftarPeserta(db, jadwal.id, id)));
      const tersimpan = await db.peserta.count({ where: { jadwalId: jadwal.id } });
      console.log(`\nPercobaan ${percobaan}: berhasil=${hasil.filter((r) => r.status === 'fulfilled').length}, tersimpan=${tersimpan}`);
      for (const { reason } of hasil.filter((r) => r.status === 'rejected')) {
        console.log(`  name=${reason.name} code=${reason.code} status=${reason.status}`);
        console.log(`  meta=${JSON.stringify(reason.meta)}`);
        console.log(`  pesan=${reason.message.trim().split('\n').slice(-3).join(' | ')}`);
      }
    } finally {
      // Hanya menghapus data yang dibuat skrip ini.
      if (jadwal) await db.jadwal.deleteMany({ where: { id: jadwal.id } });
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    }
  }
} finally {
  await db.$disconnect();
}
