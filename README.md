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


## Branch uji — alur perencanaan dan dokumen (Desember 2026)

Branch `feature/pbd-alur-dokumen-2027` memperluas ruang kerja PBD Mandiri tanpa mengubah versi produksi:
- Dasbor berbasis Rapor: prioritas, perhatian nonprioritas, perbandingan skor, sebaran capaian, anggaran bulanan, status.
- Profil manual atau dari Rapor; logo, identitas, instansi, penanda tangan, penyusun, verifikasi, visi, misi, tujuan.
- RKJM satu program per indikator, target manual / simulasi opt-in; RKT dan Benahi tetap terhubung; RKAS menambah kegiatan, kode program, SNP dan rekening.
- Paket dokumen: cover, pengesahan, kata pengantar, daftar isi (daftar bagian), profil, pendahuluan serta tabel menurut data sekolah. A4, bagian tabel lebar dirancang landscape.
- Penyimpanan sesi tetap bawaan; penyimpanan perangkat lokal dapat diaktifkan dari Cadangan Data (hanya untuk perangkat pribadi). Cadangan JSON tetap tersedia.
- Target, kode dan harga tetap draf yang wajib ditinjau; tidak mengirim data ke ARKAS resmi.

Uji logika lokal: `node tests/workspace-smoke.cjs` (dataset sintetis, tanpa ketergantungan eksternal).
Uji integrasi impor XLSX asli, render browser, cetak PDF fisik dan tampilan HP masih harus dilakukan pada preview branch.
