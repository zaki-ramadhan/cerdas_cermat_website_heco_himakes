# Panduan Pengembangan & Peningkatan Arsitektur (Maret 2026)

Dokumen ini berisi catatan perubahan yang telah dilakukan serta rencana strategis untuk meningkatkan skalabilitas, pemeliharaan (*maintenance*), dan performa aplikasi.

---

## ✅ Perubahan Terbaru (Selesai Maret 2026)

### 1. Backend: Penguatan Integritas & Respon
*   **Standardisasi API**: `AccessCodeController`, `ParticipantController`, dan `ExamFlowController` kini menggunakan helper `success()` dan `error()` untuk konsistensi format dan otomatisasi logging.
*   **API Resources**: Implementasi `ParticipantResource` dan `AccessCodeResource` untuk transformasi data yang bersih dan modular.
*   **Proteksi Kode Akses**: Menambahkan validasi ketat pada `AccessCodeController@toggle` dan `ExamFlowController` untuk mencegah pengaktifan atau penggunaan kode yang sudah kadaluarsa/penuh kuota.
*   **Flat Pagination**: Memperbaiki struktur JSON paginasi agar tetap datar (*flat*) demi kompatibilitas penuh dengan logika frontend yang sudah ada.

### 2. Frontend: Standardisasi UI/UX (Admin Dashboard)
*   **Normalisasi Tabel Global**: Menggunakan sistem `first:pl-6` dan `last:pr-6` pada komponen pusat `TableTh` dan `TableTd`. Seluruh tabel di aplikasi sekarang memiliki titik koordinat tepi yang identik.
*   **Ultra-Dense Layout**: Mengurangi jarak antar elemen dari `gap-6` menjadi **`gap-2`** di seluruh halaman admin untuk tampilan yang lebih padat.
*   **Anti-Cursor Blink**: Menerapkan `select-none` pada seluruh elemen UI non-teks untuk mencegah kursor teks berkedip pada elemen seperti gambar, tombol, dan tabel.
*   **Animated Toggle Switch**: Mengubah pemilihan mode view pada Pelanggaran menjadi **Pill Toggle Switch** dengan animasi sliding yang halus.
*   **Otomatisasi Tooltip**: Komponen `Tooltip` sekarang otomatis menghapus tanda titik di akhir teks, menyesuaikan lebar secara fleksibel, dan memiliki deteksi batas layar (*viewport*) untuk mencegah overflow.
*   **Bulk Action Standardization**: Menyeragamkan tanda tangan fungsi `handleBulkDelete(selectedIds, data, ...)` di seluruh modul admin untuk memastikan stabilitas aksi massal.

### 3. Komponen Reusable & Utility Baru
*   **`AdminNote.jsx`**: Komponen modular untuk menampilkan catatan informasi (seperti Panduan Auto-Send atau Peringatan Maintenance).
*   **`copyToClipboard` Utility**: Fitur salin teks terpusat yang terintegrasi langsung dengan `react-toastify` tanpa gaya kustom yang mengganggu konsistensi.
*   **`downloadBlob` Utility**: Menyederhanakan proses unduh file Excel/Laporan menjadi satu baris kode.

---

## 🚀 Rencana Peningkatan Strategis (Next Phase)

### 1. Keamanan Data & Anti-Accidental Deletion
*   **Implementasi Soft Deletes**: Menambahkan `deleted_at` pada tabel `users`, `exam_attempts`, dan `questions` agar data krusial dapat dipulihkan jika tidak sengaja terhapus.
*   **Typed Confirmation**: Untuk aksi massal (*Bulk Delete*), admin wajib mengetikkan kata konfirmasi (seperti "KONFIRMASI") sebelum proses dijalankan.
*   **Role-Based Deletion**: Membatasi hak hapus permanen hanya untuk role Super Admin.

### 2. Optimalisasi Mode Simulasi Admin
*   **Sync State ke Database**: Menyimpan status `is_simulation` pada tabel `exam_attempts` agar saat refresh halaman, pengawasan tetap non-aktif secara konsisten.
*   **Server-Side Simulation Validation**: Backend harus menolak pencatatan log pelanggaran jika `exam_attempt` terkait berada dalam mode simulasi.
*   **Indikator Visual Simulasi**: Menambahkan watermark atau banner "Mode Simulasi Aktif" yang kontras pada layar ujian admin untuk menghindari kebingungan status pengawasan.

### 3. Frontend: Integrasi TanStack Query (React Query)
*   **Tujuan**: Mengelola *server state* secara otomatis untuk menghilangkan request API yang redundan dan meningkatkan performa navigasi.

### 4. Backend: Implementasi Service Layer
*   **Tujuan**: Memindahkan logika bisnis berat (Penghitungan Skor, Validasi Pelanggaran) ke `ExamService.php` agar lebih mudah di-test.

### 5. Frontend: Dekomposisi Admin UI
*   **Tujuan**: Memecah file raksasa seperti `Participants.jsx` dan `Settings.jsx` menjadi sub-komponen kecil di folder modular.

---
**Catatan Penting:**
*Setiap perubahan baru harus tetap mematuhi standar "Flat Response" pada API dan "Edge Padding Standard" pada tabel yang telah ditetapkan di fase ini.*
