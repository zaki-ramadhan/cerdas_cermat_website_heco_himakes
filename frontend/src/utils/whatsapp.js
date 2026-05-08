import { KeyRound, Wifi, ShieldAlert, Award, HelpCircle } from 'lucide-react';
import { getGreeting } from './greeting';

export const HELP_CATEGORIES = [
    {
        id: 'login',
        label: 'Akses Akun & Kode Ujian',
        icon: KeyRound,
        color: 'text-amber-500',
        requiresAuth: false
    },
    {
        id: 'teknis',
        label: 'Kendala Teknis & Koneksi',
        icon: Wifi,
        color: 'text-blue-500',
        requiresAuth: true
    },
    {
        id: 'proctoring',
        label: 'Klarifikasi Pelanggaran',
        icon: ShieldAlert,
        color: 'text-red-500',
        requiresAuth: true
    },
    {
        id: 'sertifikat',
        label: 'Hasil, Status & Email Resmi',
        icon: Award,
        color: 'text-emerald-500',
        requiresAuth: true
    },
    {
        id: 'umum',
        label: 'Informasi & Bantuan Lain',
        icon: HelpCircle,
        color: 'text-slate-500',
        requiresAuth: false
    }
];

export const generateWALink = (
    categoryLabel,
    userName = 'Peserta (Belum Login)',
    userEmail = 'Belum tersedia'
) => {
    const phoneNumber = '6281221080415';
    
    const message = `*${getGreeting()}, Panitia HECO Himakes*

*LAPORAN KENDALA PESERTA*
---------------------------------------
*Nama:* ${userName}
*Email:* ${userEmail}
*Status:* Peserta HECO 2026
*Kategori:* ${categoryLabel}

*Detail Kendala:*
[Tuliskan detail kendala Anda di sini...]
---------------------------------------
_Mohon bantuannya, terima kasih._`;

    return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
};
