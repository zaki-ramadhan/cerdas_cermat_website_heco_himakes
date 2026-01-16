import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/utils';
import { Card, CardHeader, CardContent, CardFooter, Button, Input, Label } from '../components/ui';
import { Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';

const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});
        setIsLoading(true);

        const cleanedData = {
            ...formData,
            name: formData.name.trim(),
            email: formData.email.trim()
        };

        try {
            await register(cleanedData);
            navigate('/login?message=Pendaftaran berhasil! Silakan cek email Anda untuk memverifikasi akun sebelum masuk.');
        } catch (err) {
            console.error("Registration error detail:", err.response?.data);
            const data = err.response?.data;
            if (data?.errors) {
                setFieldErrors(data.errors);
            } else {
                setError(data?.message || 'Pendaftaran gagal. Silakan periksa kembali data Anda.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 p-4">
            <Card className="w-full max-w-[450px]">
                <CardHeader className="text-center pb-2">
                    <div className="flex justify-center mb-4">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-16 h-16 object-contain" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Buat Akun Baru</h1>
                    <p className="text-sm text-zinc-500">Daftar untuk mengikuti ujian online</p>
                </CardHeader>
                <CardContent>
                    {error && Object.keys(fieldErrors).length === 0 && (
                        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-md flex items-center gap-3 mb-4 border border-red-100">
                            <AlertCircle size={20} className="shrink-0" />
                            <span className="font-medium">{error}</span>
                        </div>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1">
                            <Label className={fieldErrors.name ? "text-red-600" : ""}>Nama Lengkap</Label>
                            <Input 
                                type="text" 
                                placeholder="Nama sesuai identitas" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                required
                                className={fieldErrors.name ? "border-red-500 focus:ring-red-200" : ""}
                                autoComplete="name"
                            />
                            {fieldErrors.name && <p className="text-[11px] text-red-600 font-medium">{fieldErrors.name[0]}</p>}
                        </div>
                        <div className="space-y-1">
                            <Label className={fieldErrors.email ? "text-red-600" : ""}>Email</Label>
                            <Input 
                                type="email" 
                                placeholder="nama@contoh.com" 
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                required
                                className={fieldErrors.email ? "border-red-500 focus:ring-red-200" : ""}
                                autoComplete="email"
                            />
                            {fieldErrors.email && <p className="text-[11px] text-red-600 font-medium">{fieldErrors.email[0]}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <Label className={fieldErrors.password ? "text-red-600" : ""}>Password</Label>
                                <div className="relative">
                                    <Input 
                                        type={showPassword ? "text" : "password"} 
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                                        required
                                        className={cn("pr-10", fieldErrors.password ? "border-red-500 focus:ring-red-200" : "")}
                                        autoComplete="new-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-900 rounded-md p-0.5"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                {fieldErrors.password && <p className="text-[11px] text-red-600 font-medium">{fieldErrors.password[0]}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label className={fieldErrors.password ? "text-red-600" : ""}>Konfirmasi</Label>
                                <div className="relative">
                                    <Input 
                                        type={showConfirmPassword ? "text" : "password"} 
                                        placeholder="••••••••"
                                        value={formData.password_confirmation}
                                        onChange={(e) => setFormData({...formData, password_confirmation: e.target.value})}
                                        required
                                        className={cn("pr-10", fieldErrors.password ? "border-red-500 focus:ring-red-200" : "")}
                                        autoComplete="new-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-900 rounded-md p-0.5"
                                        aria-label={showConfirmPassword ? "Show confirm password" : "Hide confirm password"}
                                    >
                                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                        <Button className="w-full mt-2" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Daftar Akun'}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="justify-center">
                    <p className="text-sm text-zinc-600">
                        Sudah punya akun? <Link to="/login" className="text-zinc-900 font-semibold hover:underline">Login disini</Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
};

export default Register;