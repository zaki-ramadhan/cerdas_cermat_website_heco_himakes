import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Loader2, AlertCircle, Mail } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';
import { FormField } from '@/components/FormField';
import AuthLayout from '@/components/AuthLayout';
import { normalizeInput } from '@/utils/utils';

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
                toast.warning(msg, { toastId: 'auth-warning', position: "top-center", autoClose: 6000 });
            } else {
                setSuccessMessage(msg);
                toast.success("Pendaftaran Berhasil! Silakan masuk ke akun Anda.", { toastId: 'auth-success', position: "top-center" });
            }
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});
        setIsLoading(true);
        
        const toastId = toast.loading("Sedang memproses login...");

        try {
            const data = await login(normalizeInput(email), password);
            const userRole = data.user?.role;
            const isAdmin = userRole === 'admin' || userRole === 'super_admin' || userRole === 'superadmin';
            
            let successMsg = "Berhasil masuk! Selamat datang kembali.";

            if (isAdmin) {
                successMsg = `Berhasil masuk! Selamat datang di Dashboard ${ (userRole === 'super_admin' || userRole === 'superadmin') ? 'Super Admin' : 'Admin'}.`;
            } else if (data.access_code_sent) {
                successMsg = `Berhasil masuk! Kode akses ujian sedang dikirim ke email [${data.user.email}]. Silakan cek folder inbox atau spam Anda.`;
            }

            toast.update(toastId, { render: successMsg, type: "success", isLoading: false, autoClose: 5000 });
            navigate('/');
        } catch (err) {
            const data = err.response?.data;
            const status = err.response?.status;

            if (status === 403 && data?.needs_verification) {
                setError(data.message);
                toast.update(toastId, { render: "Verifikasi email diperlukan.", type: "warning", isLoading: false, autoClose: 4000 });
            } else if (status === 404) {
                setFieldErrors({ email: [data.message] });
                toast.dismiss(toastId);
            } else if (status === 401) {
                setFieldErrors({ password: [data.message || "Password yang Anda masukkan salah."] });
                toast.dismiss(toastId);
            } else if (data?.errors) {
                setFieldErrors(data.errors);
                toast.dismiss(toastId);
            } else {
                const msg = data?.message || 'Gagal masuk. Periksa kembali koneksi atau data Anda.';
                setError(msg);
                toast.update(toastId, { render: msg, type: "error", isLoading: false, autoClose: 3000 });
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

            <a href={`${(import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace('/api', '')}/auth/google`} className="w-full">
                <Button variant="secondary" className="w-full hover:bg-zinc-100 active:bg-zinc-100 active:scale-100 transition-colors">
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4 mr-2" alt="Google" />
                    Login dengan Google
                </Button>
            </a>
        </AuthLayout>
    );
};

export default Login;
