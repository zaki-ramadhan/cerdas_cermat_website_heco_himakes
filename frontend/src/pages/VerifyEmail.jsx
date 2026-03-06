import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { CheckCircle2, XCircle, Loader2, LogIn } from 'lucide-react';

import api from '@/api/axios';
import { useRedirectTimer } from '@/hooks/useRedirectTimer';
import ActionPage from '@/components/ActionPage';

const VerifyEmail = () => {
    const [status, setStatus] = useState('verifying');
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

    if (status === 'verifying') {
        return (
            <ActionPage 
                icon={Loader2}
                iconBg="bg-blue-50"
                iconColor="text-blue-600"
                iconBorder="border-blue-200"
                title="Memverifikasi Email"
                message="Mohon tunggu sebentar, kami sedang memproses verifikasi akun Anda..."
            >
                <div className="flex justify-center">
                    <div className="w-12 h-1 bg-zinc-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 animate-[loading_1.5s_infinite_ease-in-out]" style={{ width: '40%' }}></div>
                    </div>
                </div>
            </ActionPage>
        );
    }

    if (status === 'success') {
        return (
            <ActionPage 
                icon={CheckCircle2}
                iconBg="bg-green-50"
                iconColor="text-green-600"
                iconBorder="border-green-200"
                title="Verifikasi Berhasil!"
                message={message}
                primaryAction={{
                    label: "Masuk Sekarang",
                    onClick: () => navigate('/login'),
                    icon: LogIn
                }}
                footerText={`Otomatis beralih ke halaman masuk dalam ${countdown} detik...`}
            />
        );
    }

    return (
        <ActionPage 
            icon={XCircle}
            iconBg="bg-red-50"
            iconColor="text-red-600"
            iconBorder="border-red-200"
            title="Verifikasi Gagal"
            message={message}
            primaryAction={{
                label: "Kembali untuk Masuk",
                onClick: () => navigate('/login'),
                icon: LogIn
            }}
        />
    );
};

export default VerifyEmail;