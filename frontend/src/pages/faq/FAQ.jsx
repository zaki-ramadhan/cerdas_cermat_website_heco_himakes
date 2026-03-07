import React, { useState } from 'react';
import { HelpCircle, MessageCircle, ShieldCheck, FileText, ArrowLeft, ExternalLink, AlertCircle, ChevronDown, Monitor } from 'lucide-react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import PublicLayout from '@/components/PublicLayout';
import { Card, CardContent, Button } from '@/components/ui';
import { cn } from '@/utils/utils';
import { useAuth } from '@/context/AuthContext';
import { HELP_CATEGORIES, generateWALink } from '@/utils/whatsapp';

const FAQ_DATA = [
    {
        title: 'Alur & Kode Akses',
        icon: <HelpCircle className="w-5 h-5 text-amber-600" />,
        items: [
            { q: 'Bagaimana cara mendapatkan Kode Akses?', a: 'Kode Akses akan dikirimkan otomatis ke email Anda setelah Anda berhasil login menggunakan akun Google yang terdaftar di sistem HECO.' },
            { q: 'Bagaimana jika email kode tidak masuk?', a: 'Pastikan cek folder "Spam" atau "Promosi". Jika tetap tidak ada, Anda dapat menghubungi Panitia HECO melalui WhatsApp untuk pengiriman ulang kode secara manual.' },
            { q: 'Kapan Kode Akses bisa digunakan?', a: 'Kode Akses hanya dapat digunakan pada jadwal pengerjaan yang telah ditentukan. Tombol "Mulai Ujian" hanya akan aktif saat durasi lomba telah dimulai.' }
        ]
    },
    {
        title: 'Situasi Darurat & Kendala',
        icon: <AlertCircle className="w-5 h-5 text-orange-600" />,
        items: [
            { q: 'Laptop mati atau listrik padam saat ujian?', a: 'Jangan panik. Segera cari perangkat pengganti atau nyalakan kembali laptop Anda. Masuk kembali menggunakan akun Google dan Kode Akses yang sama. Jawaban Anda sebelumnya tersimpan otomatis (Auto-Save) oleh sistem.' },
            { q: 'Terlanjur menekan tombol Submit?', a: 'Sesi ujian yang sudah terkirim (submitted) tidak dapat diulang kembali dengan alasan apapun. Mohon berhati-hati dan teliti sebelum menekan tombol selesai pengerjaan.' },
            { q: 'Browser lag atau soal tidak muncul?', a: 'Lakukan refresh halaman (F5). Sistem akan memuat kembali soal terakhir Anda tanpa mengurangi skor atau jawaban yang sudah tersimpan di server.' }
        ]
    },
    {
        title: 'Tata Tertib & Integritas',
        icon: <ShieldCheck className="w-5 h-5 text-red-600" />,
        items: [
            { q: 'Mode Layar Penuh (Fullscreen)', a: 'Layar penuh wajib aktif selama ujian berlangsung. Jika Anda keluar dari mode ini, sistem akan mencatatnya sebagai pelanggaran formal dan mengirimkan notifikasi peringatan ke layar Anda.' },
            { q: 'Batas Toleransi Meninggalkan Tab', a: 'Dilarang berpindah tab atau membuka aplikasi lain. Jika Anda meninggalkan halaman ujian lebih dari 12 detik, sistem akan otomatis mengakhiri sesi ujian Anda (Force Submit).' },
            { q: 'Sistem Diskualifikasi Otomatis', a: 'Melakukan 3 kali pelanggaran (keluar layar/pindah tab) akan mengakibatkan diskualifikasi otomatis oleh sistem tanpa ada kompromi dari pihak panitia.' },
            { q: 'Pengawasan Digital (Proctoring)', a: 'Sistem akan mengambil snapshot secara berkala melalui kamera web untuk memastikan integritas pengerjaan. Pastikan wajah Anda terlihat jelas selama ujian.' }
        ]
    },
    {
        title: 'Hasil & Sertifikat Resmi',
        icon: <FileText className="w-5 h-5 text-emerald-600" />,
        items: [
            { q: 'Kapan hasil ujian diumumkan?', a: 'Hasil ujian akan dikirimkan secara otomatis ke email terdaftar setelah Panitia HECO selesai melakukan validasi data pengerjaan dan verifikasi pelanggaran.' },
            { q: 'Bagaimana cara mendapatkan sertifikat?', a: 'Seluruh peserta yang menyelesaikan ujian akan menerima E-Sertifikat resmi yang dapat diunduh melalui email atau Dashboard peserta setelah pengumuman resmi.' },
            { q: 'Laporan Transparansi Peringkat', a: 'Panitia akan merilis laporan transparansi yang berisi daftar 10 besar peserta dengan skor tertinggi sebagai bentuk keterbukaan dan sportivitas kompetisi.' }
        ]
    },
    {
        title: 'Persiapan & Perangkat',
        icon: <Monitor className="w-5 h-5 text-blue-600" />,
        items: [
            { q: 'Perangkat apa yang didukung?', a: 'Aplikasi ini dioptimalkan untuk Google Chrome atau Microsoft Edge versi terbaru pada Laptop/PC. Penggunaan smartphone sangat tidak direkomendasikan.' },
            { q: 'Kamera dan Mikrofon wajib aktif?', a: 'Ya, sistem memerlukan izin akses kamera dan mikrofon sebagai syarat mutlak untuk memulai pengerjaan ujian guna keperluan pengawasan elektronik.' },
            { q: 'Kestabilan Jaringan Internet', a: 'Pastikan Anda menggunakan koneksi internet yang stabil. Jika terjadi kendala koneksi, sistem akan mencoba melakukan sinkronisasi ulang saat koneksi kembali pulih.' }
        ]
    },
    {
        title: 'Tentang HECO & Himakes',
        icon: <MessageCircle className="w-5 h-5 text-indigo-600" />,
        items: [
            { q: 'Apa itu HECO?', a: 'Health Education Competition (HECO) adalah kompetisi akademik tahunan yang dirancang untuk menguji wawasan dan kompetensi mahasiswa di bidang kesehatan melalui sistem Computer Based Test.' },
            { q: 'Siapa penyelenggara acara ini?', a: 'Acara ini diselenggarakan secara resmi oleh Himpunan Mahasiswa Kesehatan (Himakes) sebagai wadah pengembangan potensi dan prestasi mahasiswa.' },
            { q: 'Di mana saya bisa melihat update informasi?', a: 'Informasi terbaru akan selalu diupdate melalui media sosial resmi Himakes dan grup koordinasi peserta terdaftar.' }
        ]
    }
];

const FAQHeader = ({ onBack }) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10 px-1">
        <div className="flex items-center gap-4">
            <button onClick={onBack} className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:scale-90 transition-all cursor-pointer shadow-sm">
                <ArrowLeft size={20} />
            </button>
            <div className="text-left">
                <h1 className="text-2xl font-bold text-slate-800 leading-none">Pusat Bantuan</h1>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-2">FAQ & Panduan HECO <span>by Himakes</span></p>
            </div>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 px-3.5 py-1.5 rounded-full border border-blue-200">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-xs font-medium text-blue-700 capitalize">Panduan Resmi</span>
        </div>
    </div>
);

const FAQSection = ({ section, isOpen, onToggle }) => (
    <div className="space-y-4">
        <button onClick={onToggle} className="w-full flex items-center justify-between gap-3 px-1 group cursor-pointer outline-none">
            <div className="flex items-center gap-2.5">
                {section.icon}
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide group-hover:text-blue-600 transition-colors">{section.title}</h2>
            </div>
            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300", isOpen ? "bg-blue-100 rotate-180" : "bg-slate-50 group-hover:bg-slate-100")}>
                <ChevronDown size={14} className={cn(isOpen ? "text-blue-600" : "text-slate-400")} />
            </div>
        </button>
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                    <div className="grid grid-cols-1 gap-4 pb-4">
                        {section.items.map((item, i) => (
                            <Card key={i} className="border border-slate-200 shadow-sm hover:border-blue-200 transition-colors">
                                <CardContent className="p-5 sm:p-6 flex gap-4 text-left">
                                    <div className="w-6 h-6 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                                        <span className="text-[10px] font-bold text-slate-400">{i + 1}</span>
                                    </div>
                                    <div className="space-y-1.5">
                                        <h3 className="text-sm font-bold text-slate-800 leading-tight">{item.q}</h3>
                                        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">{item.a}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    </div>
);

const ContactCTA = () => {
    const { user } = useAuth();
    const [showOptions, setShowOptions] = useState(false);

    const handleContactClick = (categoryLabel) => {
        window.open(generateWALink(categoryLabel, user?.name), '_blank');
        setShowOptions(false);
    };

    return (
        <div className="mt-12 p-6 sm:p-10 bg-slate-900 rounded-[2rem] text-center space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
            <MessageCircle className="w-12 h-12 text-blue-400 mx-auto bg-slate-800 p-2.5 rounded-2xl border border-slate-700 mb-2" />
            <h3 className="text-lg font-bold text-white">Masih ada kendala?</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto font-medium">Panitia HECO Himakes siap membantu kendala teknis Anda.</p>
            
            <div className="pt-4 flex flex-col items-center justify-center gap-4">
                {!showOptions ? (
                    <Button className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 px-8 py-6 rounded-xl text-white font-bold" onClick={() => setShowOptions(true)}>
                        Hubungi Panitia
                    </Button>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg animate-in zoom-in-95 duration-300">
                        {HELP_CATEGORIES.map((cat) => (
                            <button 
                                key={cat.id} 
                                onClick={() => handleContactClick(cat.label)}
                                className="flex items-center justify-between p-4 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700 transition-all text-left group cursor-pointer"
                            >
                                <span className="text-xs font-bold text-slate-200 flex items-center gap-3">
                                    <cat.icon size={16} className={cn("shrink-0", cat.color)} />
                                    {cat.label}
                                </span>
                                <ExternalLink size={12} className="text-slate-500 group-hover:text-blue-400" />
                            </button>
                        ))}
                        <button onClick={() => setShowOptions(false)} className="sm:col-span-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-300 mt-2 cursor-pointer">Batal</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const FAQ = () => {
    const navigate = useNavigate();
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <PublicLayout>
            <div className="w-full max-w-3xl mx-auto py-8 px-4 sm:px-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <FAQHeader onBack={() => navigate(-1)} />
                <div className="space-y-6">
                    {FAQ_DATA.map((section, idx) => (
                        <FAQSection 
                            key={idx} 
                            section={section} 
                            isOpen={openIndex === idx} 
                            onToggle={() => setOpenIndex(openIndex === idx ? -1 : idx)} 
                        />
                    ))}
                </div>
                <ContactCTA />
            </div>
        </PublicLayout>
    );
};

export default FAQ;
