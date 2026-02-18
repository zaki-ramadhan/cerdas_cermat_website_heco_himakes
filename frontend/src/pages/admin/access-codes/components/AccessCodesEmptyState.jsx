import React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui";
import StateDisplay from "@/components/admin/StateDisplay";

const AccessCodesEmptyState = ({ loading, isInitialized, debouncedSearch, filterStatus, dataLength, onAdd }) => {
    if (dataLength === 0 && !loading && isInitialized && debouncedSearch === "" && filterStatus === "all") {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <StateDisplay 
                    type="error"
                    title="Kode Akses Belum Tersedia"
                    description="Sistem belum memiliki kode akses aktif. Peserta tidak akan bisa mengikuti ujian tanpa kode ini."
                    action={
                        <Button
                            variant="primary"
                            onClick={onAdd}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold h-11 px-6 rounded-xl shadow-md active:scale-[0.98] transition-all"
                        >
                            <Plus size={18} className="mr-2" />
                            Buat Kode Akses Pertama
                        </Button>
                    }
                />
            </div>
        );
    }
    return null;
};

export default AccessCodesEmptyState;
