const EXAM_RULE_DEFINITIONS = [
    {
        id: 'fullscreen',
        tone: 'danger',
        preparationTitle: 'Mode Layar Penuh',
        preparationDescription: 'Wajib aktif selama ujian. Keluar dari fullscreen akan memicu peringatan sistem dan tercatat sebagai pelanggaran formal.',
        faqQuestion: 'Mode Layar Penuh (Fullscreen)',
        faqAnswer: 'Layar penuh wajib aktif selama ujian. Keluar dari fullscreen akan tercatat sebagai pelanggaran dan memunculkan peringatan di layar Anda.',
    },
    {
        id: 'focus',
        tone: 'danger',
        preparationTitle: 'Fokus Halaman Ujian',
        preparationDescription: 'Dilarang berpindah tab atau membuka aplikasi lain. Jika Anda meninggalkan halaman lebih dari 12 detik, sistem akan mendiskualifikasi sesi secara otomatis.',
        faqQuestion: 'Batas Toleransi Meninggalkan Halaman',
        faqAnswer: 'Dilarang berpindah tab atau membuka aplikasi lain. Jika Anda meninggalkan halaman ujian lebih dari 12 detik, sistem akan menghentikan sesi sebagai diskualifikasi otomatis.',
    },
    {
        id: 'violation-limit',
        tone: 'danger',
        preparationTitle: 'Batas Pelanggaran',
        preparationDescription: 'Akumulasi 3 pelanggaran formal seperti keluar fullscreen, berpindah tab, atau kehilangan fokus akan menyebabkan diskualifikasi otomatis tanpa konfirmasi tambahan.',
        faqQuestion: 'Sistem Diskualifikasi Otomatis',
        faqAnswer: 'Akumulasi 3 pelanggaran formal akan membuat sistem mendiskualifikasi sesi secara otomatis. Peringatan pencahayaan kurang tidak menambah hitungan 3 pelanggaran, tetapi tetap dapat mengunci ujian sementara.',
    },
    {
        id: 'screen-share',
        tone: 'danger',
        preparationTitle: 'Berbagi Seluruh Layar',
        preparationDescription: 'Anda wajib memilih Entire Screen atau Seluruh Layar. Berbagi hanya tab atau jendela tertentu dianggap tidak sah untuk pengawasan ujian.',
        faqQuestion: 'Apakah Screen Sharing wajib Entire Screen?',
        faqAnswer: 'Ya. Anda wajib membagikan Entire Screen atau Seluruh Layar. Berbagi hanya tab atau jendela tertentu tidak memenuhi syarat pengawasan ujian.',
    },
    {
        id: 'screen-share-continuity',
        tone: 'danger',
        preparationTitle: 'Screen Sharing Tidak Boleh Terputus',
        preparationDescription: 'Berbagi layar harus tetap aktif selama sesi berlangsung. Jika screen sharing berhenti, dicabut, atau terganggu di tengah ujian, sesi dapat dianggap tidak valid dan bisa dihentikan otomatis oleh sistem.',
        faqQuestion: 'Apa yang terjadi jika screen sharing berhenti di tengah ujian?',
        faqAnswer: 'Jika screen sharing berhenti, dicabut, atau terganggu di tengah ujian, sistem dapat menganggap pengawasan tidak valid dan menghentikan sesi secara otomatis. Catat waktu kejadian dan segera hubungi panitia jika diperlukan.',
    },
    {
        id: 'camera-audio-light',
        tone: 'info',
        preparationTitle: 'Kamera, Mikrofon, dan Pencahayaan',
        preparationDescription: 'Kamera dan mikrofon wajib aktif sejak awal. Pastikan wajah terlihat jelas dan pencahayaan cukup. Jika kamera terlalu gelap, ujian dapat dikunci sementara sampai kondisi normal kembali dan timer tetap berjalan.',
        faqQuestion: 'Kamera, Mikrofon, dan Pencahayaan',
        faqAnswer: 'Kamera dan mikrofon wajib aktif sejak awal. Pastikan wajah terlihat jelas dan ruangan cukup terang. Jika pencahayaan terlalu gelap, sistem dapat mengunci ujian sementara sampai kondisi kembali normal.',
    },
    {
        id: 'restricted-actions',
        tone: 'info',
        preparationTitle: 'Pembatasan Interaksi Browser',
        preparationDescription: 'Copy, paste, klik kanan, dan pemilihan teks dibatasi selama ujian. Ini adalah perilaku normal sistem untuk menjaga integritas, bukan error pada browser Anda.',
        faqQuestion: 'Apakah copy-paste dan klik kanan diperbolehkan?',
        faqAnswer: 'Tidak. Copy, paste, klik kanan, dan beberapa interaksi seleksi teks dibatasi selama ujian untuk menjaga integritas pengerjaan. Jika fitur itu tidak bisa dipakai, itu adalah perilaku normal sistem.',
    },
    {
        id: 'digital-evidence',
        tone: 'info',
        preparationTitle: 'Bukti Digital Pengawasan',
        preparationDescription: 'Saat pelanggaran atau gangguan pengawasan terdeteksi, sistem dapat menyimpan snapshot dan bukti rekaman singkat untuk audit hasil.',
        faqQuestion: 'Apakah sistem menyimpan bukti pelanggaran?',
        faqAnswer: 'Ya. Saat pelanggaran atau gangguan pengawasan terdeteksi, sistem dapat menyimpan snapshot dan bukti rekaman singkat untuk keperluan audit hasil.',
    },
    {
        id: 'offline',
        tone: 'info',
        preparationTitle: 'Gangguan Koneksi Internet',
        preparationDescription: 'Jika koneksi terputus, ujian akan dikunci sementara dan timer tetap berjalan. Jika gangguan melewati batas aman, ujian dapat diselesaikan otomatis saat koneksi kembali.',
        faqQuestion: 'Apa yang terjadi jika koneksi internet terputus?',
        faqAnswer: 'Saat koneksi terputus, ujian akan dikunci sementara dan timer tetap berjalan. Jika gangguan melewati batas aman, sistem dapat menyelesaikan ujian otomatis saat koneksi kembali.',
    },
    {
        id: 'maintenance',
        tone: 'info',
        preparationTitle: 'Pemeliharaan Sistem di Tengah Ujian',
        preparationDescription: 'Jika pemeliharaan sistem dimulai saat Anda sudah mengerjakan ujian, tetaplah di halaman ujian dan jangan refresh atau keluar agar sesi tetap stabil.',
        faqQuestion: 'Apa yang harus dilakukan jika pemeliharaan sistem aktif saat ujian?',
        faqAnswer: 'Jika pemeliharaan sistem aktif saat Anda sedang ujian, tetap di halaman ujian dan jangan refresh atau keluar. Sesi aktif tetap dapat dilanjutkan sampai selesai.',
    },
];

export const EXAM_PREPARATION_RULES = EXAM_RULE_DEFINITIONS.map((rule) => ({
    id: rule.id,
    tone: rule.tone,
    title: rule.preparationTitle,
    description: rule.preparationDescription,
}));

export const EXAM_FAQ_INTEGRITY_ITEMS = EXAM_RULE_DEFINITIONS.map((rule) => ({
    q: rule.faqQuestion,
    a: rule.faqAnswer,
}));

export const EXAM_FAQ_EMERGENCY_ITEMS = [
    { q: 'Laptop mati atau listrik padam saat ujian?', a: 'Jangan panik. Segera nyalakan kembali perangkat atau pindah ke perangkat pengganti. Masuk kembali dengan akun yang sama; jawaban yang sudah tersimpan tetap akan dipulihkan dari server.' },
    { q: 'Apa yang terjadi jika koneksi internet terputus?', a: 'Saat koneksi terputus, ujian akan dikunci sementara dan timer tetap berjalan. Jika gangguan melewati batas aman, sistem dapat menyelesaikan ujian otomatis saat koneksi kembali.' },
    { q: 'Apa yang harus dilakukan jika pemeliharaan sistem aktif saat ujian?', a: 'Jika pemeliharaan sistem aktif saat Anda sedang ujian, tetap berada di halaman ujian dan jangan refresh atau keluar. Sesi aktif tetap dapat dilanjutkan sampai selesai.' },
    { q: 'Apa yang terjadi jika screen sharing berhenti saat ujian?', a: 'Jika screen sharing berhenti atau dicabut di tengah ujian, sistem dapat menganggap pengawasan tidak valid dan menghentikan sesi secara otomatis. Catat waktu kejadian dan segera hubungi panitia jika diperlukan.' },
    { q: 'Browser lag atau soal tidak muncul?', a: 'Lakukan refresh hanya jika tidak ada banner pemeliharaan sistem aktif dan koneksi Anda stabil. Sistem akan memuat kembali progres terakhir yang sudah tersimpan di server.' },
];

export const EXAM_FAQ_DEVICE_ITEMS = [
    { q: 'Perangkat apa yang didukung?', a: 'Aplikasi ini dioptimalkan untuk Google Chrome atau Microsoft Edge versi terbaru pada laptop/PC. Penggunaan smartphone sangat tidak direkomendasikan.' },
    { q: 'Kamera dan Mikrofon wajib aktif?', a: 'Ya. Sistem memerlukan izin kamera dan mikrofon sebagai syarat mutlak untuk memulai ujian dan menjaga validitas pengawasan elektronik.' },
    { q: 'Apakah screen sharing wajib Entire Screen?', a: 'Ya. Anda wajib memilih Entire Screen atau Seluruh Layar, bukan hanya tab atau jendela tertentu.' },
    { q: 'Bagaimana jika pencahayaan ruangan kurang?', a: 'Nyalakan lampu atau hadapkan wajah ke sumber cahaya. Jika wajah terlalu gelap, sistem dapat mengunci ujian sementara sampai pencahayaan kembali normal.' },
    { q: 'Apakah copy-paste atau klik kanan diperbolehkan?', a: 'Tidak. Copy, paste, klik kanan, dan beberapa interaksi seleksi teks dibatasi selama ujian. Ini perilaku normal sistem, bukan error browser.' },
];

export const EXAM_FAQ_RESULT_ITEMS = [
    { q: 'Kapan hasil ujian diumumkan?', a: 'Status akhir dan informasi nilai akan dikirimkan ke email terdaftar setelah panitia selesai melakukan verifikasi data pengerjaan dan penilaian.' },
    { q: 'Mengapa nilai tidak ditampilkan langsung di halaman hasil?', a: 'Halaman hasil peserta hanya menampilkan status ujian, bukan nilai final. Nilai menunggu verifikasi panitia dan akan disampaikan melalui email resmi.' },
    { q: 'Bagaimana dengan sertifikat resmi?', a: 'Jika panitia menerbitkan sertifikat untuk kategori Anda, file atau tautan unduh akan dikirim melalui email resmi setelah proses pengumuman selesai.' },
];
