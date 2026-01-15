import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router';
import api from '../api/axios';
import { Card, CardContent, Button } from '../components/ui';
import { CheckCircle2, XCircle, Loader2, Mail } from 'lucide-react';

const VerifyEmail = () => {
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('');
    const [countdown, setCountdown] = useState(5);
    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        let timer;
        if (status === 'success' && countdown > 0) {
            timer = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        navigate('/login');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [status, countdown, navigate]);

    useEffect(() => {
        const verify = async () => {
            const params = new URLSearchParams(location.search);
            const verifyUrl = params.get('url');

            if (!verifyUrl) {
                setStatus('error');
                setMessage('Link verifikasi tidak valid atau sudah kadaluarsa.');
                return;
            }

            try {
                // The verifyUrl is a full URL like http://backend.test/api/email/verify/...
                // We use our axios instance to call it
                await api.get(verifyUrl);
                setStatus('success');
                setMessage('Email Anda berhasil diverifikasi! Sekarang Anda dapat masuk ke akun Anda.');
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.message || 'Gagal memverifikasi email. Silakan coba lagi atau minta link baru.');
            }
        };

        verify();
    }, [location]);

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
            
            <Card className="max-w-md w-full z-10 bg-white border-slate-200 shadow-xl">
                <CardContent className="p-8 text-center space-y-6">
                    {status === 'verifying' && (
                        <div className="space-y-4">
                            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                                <Loader2 className="w-8 h-8 animate-spin" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-800">Memverifikasi Email</h2>
                            <p className="text-slate-500 text-sm">Mohon tunggu sebentar, kami sedang memproses permintaan Anda...</p>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="space-y-4">
                            <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle2 className="w-8 h-8" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-800">Verifikasi Berhasil!</h2>
                            <p className="text-slate-500 text-sm leading-relaxed">{message}</p>
                            <div className="pt-2">
                                <Button 
                                    onClick={() => navigate('/login')}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12"
                                >
                                    Masuk Sekarang
                                </Button>
                                <p className="mt-4 text-xs text-slate-400 italic">
                                    Otomatis beralih ke halaman Login dalam {countdown} detik...
                                </p>
                            </div>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="space-y-4">
                            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
                                <XCircle className="w-8 h-8" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-800">Verifikasi Gagal</h2>
                            <p className="text-slate-500 text-sm leading-relaxed">{message}</p>
                            <div className="pt-2 flex flex-col gap-3">
                                <Button 
                                    onClick={() => navigate('/login')}
                                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold h-12"
                                >
                                    Kembali ke Login
                                </Button>
                                <Link to="/" className="text-sm text-blue-600 font-medium hover:underline">
                                    Butuh bantuan?
                                </Link>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default VerifyEmail;
