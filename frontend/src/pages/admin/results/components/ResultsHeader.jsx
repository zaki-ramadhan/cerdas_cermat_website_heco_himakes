import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";

const ResultsHeader = ({ loading, onRefresh, onExport, onSendResults, hasActiveTask, hasData = true }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Hasil Ujian</h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">Rekapitulasi nilai dan performa peserta ujian</p>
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
                    tooltip={!hasData ? "Tidak ada data untuk diekspor" : "Ekspor Hasil Ujian ke Excel"}
                />
                <HeaderActions.Send 
                    onClick={onSendResults}
                    loading={loading}
                    disabled={hasActiveTask || !hasData}
                    tooltip={!hasData ? "Tidak ada data peserta" : (hasActiveTask ? "Proses pengiriman sedang berjalan" : "Kirim Hasil ke Email Peserta")}
                />
            </HeaderActions>
        </div>
    );
};

export default ResultsHeader;
