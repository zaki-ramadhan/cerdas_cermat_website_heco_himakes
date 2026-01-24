import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Loader2, AlertCircle, Mail } from 'lucide-react';
import { toast } from 'react-toastify';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';
import { FormField } from '@/components/FormField';
import AuthLayout from '@/components/AuthLayout';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const msg = params.get('message');
        if (msg) {
            if (msg.toLowerCase().includes('habis') || msg.toLowerCase().includes('gagal') || msg.toLowerCase().includes('tidak valid')) {
                toast.warning(<div className="text-left text-sm font-medium">{msg}</div>, { toastId: 'auth-warning', position: "top-center", autoClose: 6000 });
            } else {
                setSuccessMessage(msg);
                toast.success(<div className="text-left text-sm font-medium">Pendaftaran Berhasil!<br/>Silakan masuk ke akun Anda.</div>, { toastId: 'auth-success', position: "top-center" });
            }
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});
        setIsLoading(true);
        try {
            const data = await login(email.trim(), password);
            const userRole = data.user?.role;
            
            if (userRole === 'admin' || userRole === 'super_admin') {
                toast.success(<div className="text-left text-sm font-medium">Berhasil masuk!<br/>Selamat datang di Dashboard Admin.</div>);
            } else {
                toast.success(<div className="text-left text-sm font-medium">Berhasil masuk!<br/>Selamat mengikuti ujian.</div>);
            }
            
            navigate('/');
        } catch (err) {
            const data = err.response?.data;
            const status = err.response?.status;

            if (status === 403 && data?.needs_verification) {
                setError(data.message);
                toast.warning(<div className="text-left text-sm font-medium">Verifikasi email diperlukan.<br/>Silakan cek kotak masuk Anda.</div>);
            } else if (status === 404) {
                // Email tidak terdaftar
                setFieldErrors({ email: [data.message] });
            } else if (status === 401) {
                // Kredensial salah - Kembalikan ke field password
                setFieldErrors({ password: [data.message || "Password yang Anda masukkan salah."] });
            } else if (data?.errors) {
                setFieldErrors(data.errors);
            } else {
                setError(data?.message || 'Gagal masuk. Periksa kembali koneksi atau data Anda.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Selamat Datang"
            subtitle="Masukan email dan password untuk masuk"
            footerText="Belum punya akun?"
            footerLink="/register"
            footerLinkText="Daftar sekarang"
        >
            {successMessage && (
                <div className="bg-blue-50 text-blue-600 text-sm p-3 rounded-md flex items-center gap-3 mb-6 border border-blue-100 animate-in fade-in slide-in-from-top-2 duration-500">
                    <Mail size={20} className="shrink-0" />
                    <span className="font-medium">{successMessage}</span>
                </div>
            )}

            {error && (
                <div className="bg-red-50 text-red-600 text-sm p-3 rounded-md flex items-center gap-3 mb-4 border border-red-100">
                    <AlertCircle size={20} className="shrink-0" />
                    <span className="font-medium">{error}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <FormField 
                    label="Email"
                    type="email"
                    placeholder="nama@contoh.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={fieldErrors.email}
                    required
                    autoComplete="username"
                />
                
                <FormField 
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldErrors.password}
                    required
                    autoComplete="current-password"
                />

                <Button className="w-full bg-zinc-700 hover:bg-zinc-800 text-white cursor-pointer active:scale-[0.98]" disabled={isLoading}>
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            <span>Masuk...</span>
                        </>
                    ) : 'Login'}
                </Button>
            </form>

            <div className="relative my-4">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-200"></span></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-500">Atau</span></div>
            </div>

            <a href="http://localhost:8000/auth/google" className="w-full">
                <Button variant="secondary" className="w-full hover:bg-zinc-100 active:bg-zinc-100 active:scale-100 transition-colors">
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4 mr-2" alt="Google" />
                    Login dengan Google
                </Button>
            </a>
        </AuthLayout>
    );
};

export default Login;
