import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';
import { FormField } from '@/components/FormField';
import AuthLayout from '@/components/AuthLayout';
import { normalizeInput } from '@/utils/utils';

const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});

        if (formData.password !== formData.password_confirmation) {
            setFieldErrors({ password: ['Password konfirmasi tidak cocok.'] });
            return;
        }

        setIsLoading(true);
        const toastId = toast.loading("Mendaftarkan akun baru...");

        const cleanedData = {
            ...formData,
            name: normalizeInput(formData.name),
            email: normalizeInput(formData.email)
        };

        try {
            await register(cleanedData);
            toast.update(toastId, { render: "Pendaftaran berhasil! Cek email untuk verifikasi.", type: "success", isLoading: false, autoClose: 3000 });
            navigate('/login?message=Pendaftaran berhasil! Silakan cek email Anda untuk memverifikasi akun sebelum masuk.');
        } catch (err) {
            console.error("Registration error detail:", err.response?.data);
            const data = err.response?.data;
            if (data?.errors) {
                setFieldErrors(data.errors);
                toast.dismiss(toastId);
            } else {
                const msg = data?.message || 'Pendaftaran gagal. Silakan periksa kembali data Anda.';
                setError(msg);
                toast.update(toastId, { render: msg, type: "error", isLoading: false, autoClose: 3000 });
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Buat Akun Baru"
            subtitle="Daftar untuk mengikuti ujian online"
            footerText="Sudah punya akun?"
            footerLink="/login"
            footerLinkText="Login disini"
            maxWidth="450px"
        >
            {error && Object.keys(fieldErrors).length === 0 && (
                <div className="bg-red-50 text-red-600 text-sm p-3 rounded-md flex items-center gap-3 mb-4 border border-red-100">
                    <AlertCircle size={20} className="shrink-0" />
                    <span className="font-medium">{error}</span>
                </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
                <FormField 
                    label="Nama Lengkap"
                    placeholder="Nama sesuai identitas" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    error={fieldErrors.name}
                    required
                    autoComplete="name"
                />

                <FormField 
                    label="Email"
                    type="email" 
                    placeholder="nama@contoh.com" 
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    error={fieldErrors.email}
                    required
                    autoComplete="email"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField 
                        label="Password"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        error={fieldErrors.password}
                        required
                        minLength={8}
                        autoComplete="new-password"
                    />
                    <FormField 
                        label="Konfirmasi"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password_confirmation}
                        onChange={(e) => setFormData({...formData, password_confirmation: e.target.value})}
                        required
                        minLength={8}
                        autoComplete="new-password"
                    />
                </div>

                <Button className="w-full mt-2 cursor-pointer active:scale-[0.98]" disabled={isLoading}>
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            <span>Mendaftar...</span>
                        </>
                    ) : 'Daftar Akun'}
                </Button>
            </form>

            <div className="relative my-4">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-200"></span></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-500">Atau</span></div>
            </div>

            <a href={`${(import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace('/api', '')}/auth/google`} className="w-full">
                <Button variant="secondary" className="w-full hover:bg-zinc-100 active:bg-zinc-100 active:scale-100 transition-colors">
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4 mr-2" alt="Google" />
                    Daftar dengan Google
                </Button>
            </a>
        </AuthLayout>
    );
};

export default Register;