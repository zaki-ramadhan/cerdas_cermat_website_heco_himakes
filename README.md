# CBT & Online Proctoring System

Sistem ujian online berbasis web (*Computer-Based Test*) yang dirancang untuk evaluasi akademik dengan integritas tinggi. Aplikasi mengintegrasikan mesin pengawasan otomatis (*automated proctoring*), perekaman bukti pelanggaran digital forensik (*snapshot* & video), sinkronisasi data *real-time*, serta pemrosesan antrean latar belakang (*background queues*).

---

## Arsitektur & Spesifikasi Sistem

| Layer | Komponen / Teknologi | Fungsi Utama |
| :--- | :--- | :--- |
| **Backend** | **Laravel 12 (PHP 8.2+)** | REST API, Sanctum Auth, Role-based Access Control (RBAC), Queue Management. |
| **Frontend** | **React 19 + Vite** | SPA responsif, TanStack Query v5 (server-state), Tailwind CSS v4, Framer Motion. |
| **Real-Time** | **Laravel Reverb (WebSockets)** | Push event dua arah: metrik statistik langsung dan alert pelanggaran instan ke admin. |
| **Proctoring Engine**| **WebRTC + Canvas + RecordRTC** | Monitoring stream kamera, mikrofon, screen share, deteksi pencahayaan, dan buffer rekaman. |
| **Data & Storage** | **MySQL / MariaDB + Object Storage** | Persistensi data transaksional ujian dan penyimpanan media bukti foto/video terisolasi. |
| **Dokumen & Ekspor**| **DomPDF & PhpSpreadsheet** | Generator dinamis lembar hasil ujian, sertifikat, dan berkas analisis XLS. |

---

## Logika Bisnis & Alur Ujian

```mermaid
sequenceDiagram
    autonumber
    actor Peserta
    participant Web as Frontend (React)
    participant API as Backend (Laravel)
    participant WS as Reverb (WebSocket)
    actor Admin

    Peserta->>Web: Masukkan kode akses
    Web->>API: Validasi status ujian, jadwal, & kuota
    API-->>Web: Kode valid & token sesi dibuat
    Web->>Web: Pre-flight check (Kamera, Mic, Screen Share: Entire Screen)
    Peserta->>Web: Mulai Sesi Ujian
    loop Selama Sesi Ujian
        Peserta->>Web: Pilih jawaban
        Web->>API: Autosave jawaban per butir
        Note over Web: Pemantauan fullscreen, tab, fokus, & cahaya
        opt Terdeteksi Pelanggaran
            Web->>API: Kirim log event, snapshot JPEG & klip WebM
            API->>WS: Broadcast event ke Reverb
            WS-->>Admin: Alert pelanggaran muncul seketika di dashboard
        end
    end
    Peserta->>Web: Selesai / Batas Waktu Berakhir
    Web->>API: Finalisasi sesi (Submit)
    API-->>Web: Kalkulasi skor akhir & ringkasan hasil
```

---

## Aturan Inti & Mekanisme Pengawasan

### 1. Pelaksanaan Ujian
* **Distribusi Soal:** Soal diambil secara acak dari bank soal (maksimal 60 butir) dengan urutan yang diacak per peserta.
* **Autosave Terisolasi:** Setiap pilihan jawaban langsung disimpan ke server secara individual untuk mencegah kehilangan progres saat terjadi gangguan perangkat.
* **Resiliensi Jaringan (Offline Lock):** Jika koneksi internet terputus, antarmuka ujian langsung terkunci sementara. Peserta memiliki batas toleransi penyambungan kembali (*reconnect*) selama 45 detik sebelum sistem menjalankan *forced submit*.

### 2. Mesin Proctoring & Anti-Cheat
* **Pelanggaran Formal:**
  * `tab_switch` (Pindah tab browser)
  * `window_blur` (Fokus jendela hilang / membuka aplikasi lain)
  * `fullscreen_exit` (Keluar dari mode layar penuh)
* **Kriteria Diskualifikasi:**
  * Akumulasi **3 kali pelanggaran formal** atau meninggalkan halaman **> 12 detik** langsung memicu status diskualifikasi (`cheated`).
  * Peserta yang didiskualifikasi secara otomatis mendapatkan nilai akhir `0`.
* **Deteksi Pencahayaan (Low-Light):**
  * Pengambilan sampel kamera resolusi rendah (64x48) tiap 2 detik.
  * Jika terdeteksi 4 sampel gelap berturut-turut (~8 detik), sistem mengunci layar sementara dan menampilkan instruksi perbaikan pencahayaan tanpa menambah hitungan pelanggaran formal.
* **Perekaman Bukti Digital (Forensic Media):**
  * **Snapshot JPEG (1280x720):** Penggabungan visual *screen share*, inset *facecam*, nama peserta, label pelanggaran, dan *timestamp* presisi.
  * **Video Clip WebM (10 Detik):** Perekaman otomatis cuplikan 10 detik (5 detik sebelum dan 5 detik sesudah insiden) dengan batas interval pembuatan (*cooldown*) 90 detik untuk efisiensi transfer data.

---

## Modul Administrasi & Operasional

* **Live Monitoring Dashboard:** Pemantauan metrik ujian aktif, distribusi skor, dan log insiden peserta yang diperbarui secara langsung via WebSocket tanpa *polling*.
* **Manajemen Konten Ujian:** Pengelolaan kategori dan bank soal dengan dukungan formula matematika (KaTeX), gambar pendukung, riwayat perubahan, serta fitur pemulihan (*soft delete* & *restore*).
* **Otomasi Distribusi Massal:** Pemrosesan antrean latar belakang (*background workers*) untuk pengiriman hasil ujian, sertifikat, dan kode akses massal via email tanpa membebani respon API.
* **Audit Trail & Forensik:** Log aktivitas menyeluruh untuk melacak perubahan data, akses admin, dan riwayat reset sesi ujian.
* **Kontrol Global:** Kendali satu pintu untuk sakelar mode *maintenance*, penutupan/pembukaan jadwal ujian, dan alokasi sesi per kode akses.

---

## Struktur Direktori & Pemetaan Kode

```text
├── backend/
│   ├── app/
│   │   ├── Console/Commands/   # Task terjadwal (auto-close sesi kedaluwarsa, cleanup media)
│   │   ├── Events/             # Broadcast events untuk Reverb (ViolationLogged, DashboardStatsUpdated)
│   │   ├── Http/Controllers/
│   │   │   ├── Admin/          # Kontroler manajemen soal, peserta, proctoring, & ekspor
│   │   │   ├── Auth/           # Autentikasi Sanctum, profil, dan verifikasi email
│   │   │   └── Exam/           # Alur sesi ujian, submit jawaban, & penanganan proctoring
│   │   ├── Jobs/               # Antrean asinkron (pengiriman email hasil & generate report)
│   │   ├── Models/             # Model data (ExamAttempt, Question, ProctoringLog, AccessCode, dll.)
│   │   ├── Services/           # Logika kalkulasi nilai, penilaian jawaban, & ranking
│   │   └── Support/            # Abstraksi penyimpanan media bukti (Local / Object Storage)
│   ├── database/migrations/    # Definisi skema dan integritas relasi tabel
│   └── routes/api.php          # Definisi endpoint API terproteksi & rate limiting
│
├── frontend/
│   ├── src/
│   │   ├── api/                # Interceptor Axios dan inisialisasi koneksi Echo/Reverb
│   │   ├── components/         # Komponen antarmuka modular (modal lock, form, math renderer)
│   │   ├── hooks/
│   │   │   ├── useExamLogic.js     # State management pengerjaan soal & autosave
│   │   │   ├── useProctoring.js    # Listener event browser (tab, blur, fullscreen) & deteksi cahaya
│   │   │   └── useMediaRecorder.js # Komposisi canvas dan buffer video rekaman
│   │   ├── pages/
│   │   │   ├── exam/           # Halaman persiapan perangkat, ruang ujian, dan status selesai
│   │   │   └── admin/          # Dashboard visual, tabel log proctoring, dan panel konfigurasi
│   │   └── utils/              # Validasi aturan ujian dan helper format data
│
├── deploy/                     # Konfigurasi otomasi background service (Systemd & Cron)
└── deploy.sh                   # Skrip deployment terintegrasi
```
