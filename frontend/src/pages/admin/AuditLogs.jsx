import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router';
import { RefreshCw, Search, ShieldCheck, Inbox, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { Button, Tooltip } from '@/components/ui';
import AdminTable from '@/components/admin/AdminTable';
import Pagination from '@/components/admin/Pagination';

const AuditLogs = () => {
    const { askConfirmation } = useOutletContext();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);
    const [totalItems, setTotalItems] = useState(0);

    const fetchData = useCallback(async (isManual = false) => {
        setLoading(true);
        setIsError(false);
        try {
            const res = await api.get(`/admin/audit-logs?page=${currentPage}&per_page=${itemsPerPage}&search=${searchTerm}`);
            setData(res.data.data);
            setTotalItems(res.data.total);
            if (isManual === true) toast.success('Log aktivitas diperbarui');
        } catch (err) { 
            setIsError(true); 
            toast.error('Gagal memuat log aktivitas'); 
        } finally { 
            setLoading(false); 
        }
    }, [currentPage, itemsPerPage, searchTerm]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Audit Log Aktivitas</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Rekaman jejak digital aksi administrator</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content="Refresh Data" side="bottom">
                        <Button variant="secondary" onClick={() => fetchData(true)} className="h-10 w-10 p-0 bg-white border border-zinc-200 hover:bg-zinc-50 shadow-sm active:scale-95"><RefreshCw size={18} className={loading ? "animate-spin" : ""} /></Button>
                    </Tooltip>
                </div>
            </div>

            <div className="space-y-6 pt-2">
                <div className="flex justify-end">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input type="text" placeholder="Cari aksi, target, atau user..." className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                <div className="border border-zinc-200 rounded-xl bg-white shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-[800px]">
                            <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-[10px] font-black uppercase tracking-wider">
                                <tr className="text-xs">
                                    <th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">Waktu</th>
                                    <th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">Admin</th>
                                    <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-left">Aksi</th>
                                    <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-left">Target</th>
                                    <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Detail</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm divide-y divide-zinc-100">
                                {loading ? (
                                    <tr><td colSpan="5" className="p-20 text-center"><div className="flex flex-col items-center gap-3 text-blue-600"><Loader2 size={32} className="animate-spin" /><p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">Memuat log...</p></div></td></tr>
                                ) : data.length === 0 ? (
                                    <tr><td colSpan="5" className="p-20 text-center"><div className="flex flex-col items-center gap-3 text-zinc-300"><Inbox size={32} /><p className="text-zinc-400 font-bold">Tidak ada aktivitas terekam</p></div></td></tr>
                                ) : data.map((log) => (
                                    <tr key={log.id} className="hover:bg-zinc-50/50 transition-colors text-zinc-700">
                                        <td className="px-6 py-4 text-xs font-mono text-zinc-500">{new Date(log.created_at).toLocaleString()}</td>
                                        <td className="px-6 py-4 font-bold text-sm text-zinc-900">{log.user?.name || 'Unknown'}</td>
                                        <td className="px-6 py-4">
                                            <span className={cn(
                                                "px-2 py-1 rounded text-[10px] font-black uppercase tracking-wide",
                                                log.action.includes('DELETE') ? "bg-red-100 text-red-700" :
                                                log.action.includes('CREATE') ? "bg-green-100 text-green-700" :
                                                "bg-blue-100 text-blue-700"
                                            )}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-zinc-600 uppercase">{log.target}</td>
                                        <td className="px-6 py-4 text-sm text-zinc-600 truncate max-w-xs" title={log.details}>{log.details}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={itemsPerPage}
                    setItemsPerPage={setItemsPerPage}
                    setCurrentPage={setCurrentPage}
                    totalItems={totalItems}
                />
            </div>
        </div>
    );
};

export default AuditLogs;
