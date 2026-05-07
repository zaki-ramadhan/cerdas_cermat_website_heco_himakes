# Production Fix Tracker

Tanggal update: 2026-05-07
Repo: `cerdas_cermat_website_heco_himakes`

## Pekerjaan Belum Selesai

- [ ] Uji end-to-end di browser nyata untuk skenario submit ujian kedua: pastikan stop recorder tidak lagi hang, final upload selesai, dan file rekaman tetap bisa diunduh peserta.
- [ ] Uji penuh flow `resume exam` setelah refresh/putus screen share: kamera, mikrofon, dan screen share harus diminta ulang lalu peserta kembali ke soal terakhir tanpa input kode ulang.
- [ ] Finalisasi pusat notifikasi admin. Saat ini event realtime sudah ada, tetapi inbox notifikasi persisten belum benar-benar diisi data backend; perlu diputuskan apakah notifikasi hanya live via Reverb atau juga disimpan ke database.
- [ ] Review tambahan cakupan audit log untuk aksi non-CRUD yang masih penting, misalnya page-view/read-only tertentu bila memang dibutuhkan untuk pengawasan internal.
- [ ] Verifikasi production untuk semua layanan pendukung email/realtime:
  - `php artisan queue:work --tries=3`
  - `php artisan schedule:work`
  - `php artisan reverb:start`
  - konfigurasi SMTP `.env`
- [ ] Lakukan pengecekan staging/production pada halaman settings super admin untuk memastikan tidak ada lagi sesi `in_progress` lama atau data lama yang membuat hasil toggle terlihat membingungkan.
