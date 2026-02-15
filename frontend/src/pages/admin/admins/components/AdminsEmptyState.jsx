import React from "react";
import { UserCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui";

const AdminsEmptyState = ({ dataLength, loading, isInitialized, debouncedSearch, onAdd }) => {
    if (dataLength === 0 && !loading && isInitialized && debouncedSearch === "") {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-20 text-center">
                <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100 shadow-sm">
                    <UserCheck size={32} className="text-zinc-300" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">Belum Ada Admin</h3>
                <p className="text-sm text-zinc-500 max-w-xs mx-auto mt-2 mb-6 leading-relaxed">
                    Tambahkan administrator baru untuk membantu manajemen sistem ujian.
                </p>
                <Button onClick={onAdd} className="bg-zinc-900 text-white px-6">
                    <Plus size={18} className="mr-2" /> Tambah Admin Pertama
                </Button>
            </div>
        );
    }
    return null;
};

export default AdminsEmptyState;
