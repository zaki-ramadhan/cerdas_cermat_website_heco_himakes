import React from "react";
import { Zap } from "lucide-react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminNote from "@/components/admin/AdminNote";

const AccessCodesHeader = ({ loading, onRefresh, onAdd }) => {
    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
                        Kode Akses
                    </h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">
                        Manajemen token & pengaturan kode otomatis
                    </p>
                </div>
                <HeaderActions>
                    <HeaderActions.Refresh 
                        loading={loading}
                        onClick={onRefresh}
                    />
                    <HeaderActions.Add 
                        label="Tambah Kode"
                        onClick={onAdd}
                        loading={loading}
                    />
                </HeaderActions>
            </div>

            <AdminNote
                title="Panduan Kode Akses & Auto-Send"
                variant="blue"
                badge="Info"
            >
                <div className="space-y-3">
                    <p>
                        Hanya <span className="text-blue-900 font-bold">satu kode akses</span> yang dapat aktif (ikon <Zap size={10} className="inline text-amber-500 fill-amber-500" />) dalam satu waktu. Kode aktif akan otomatis dikirimkan ke email setiap pendaftar baru atau saat peserta login pertama kali.
                    </p>
                    
                    <div className="pt-2 border-t border-blue-100">
                        <p className="text-[10px] font-bold text-blue-900/60 uppercase tracking-widest mb-2">Keterangan Status Validitas:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                <span><span className="font-bold text-zinc-800">Siap Pakai:</span> Kode aktif dan siap digunakan peserta.</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-zinc-400"></span>
                                <span><span className="font-bold text-zinc-800">Dinonaktifkan:</span> Kode dimatikan manual oleh admin.</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                <span><span className="font-bold text-zinc-800">Kadaluarsa:</span> Masa berlaku kode sudah habis.</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                <span><span className="font-bold text-zinc-800">Kuota Penuh:</span> Batas penggunaan sudah tercapai.</span>
                            </div>
                        </div>
                    </div>
                </div>
            </AdminNote>
        </div>
    );
};

export default AccessCodesHeader;
