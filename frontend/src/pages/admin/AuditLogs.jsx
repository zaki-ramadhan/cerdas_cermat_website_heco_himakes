import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOutletContext, useLocation } from 'react-router';
import { RefreshCw, Search, ShieldCheck, Inbox, Loader2, ChevronDown, Check, SortAsc, HelpCircle, X } from 'lucide-react';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { cn } from '@/utils/utils';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { Button, Tooltip } from '@/components/ui';
import AdminTable from '@/components/admin/AdminTable';
import Pagination from '@/components/admin/Pagination';

const AuditLogs = () => {
    const { askConfirmation } = useOutletContext();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 20);
    const [totalItems, setTotalItems] = useState(0);
    const [isInitialized, setIsInitialized] = useState(false);
    const isFetching = useRef(false);

    const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortRef = useRef(null);
    const location = useLocation();

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchData = useCallback(async (isManual = false, isAuto = false) => {
        if (isFetching.current) return;
        isFetching.current = true;

        const toastId = "audit-logs-fetch";
        // Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
        if (isManual || (!isInitialized && !isAuto)) {
            toast.loading(
                <div className="text-left text-sm font-medium">
                    {isManual ? "Memperbarui log aktivitas..." : "Sedang memuat data halaman..."}
                </div>, 
                { toastId }
            );
        }

        if (isManual === true) setLoading(true);
        setIsError(false);
        try {
            const sortDir = sortConfig.direction;
            const sortKey = sortConfig.key;
            
            const res = await api.get(`/admin/audit-logs?page=${currentPage}&per_page=${itemsPerPage}&search=${debouncedSearch}&sort_key=${sortKey}&sort_dir=${sortDir}`);
            setData(res.data.data);
            setTotalItems(res.data.total);
            
            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, { 
                    render: <div className="text-left text-sm font-medium">{isManual ? "Log aktivitas diperbarui." : "Data halaman berhasil dimuat."}</div>, 
                    type: "success", 
                    isLoading: false, 
                    autoClose: 2000 
                });
            }
            setIsInitialized(true);
        } catch (err) { 
            setIsError(true); 
            const errorMsg = "Gagal memuat log aktivitas.";
            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, { render: <div className="text-left text-sm font-medium">{errorMsg}</div>, type: "error", isLoading: false, autoClose: 3000 });
            } else {
                toast.error(<div className="text-left text-sm font-medium">{errorMsg}</div>, { toastId }); 
            }
        } finally { 
            setLoading(false); 
            isFetching.current = false;
        }
    }, [currentPage, itemsPerPage, debouncedSearch, sortConfig, isInitialized]);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false, true));

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const sortOptions = [
        { value: 'created_at', label: 'Terbaru', dir: 'desc' },
        { value: 'created_at', label: 'Terlama', dir: 'asc' },
        { value: 'user_name', label: 'Admin A-Z', dir: 'asc' },
        { value: 'user_name', label: 'Admin Z-A', dir: 'desc' },
        { value: 'action', label: 'Aksi A-Z', dir: 'asc' },
        { value: 'action', label: 'Aksi Z-A', dir: 'desc' },
        { value: 'target', label: 'Target A-Z', dir: 'asc' },
        { value: 'target', label: 'Target Z-A', dir: 'desc' },
    ];

    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

    // Helper Translasi Istilah Teknis
    const translateAction = (action) => {
        const map = {
            'CREATE': 'Menambah',
            'UPDATE': 'Mengubah',
            'DELETE': 'Menghapus',
            'LOGIN': 'Masuk Akun',
            'LOGOUT': 'Keluar Akun',
            'RESET': 'Mereset Data',
            'SEND': 'Mengirim',
            'EXPORT': 'Ekspor Data',
            'TOGGLE': 'Ubah Status'
        };
        return map[action] || action;
    };

    const translateTarget = (target) => {
        const map = {
            'Category': 'Kategori',
            'Question': 'Soal',
            'AccessCode': 'Kode Akses',
            'Participant': 'Peserta',
            'Admin': 'Admin',
            'Settings': 'Pengaturan',
            'ExamResults': 'Hasil Ujian',
            'Violation': 'Pelanggaran'
        };
        return map[target] || target;
    };

    // Initialize from URL params
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const searchParam = params.get('search');
        if (searchParam) {
            setSearchTerm(searchParam);
        }
    }, [location.search]);

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Audit Log Aktivitas</h1>
                    <p className="text-sm text-zinc-500 mt-1 font-medium">Rekaman jejak digital aksi administrator</p>
                </div>
                <div className="flex items-center gap-3">
                    <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading}>
                        <button 
                            onClick={toggleAutoRefresh} 
                            disabled={loading}
                            className={cn(
                                "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait", 
                                isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
                                !loading && "enabled:cursor-pointer"
                            )}
                        >
                            {isAutoRefresh ? (
                                <>
                                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                                    <span className="whitespace-nowrap">LIVE ({countdown}s)</span>
                                </>
                            ) : (
                                <span className="whitespace-nowrap">WATCH LIVE</span>
                            )}
                        </button>
                    </Tooltip>
                    <Tooltip content="Refresh Data" side="bottom" disabled={loading}>
                        <Button 
                            variant="secondary" 
                            onClick={() => fetchData(true)} 
                            disabled={loading} 
                            className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait"
                        >
                            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </Tooltip>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-row flex-wrap justify-start items-center gap-2 sm:gap-3">
                    <div ref={sortRef} className="relative w-fit">
                        <button onClick={() => setIsSortOpen(!isSortOpen)} className={cn("flex items-center justify-between gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95", isSortOpen ? "border-zinc-400 text-zinc-900" : "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300")}>
                            <div className="flex items-center gap-2"><SortAsc size={16} /><span className="whitespace-nowrap">{sortOptions.find(o => o.value === sortConfig.key && o.dir === sortConfig.direction)?.label || 'Sortir'}</span></div><ChevronDown size={14} className={cn("transition-transform", isSortOpen && "rotate-180")} />
                        </button>
                        {isSortOpen && (
                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {sortOptions.map((opt) => (
                                    <button 
                                        key={`${opt.value}-${opt.dir}`} 
                                        onClick={() => { setSortConfig({ key: opt.value, direction: opt.dir }); setIsSortOpen(false); }} 
                                        className={cn("w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between", sortConfig.key === opt.value && sortConfig.direction === opt.dir ? "text-blue-600 bg-blue-50/50" : "text-zinc-700")}
                                    >
                                        {opt.label}{sortConfig.key === opt.value && sortConfig.direction === opt.dir && <Check size={14} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Cari aksi, target, atau admin..." 
                            className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors disabled:cursor-wait" 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            disabled={loading}
                        />
                        {searchTerm && (
                            <button 
                                onClick={() => setSearchTerm('')} 
                                disabled={loading}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-zinc-100 rounded-full text-zinc-500 enabled:hover:bg-zinc-200 transition-all enabled:cursor-pointer disabled:cursor-wait"
                            >
                                {loading ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
                            </button>
                        )}
                    </div>
                </div>

                <div className="border border-zinc-200 rounded-xl bg-white shadow-sm overflow-hidden">
                    <div className="w-full custom-scrollbar-x">
                        <table className="w-full text-left min-w-[800px]">
                            <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-xs font-bold tracking-wider">
                                <tr className="text-xs">
                                    <th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">Waktu</th>
                                    <th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">Admin</th>
                                    <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                            Aksi
                                            <Tooltip content="Jenis tindakan yang dilakukan oleh administrator" side="top">
                                                <HelpCircle size={12} className="text-zinc-400 cursor-help" />
                                            </Tooltip>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                            Target
                                            <Tooltip content="Data atau modul sistem yang dipengaruhi oleh aksi tersebut" side="top">
                                                <HelpCircle size={12} className="text-zinc-400 cursor-help" />
                                            </Tooltip>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Detail</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm divide-y divide-zinc-100">
                                {loading && data.length === 0 ? (
                                    <tr><td colSpan="5" className="p-20 text-center"><div className="flex flex-col items-center gap-3 text-blue-600 animate-pulse"><Loader2 size={32} className="animate-spin" /><p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">Memuat log...</p></div></td></tr>
                                ) : data.length > 0 ? data.map((log) => (
                                    <tr key={log.id} className="hover:bg-zinc-50/50 transition-colors text-zinc-700">
                                        <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                                            {new Date(log.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                        </td>
                                        <td className="px-6 py-4 font-bold text-sm text-zinc-900">{log.user?.name || 'Unknown'}</td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={cn(
                                                "inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                                                log.action.includes('DELETE') ? "bg-red-50 text-red-700 border-red-100" :
                                                log.action.includes('CREATE') ? "bg-green-50 text-green-700 border-green-100" :
                                                "bg-blue-50 text-blue-700 border-blue-100"
                                            )}>
                                                {translateAction(log.action)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="bg-zinc-100 text-zinc-600 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide">
                                                {translateTarget(log.target)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-zinc-600 truncate max-w-xs" title={log.details}>{log.details}</td>
                                    </tr>
                                )) : searchTerm ? (
                                    <tr>
                                        <td colSpan="5" className="p-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mb-1">
                                                    <Search size={24} className="text-zinc-300" />
                                                </div>
                                                <p className="text-zinc-900 font-bold text-sm">Pencarian Tidak Ditemukan</p>
                                                <p className="text-zinc-500 text-xs">Tidak ada log yang cocok dengan kata kunci "{searchTerm}".</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : null}
                            </tbody>
                        </table>
                    </div>
                </div>

                {!loading && data.length === 0 && !searchTerm && (
                    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-20 text-center">
                        <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100 shadow-sm">
                            <Inbox size={32} className="text-zinc-300" />
                        </div>
                        <h3 className="text-lg font-bold text-zinc-900">Belum Ada Aktivitas</h3>
                        <p className="text-sm text-zinc-500 max-w-xs mx-auto mt-2 leading-relaxed">
                            Setiap tindakan yang dilakukan administrator akan tercatat di sini secara otomatis.
                        </p>
                    </div>
                )}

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
