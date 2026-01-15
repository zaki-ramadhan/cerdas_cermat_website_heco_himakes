import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/utils';
import { Card, CardHeader, CardContent, CardFooter, Button, Input, Label } from '../components/ui';
import { Loader2, AlertCircle, Eye, EyeOff, CheckCircle2, Mail } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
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
            // Tentukan tipe notifikasi berdasarkan isi pesan
            if (msg.toLowerCase().includes('habis') || msg.toLowerCase().includes('gagal') || msg.toLowerCase().includes('tidak valid')) {
                toast.warning(msg, { 
                    toastId: 'auth-warning', // Mencegah double toast
                    position: "top-center", 
                    autoClose: 6000 
                });
            } else {
                // Untuk pesan sukses pendaftaran
                setSuccessMessage(msg);
                toast.success("Pendaftaran Berhasil!", { 
                    toastId: 'auth-success', // Mencegah double toast
                    position: "top-center" 
                });
            }
            // Clean up the URL
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});
        setIsLoading(true);
        try {
            await login(email, password);
            toast.success('Berhasil masuk! Selamat mengerjakan.');
            navigate('/');
        } catch (err) {
            const data = err.response?.data;
            const status = err.response?.status;

            if (status === 403 && data?.needs_verification) {
                // Spesifik untuk masalah verifikasi email
                setError(data.message);
                toast.warning("Verifikasi email diperlukan.");
            } else if (status === 404) {
                // Email tidak ditemukan
                setFieldErrors({ email: [data.message] });
            } else if (status === 401) {
                // Password salah
                setFieldErrors({ password: [data.message] });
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
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 p-4">
            <Card className="w-full max-w-[400px]">
                <CardHeader className="text-center pb-2">
                    <div className="flex justify-center mb-4">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-16 h-16 object-contain" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-800">Selamat Datang</h1>
                    <p className="text-sm text-zinc-500">Masukan email dan password untuk masuk</p>
                </CardHeader>
                <CardContent>
                    {successMessage && (
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
                            <div className="flex gap-4">
                                <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-blue-200">
                                    <Mail size={16} />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-blue-900 leading-tight">Konfirmasi Email</h3>
                                    <p className="text-xs text-blue-700/80 leading-relaxed">
                                        {successMessage}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-md flex items-center gap-2 mb-4 border border-red-100">
                            <AlertCircle size={16} />
                            {error}
                        </div>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1">
                            <Label className={fieldErrors.email ? "text-red-600" : ""}>Email</Label>
                            <Input 
                                type="email" 
                                placeholder="nama@contoh.com" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="username"
                                className={fieldErrors.email ? "border-red-500 focus:ring-red-200" : ""}
                            />
                            {fieldErrors.email && <p className="text-[11px] text-red-600 font-medium">{fieldErrors.email[0]}</p>}
                        </div>
                        <div className="space-y-1">
                            <Label className={fieldErrors.password ? "text-red-600" : ""}>Password</Label>
                            <div className="relative">
                                <Input 
                                    type={showPassword ? "text" : "password"} 
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className={cn("pr-10", fieldErrors.password ? "border-red-500 focus:ring-red-200" : "")}
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-800 rounded-md p-0.5"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {fieldErrors.password && <p className="text-[11px] text-red-600 font-medium">{fieldErrors.password[0]}</p>}
                        </div>
                        <Button className="w-full bg-zinc-700 hover:bg-zinc-800 text-white" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Login'}
                        </Button>
                    </form>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-200"></span></div>
                        <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-500">Atau</span></div>
                    </div>

                    <a href="http://localhost:8000/api/auth/google" className="w-full">
                        <Button variant="secondary" className="w-full">
                            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4 mr-2" alt="Google" />
                            Login dengan Google
                        </Button>
                    </a>
                </CardContent>
                <CardFooter className="justify-center">
                    <p className="text-sm text-zinc-600">
                        Belum punya akun? <Link to="/register" className="text-zinc-800 font-semibold hover:underline">Daftar sekarang</Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
};

export default Login;
