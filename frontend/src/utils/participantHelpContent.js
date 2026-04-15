import {
    AlertCircle,
    FileText,
    HelpCircle,
    MessageCircle,
    Monitor,
    ShieldCheck,
} from 'lucide-react';

import {
    EXAM_FAQ_DEVICE_ITEMS,
    EXAM_FAQ_EMERGENCY_ITEMS,
    EXAM_FAQ_INTEGRITY_ITEMS,
    EXAM_FAQ_RESULT_ITEMS,
} from '@/utils/examRules';

export const PARTICIPANT_FAQ_SECTIONS = [
    {
        id: 'access',
        title: 'Alur & Kode Akses',
        icon: HelpCircle,
        iconClassName: 'text-amber-600',
        items: [
            { q: 'Bagaimana cara mendapatkan Kode Akses?', a: 'Kode Akses akan dikirimkan otomatis ke email Anda setelah Anda berhasil login menggunakan akun Google yang terdaftar di sistem HECO.' },
            { q: 'Bagaimana jika email kode tidak masuk?', a: 'Pastikan cek folder Spam atau Promosi. Jika tetap tidak ada, Anda dapat menghubungi panitia HECO melalui WhatsApp untuk bantuan lanjutan.' },
            { q: 'Kapan Kode Akses bisa digunakan?', a: 'Kode Akses hanya dapat digunakan pada jadwal pengerjaan yang telah ditentukan. Tombol Mulai Ujian hanya akan aktif saat sesi lomba sudah dibuka.' },
        ],
    },
    {
        id: 'emergency',
        title: 'Situasi Darurat & Kendala',
        icon: AlertCircle,
        iconClassName: 'text-orange-600',
        items: EXAM_FAQ_EMERGENCY_ITEMS,
    },
    {
        id: 'integrity',
        title: 'Tata Tertib & Integritas',
        icon: ShieldCheck,
        iconClassName: 'text-red-600',
        items: EXAM_FAQ_INTEGRITY_ITEMS,
    },
    {
        id: 'results',
        title: 'Hasil, Status, & Sertifikat',
        icon: FileText,
        iconClassName: 'text-emerald-600',
        items: EXAM_FAQ_RESULT_ITEMS,
    },
    {
        id: 'device',
        title: 'Persiapan & Perangkat',
        icon: Monitor,
        iconClassName: 'text-blue-600',
        items: EXAM_FAQ_DEVICE_ITEMS,
    },
    {
        id: 'about',
        title: 'Tentang HECO & Himakes',
        icon: MessageCircle,
        iconClassName: 'text-indigo-600',
        items: [
            { q: 'Apa itu HECO?', a: 'Health Education Competition (HECO) adalah kompetisi akademik tahunan yang dirancang untuk menguji wawasan dan kompetensi mahasiswa di bidang kesehatan melalui sistem Computer Based Test.' },
            { q: 'Siapa penyelenggara acara ini?', a: 'Acara ini diselenggarakan secara resmi oleh Himpunan Mahasiswa Kesehatan (Himakes) sebagai wadah pengembangan potensi dan prestasi mahasiswa.' },
            { q: 'Di mana saya bisa melihat update informasi?', a: 'Informasi terbaru akan selalu diperbarui melalui media sosial resmi Himakes dan grup koordinasi peserta terdaftar.' },
        ],
    },
];
