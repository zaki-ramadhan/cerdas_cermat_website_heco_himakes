import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import { User, Lock, Mail, Save, ShieldCheck, RefreshCw, LogOut } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardContent, CardFooter, Button, Input, Label } from '@/components/ui';
import { FormField } from '@/components/FormField';
import HeaderActions from '@/components/admin/HeaderActions';

const Profile = () => {
    const { user, checkAuth, logout } = useAuth();
    const { askConfirmation } = useOutletContext();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        current_password: '',
        new_password: '',
        new_password_confirmation: ''
    });
    const [errors, setErrors] = useState({});

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});

        try {
            const res = await api.post('/me/update', formData);
            toast.success(res.data.message);

            setFormData(prev => ({
                ...prev,
                current_password: '',
                new_password: '',
                new_password_confirmation: ''
            }));

            await checkAuth();
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || {});
                if (err.response.data.message) {
                    toast.error(err.response.data.message);
                }
            } else {
                toast.error("Gagal memperbarui profil.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/login');
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-4 md:py-8 px-4 md:px-0 space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Profil Saya</h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">Kelola informasi akun dan keamanan password Anda</p>
            </div>

            <Card className="border-zinc-200 overflow-hidden shadow-sm">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><User size={20} /></div>
                    <div>
                        <h2 className="text-sm sm:text-base font-bold text-zinc-900 capitalize">Informasi Dasar</h2>
                        <p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">Identitas Utama Akun Administrator</p>
                    </div>
                </CardHeader>
                <form onSubmit={handleUpdateProfile}>
                    <CardContent className="p-6 space-y-6">
                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="email" className="text-zinc-500">Alamat Email (Tidak dapat diubah)</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                                    <Input
                                        id="email"
                                        value={user?.email || ''}
                                        disabled
                                        className="pl-10 bg-zinc-50 border-zinc-200 text-zinc-500 cursor-not-allowed font-medium"
                                    />
                                </div>
                            </div>

                            <FormField
                                label="Nama Lengkap"
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                error={errors.name}
                                required
                            />
                        </div>

                        <div className="pt-6 border-t border-zinc-100 space-y-6">
                            <div>
                                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                                    <Lock size={16} className="text-zinc-400" />
                                    Ubah Password
                                </h3>
                                <p className="text-xs text-zinc-500 mt-1">Kosongkan jika tidak ingin mengubah password</p>
                            </div>

                            <div className="space-y-4">
                                <FormField
                                    label="Password Saat Ini"
                                    type="password"
                                    placeholder="Wajib diisi untuk mengubah password"
                                    value={formData.current_password}
                                    onChange={(e) => setFormData({...formData, current_password: e.target.value})}
                                    error={errors.current_password}
                                />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField
                                        label="Password Baru"
                                        type="password"
                                        placeholder="Minimal 8 karakter"
                                        value={formData.new_password}
                                        onChange={(e) => setFormData({...formData, new_password: e.target.value})}
                                        error={errors.new_password}
                                        minLength={8}
                                    />
                                    <FormField
                                        label="Konfirmasi Password Baru"
                                        type="password"
                                        placeholder="Ulangi password baru"
                                        value={formData.new_password_confirmation}
                                        onChange={(e) => setFormData({...formData, new_password_confirmation: e.target.value})}
                                        minLength={8}
                                    />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="bg-zinc-50/30 p-6 border-t border-zinc-100 flex justify-end gap-3">
                        <Button
                            type="submit"
                            disabled={loading}
                            className="h-11 pl-3 pr-5 bg-zinc-950 text-white rounded-lg font-semibold enabled:hover:bg-zinc-900 shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-wait min-w-[160px]"
                        >
                            {loading ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
                            Simpan Perubahan
                        </Button>
                    </CardFooter>
                </form>
            </Card>

            <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 flex gap-4">
                <div className="p-2 bg-amber-100 rounded-lg text-amber-600 shrink-0 h-fit">
                    <ShieldCheck size={20} />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-amber-900">Keamanan Akun</h4>
                    <p className="text-xs text-amber-700 leading-relaxed mt-1">
                        Gunakan password yang kuat dan unik. Kami menyarankan untuk mengganti password secara berkala untuk menjaga keamanan akses dashboard panitia.
                    </p>
                </div>
            </div>

            <Card className="border-zinc-200 overflow-hidden shadow-sm">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3">
                    <div className="p-2 bg-red-100 text-red-600 rounded-lg"><LogOut size={20} /></div>
                    <div>
                        <h2 className="text-sm sm:text-base font-bold text-zinc-900 capitalize">Keluar dari Sesi</h2>
                        <p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">Gunakan opsi ini jika tombol keluar di sidebar tidak terlihat</p>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <p className="text-sm text-zinc-600 leading-relaxed">
                        Akhiri sesi admin saat ini dan kembali ke halaman masuk.
                    </p>
                </CardContent>
                <CardFooter className="bg-zinc-50/30 p-6 border-t border-zinc-100 flex justify-end">
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={loggingOut}
                        className="h-11 px-5 rounded-lg font-semibold min-w-[160px]"
                        onClick={() => askConfirmation(handleLogout, {
                            title: "Konfirmasi Keluar",
                            message: "Apakah Anda yakin ingin mengakhiri sesi ini?",
                            type: "danger",
                            confirmText: "Ya, Keluar Sesi",
                        })}
                    >
                        {loggingOut ? <RefreshCw size={18} className="animate-spin mr-2" /> : <LogOut size={18} className="mr-2" />}
                        Keluar
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
};

export default Profile;
