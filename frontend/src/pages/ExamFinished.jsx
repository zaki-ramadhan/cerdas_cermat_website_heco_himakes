import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Card, Button } from '../components/ui';
import { CheckCircle2, Home } from 'lucide-react';
import { motion } from 'framer-motion';

const ExamFinished = () => {
    const [seconds, setSeconds] = useState(15);
    const navigate = useNavigate();

    useEffect(() => {
        const timer = setInterval(() => {
            setSeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    navigate('/');
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [navigate]);

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
            >
                <Card className="w-full max-w-lg text-center p-8 border-green-100 shadow-green-50/50">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-green-600" />
                    </div>
                    
                    <h1 className="text-3xl font-bold text-zinc-900 mb-2">Ujian Selesai!</h1>
                    <p className="text-zinc-500 mb-8 leading-relaxed">
                        Terima kasih telah menyelesaikan ujian ini. Jawaban Anda telah berhasil kami terima dan disimpan ke dalam sistem.
                    </p>

                    <div className="bg-zinc-50 rounded-xl p-6 border border-zinc-100 mb-8">
                        <p className="text-sm text-zinc-400 uppercase tracking-wider font-semibold mb-1">Status</p>
                        <p className="text-lg font-medium text-zinc-900">Menunggu Penilaian Juri</p>
                    </div>

                    <div className="space-y-4">
                        <Link to="/">
                            <Button className="w-full h-12 text-base gap-2">
                                <Home size={18} />
                                Kembali ke Beranda
                            </Button>
                        </Link>
                        <p className="text-xs text-zinc-400 italic">
                            Otomatis kembali ke beranda dalam {seconds} detik...
                        </p>
                    </div>
                </Card>
            </motion.div>
        </div>
    );
};

export default ExamFinished;