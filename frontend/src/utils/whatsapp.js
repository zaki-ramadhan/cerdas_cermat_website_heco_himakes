import { KeyRound, Wifi, ShieldAlert, Award, HelpCircle } from 'lucide-react';

export const HELP_CATEGORIES = [
    {
        id: 'login',
        label: 'Akses Akun & Kode Ujian',
        icon: KeyRound,
        color: 'text-amber-500'
    },
    {
        id: 'teknis',
        label: 'Kendala Teknis & Koneksi',
        icon: Wifi,
        color: 'text-blue-500'
    },
    {
        id: 'proctoring',
        label: 'Klarifikasi Pelanggaran',
        icon: ShieldAlert,
        color: 'text-red-500'
    },
    {
        id: 'sertifikat',
        label: 'Hasil & E-Sertifikat',
        icon: Award,
        color: 'text-emerald-500'
    },
    {
        id: 'umum',
        label: 'Informasi & Bantuan Lain',
        icon: HelpCircle,
        color: 'text-slate-500'
    }
];

export const generateWALink = (categoryLabel, userName = 'Calon Peserta') => {
    const phoneNumber = '6281221080415';
    const message = `Halo Panitia HECO Himakes,

Nama: ${userName}
Status: Peserta HECO 2026

Saya ingin melaporkan [${categoryLabel.toUpperCase()}]:
-----------------------------------
[Tuliskan detail kendala Anda di sini...]

Mohon bantuannya, terima kasih.`;

    return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
};
