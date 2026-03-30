import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";

const ViolationsHeader = ({ loading, onRefresh, onExport, hasData = true }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
                    Daftar Pelanggaran
                </h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">
                    Monitoring aktivitas mencurigakan peserta
                </p>
            </div>
            <HeaderActions>
                <HeaderActions.Refresh 
                    loading={loading}
                    onClick={onRefresh}
                />
                <HeaderActions.Export 
                    onClick={onExport}
                    loading={loading}
                    disabled={!hasData}
                    tooltip={!hasData ? "Tidak ada data untuk diekspor" : "Ekspor Data Pelanggaran ke Excel"}
                />
            </HeaderActions>
        </div>
    );
};

export default ViolationsHeader;
