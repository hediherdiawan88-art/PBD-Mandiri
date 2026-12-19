# PBD Mandiri · Uji coba terbuka

[Gunakan aplikasi](https://pbd-mandiri.vercel.app/), tanpa membuat akun.

1. Pilih **Unggah Rapor**. Pilih satu atau beberapa Excel Rapor Pendidikan asli untuk **NPSN yang sama**, misalnya edisi 2025 dan 2026.
2. Periksa nama sekolah, NPSN, edisi, serta tabel prioritas, skor, dan akar masalah. Klik **Simpan Rapor**, lalu tinjau analisis. Perubahan hanya ditampilkan jika indikatornya bisa dibandingkan.
3. Tinjau usulan prioritas dan draf **Benahi** yang dibuat dari Rapor. Program, kegiatan, dan tahun pelaksanaan dapat disunting. Draf tampil di **RKJM**, **RKT**, dan **Monitoring & Evaluasi** sesuai tahun pelaksanaan.
4. Tandai kegiatan **Berbiaya** untuk membuat baris draf **RKAS**. Sekolah menetapkan jadwal, penanggung jawab, target, volume, harga, dan sumber dana. Dari **Laporan**, unduh Word atau Excel, atau pilih **Cetak / Simpan PDF**.

Rapor dan isian diproses di browser. Cadangkan data sebelum menutup tab atau memilih **Mulai baru**. Tidak ada data sekolah atau kunci pengaturan dalam repositori ini.

## Menjalankan

Gunakan Node.js 22. Jalankan `npm ci` dan `npm run build`, lalu sajikan direktori `public` melalui server HTTP. Di Vercel gunakan Framework Preset **Other**, Build Command `npm run build`, dan Output Directory `public`.

Endpoint `api/feedback.js` opsional. Untuk mengaktifkannya, siapkan PostgreSQL dengan skema `db/feedback.sql`. Atur `DATABASE_URL`, `PBD_BASE_URL` (asal URL produksi tanpa garis miring akhir), dan opsional `PBD_FEEDBACK_SALT` sebagai variabel lingkungan server. Masukan dikirim hanya jika pengguna menekan **Kirim masukan**. Jangan simpan berkas .env atau data pribadi dalam repositori.

SheetJS CE mengikuti lisensi di `public/SheetJS-LICENSE.txt`.
