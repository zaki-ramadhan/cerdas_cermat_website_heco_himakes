import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { CheckCircle2, XCircle, Loader2, Mail } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Button, Card } from '@/components/ui';
import PublicLayout from '@/components/PublicLayout';

const VerifyEmail = () => {
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('');
    const location = useLocation();
    const navigate = useNavigate();

    const countdown = useRedirectTimer(5, '/login', status === 'success');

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
                await api.get(verifyUrl);
                setStatus('success');
                setMessage('Email Anda berhasil diverifikasi! Sekarang Anda dapat masuk ke akun Anda.');
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.message || 'Gagal memverifikasi email.');
            }
        };
        verify();
    }, [location]);

    return (
        <PublicLayout>
            <Card className="max-w-md w-full bg-white border-slate-200 shadow-xl">
                <CardContent className="p-8 text-center space-y-6">
                    {status === 'verifying' && (
                        <div className="space-y-4">
                            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                                <Loader2 className="w-8 h-8 animate-spin" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-800">Memverifikasi Email</h2>
                            <p className="text-slate-500 text-sm">Mohon tunggu sebentar...</p>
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
                                <Button onClick={() => navigate('/login')} className="w-full bg-blue-600 text-white font-bold h-12">Masuk Sekarang</Button>
                                <p className="mt-4 text-xs text-slate-400 italic">Otomatis beralih dalam {countdown} detik...</p>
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
                                <Button onClick={() => navigate('/login')} className="w-full bg-slate-800 text-white font-bold h-12">Kembali ke Login</Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </PublicLayout>
    );
};

export default VerifyEmail;
