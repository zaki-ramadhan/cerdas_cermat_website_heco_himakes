import React, { useEffect, useRef } from 'react';
import {
    Eye, Trash2, Edit2, Hash, Copy, Inbox, Loader2, AlertCircle, Image, Send, Zap, ZapOff, Filter, RefreshCw as LucideRefreshCw, ClipboardList
} from 'lucide-react';

import { Badge, Tooltip, Button as UIButton } from '@/components/ui';
import { cn, maskEmail, renderMath, sanitizeHtml } from '@/utils/utils';
import { StatusBadge } from '@/components/StatusBadge';

// KOMPONEN TERISOLASI UNTUK MERENDER KONTEN MATEMATIKA
const MathContent = React.memo(({ content, className }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
            const timer = setTimeout(() => renderMath(containerRef.current), 100);
            return () => clearTimeout(timer);
        }
    }, [content]);

    return (
        <div 
            ref={containerRef}
            className={cn("[&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4 !overflow-visible !min-h-0", className)}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
        />
    );
});

const AdminTable = React.memo(({ 
    activeTab, 
    user,
    loading, 
    error,
    loadingText = "Data",
    violationViewMode = 'logs',
    data = [], 
    currentPage, 
    itemsPerPage, 
    isBulkMode = false,
    selectedIds = [],
    onSelect,
    onSelectAll, // Tambahkan prop baru
    onCopy, 
    onDetail, 
    onEdit, 
    onSend,
    onDelete,
    onToggleActive
}) => {
    const [previewMedia, setPreviewMedia] = React.useState(null); // State untuk modal preview bukti

    const safeData = Array.isArray(data) ? data : [];
    const tableRef = useRef(null);

    // Cek apakah semua data di halaman ini sudah terpilih
    const isAllSelected = safeData.length > 0 && safeData.every(item => selectedIds.includes(item.id));

    // Helper untuk membersihkan tag HTML agar tidak bocor di tabel
    const stripHtml = (html) => {
        if (!html) return "-";
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    };

    // Close preview on escape
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') setPreviewMedia(null);
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, []);

    const renderHeaders = () => {
        const noHeader = <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">No</th>;
        const checkHeader = isBulkMode ? (
            <th className="w-14 pl-4 pr-2 py-4 text-center">
                <div className="flex items-center justify-center">
                    <input 
                        type="checkbox" 
                        checked={isAllSelected}
                        onChange={() => onSelectAll(safeData.map(d => d.id), !isAllSelected)}
                        className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer transition-all" 
                    />
                </div>
            </th>
        ) : null;

        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Peserta</th>
                    <th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 min-w-[120px] font-semibold text-zinc-500 text-center">Kode Akses</th>
                    <th className="px-6 py-4 min-w-[150px] font-semibold text-zinc-500 text-center">Status</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                    <th className="px-6 py-4 w-[140px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'admins') {
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Administrator</th>
                    <th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center">Peran</th>
                    <th className="px-6 py-4 w-[140px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'results') {
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-2 py-4 w-12 text-center text-zinc-400 font-semibold">Rank</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Benar/Total</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Durasi</th>
                    <th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">Pelanggaran</th>
                    <th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Selesai</th>
                    <th className="px-6 py-4 w-[100px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'questions') {
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-4 py-4 min-w-[300px] font-semibold text-zinc-500 text-left">Pertanyaan</th>
                    <th className="px-4 py-4 w-[180px] font-semibold text-zinc-500 text-center">Kategori</th>
                    <th className="px-4 py-4 w-[120px] font-semibold text-center text-zinc-500 whitespace-nowrap">Poin</th>
                    <th className="px-4 py-4 w-[140px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'categories') {
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">Nama Kategori</th>
                    <th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">Total Soal</th>
                    <th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">Rata-rata</th>
                    <th className="px-6 py-4 w-[150px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'violations') {
            if (violationViewMode === 'summary') {
                return (
                    <tr className="text-xs">
                        {checkHeader}{noHeader}<th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                        <th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                        <th className="px-4 py-4 w-[150px] font-semibold text-center text-zinc-500">Total Pelanggaran</th>
                        <th className="px-4 py-4 w-[120px] font-semibold text-center text-zinc-500">Status Sesi</th>
                        <th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Waktu Terakhir</th>
                        <th className="px-4 py-4 w-[100px] text-right font-semibold text-zinc-500">Aksi</th>
                    </tr>
                );
            }
            return (
                <tr className="text-xs">
                    {checkHeader}{noHeader}<th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Nama Peserta</th>
                    <th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">Email</th>
                    <th className="px-4 py-4 w-[150px] font-semibold text-zinc-500 text-center">Jenis</th>
                    <th className="px-4 py-4 w-[120px] font-semibold text-zinc-500 text-center">Waktu</th>
                    <th className="px-4 py-4 w-[80px] font-semibold text-center text-zinc-500">Bukti</th>
                    <th className="px-4 py-4 w-[100px] text-right font-semibold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        return (
            <tr className="text-xs">
                {checkHeader}{noHeader}<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">Kode Akses</th>
                <th className="px-6 py-4 w-[120px] font-semibold text-zinc-500 text-center">Durasi</th>
                <th className="px-6 py-4 w-[180px] font-semibold text-zinc-500 text-center">Berakhir Pada</th>
                <th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center group cursor-help">
                    <Tooltip content="Status berdasarkan masa berlaku & kuota penggunaan" side="top">
                        <span className="border-b border-dashed border-zinc-400">Validitas</span>
                    </Tooltip>
                </th>
                <th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">Penggunaan</th>
                <th className="px-6 py-4 w-[120px] text-right font-semibold text-zinc-500">Aksi</th>
            </tr>
        );
    };

    const renderRow = (item, index) => {
        const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
        const isSelected = selectedIds.includes(item.id);
        const uniqueKey = `${item.id}-${index}`;
        const noCell = <td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">{rowNumber}</td>;
        const checkCell = isBulkMode ? (
            <td className="w-14 pl-4 pr-2 py-4 text-center">
                <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer" />
            </td>
        ) : null;

        const handleRowClick = (e) => {
            if (isBulkMode) {
                onSelect(item.id);
            }
        };

        const stopProp = (e) => e.stopPropagation();

        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                    {checkCell}{noCell}<td className="px-6 py-4">
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <p className="font-semibold text-zinc-900 leading-tight text-sm truncate max-w-[180px]">{item.name || "-"}</p>
                                {item.latest_exam_attempt?.status === 'cheated' ? (
                                    <StatusBadge type="violation-indicator" status="cheated" />
                                ) : (
                                    item.latest_exam_attempt?.violations_count > 0 && (
                                        <StatusBadge type="violation-indicator" status="violation" />
                                    )
                                )}
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">
                        {user?.role === 'superadmin' ? item.email : maskEmail(item.email)}
                    </td>
                    <td className="px-6 py-4 text-center">
                        <div className="flex justify-center">
                            {item.latest_exam_attempt?.access_code ? (
                                <button onClick={(e) => { stopProp(e); onCopy?.(item.latest_exam_attempt.access_code.code, 'Kode'); }} className="group relative flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-1 rounded border border-zinc-200 transition-all enabled:cursor-pointer">
                                    {item.latest_exam_attempt.access_code.code}
                                    <div className="w-4 h-4 flex items-center justify-center">
                                        <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                    </div>
                                </button>
                            ) : "-"}
                        </div>
                    </td>
                    <td className="px-6 py-4"><div className="flex justify-center"><StatusBadge type="participants" status={item.latest_exam_attempt?.status} /></div></td>
                    <td className="px-6 py-4 text-center">
                        <span className={cn(
                            "text-xs font-semibold",
                            (item.latest_exam_attempt?.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400"
                        )}>
                            {item.latest_exam_attempt?.violations_count || 0}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-900 font-semibold text-xs text-center">{item.latest_exam_attempt?.score || 0} Poin</td>
                    <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                        {item.latest_exam_attempt?.submitted_at 
                            ? new Date(item.latest_exam_attempt.submitted_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                            : "-"}
                    </td>
                    <td className="px-6 py-4 text-right" onClick={stopProp}>
                        <div className="flex justify-end gap-1.5">
                            <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg enabled:hover:text-zinc-900 enabled:cursor-pointer enabled:active:scale-95"><Eye size={16} /></button>
                            {onDelete && (
                                <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:hover:bg-red-100 enabled:cursor-pointer enabled:active:scale-95"><Trash2 size={16} /></button>
                            )}
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'admins') {
            return (
                <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                    {checkCell}{noCell}
                    <td className="px-6 py-4"><p className="font-semibold text-zinc-900 text-sm">{item.name}</p></td>
                    <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-56">{item.email}</td>
                    <td className="px-6 py-4"><div className="flex justify-center"><StatusBadge type="admins" /></div></td>
                    <td className="px-6 py-4 text-right" onClick={stopProp}>
                        <div className="flex justify-end gap-1.5">
                            {onEdit && <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg enabled:hover:bg-blue-100 enabled:cursor-pointer enabled:active:scale-95"><Edit2 size={16} /></button>}
                            {onDelete && <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:hover:bg-red-100 enabled:cursor-pointer enabled:active:scale-95"><Trash2 size={16} /></button>}
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'results') {
            return (
                <tr key={uniqueKey} onClick={handleRowClick} className={cn("hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-100 transition-colors", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                    {checkCell}{noCell}
                    <td className="px-2 py-4 text-center">
                        {item.rank <= 3 ? (
                            <div className={cn(
                                "w-7 h-7 rounded-full flex items-center justify-center mx-auto text-xs font-semibold shadow-sm",
                                item.rank === 1 ? "bg-amber-100 text-amber-700 border border-amber-200" :
                                item.rank === 2 ? "bg-slate-100 text-slate-600 border border-slate-200" :
                                "bg-orange-50 text-orange-700 border border-orange-100"
                            )}>
                                {item.rank}
                            </div>
                        ) : (
                            <span className="text-xs text-zinc-400 font-semibold">{item.rank}</span>
                        )}
                    </td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                            <p className="font-semibold text-zinc-900 text-sm truncate max-w-48">{item.user?.name || "Anonim"}</p>
                            {item.status === 'cheated' ? (
                                <StatusBadge type="violation-indicator" status="cheated" />
                            ) : (
                                (item.violations_count > 0) && (
                                    <StatusBadge type="violation-indicator" status="violation" />
                                )
                            )}
                        </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">
                        {user?.role === 'superadmin' ? item.user?.email : maskEmail(item.user?.email)}
                    </td>
                    <td className="px-6 py-4 text-center">
                        <span className="text-sm font-semibold text-zinc-900">
                            {item.score}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-600 whitespace-nowrap">
                        {item.correct_count} / {item.total_questions}
                    </td>
                    <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-500">
                        {item.duration_minutes}m
                    </td>
                    <td className="px-6 py-4 text-center">
                        <span className={cn(
                            "text-xs font-semibold",
                            (item.violations_count || 0) > 0 ? "text-red-600" : "text-zinc-400"
                        )}>
                            {item.violations_count || 0}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-500 font-medium">
                        {new Date(item.submitted_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                    </td>
                    <td className="px-6 py-4 text-right" onClick={stopProp}>
                        <div className="flex justify-end gap-1.5">
                            {onDetail && (
                                <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg enabled:hover:text-zinc-900 enabled:cursor-pointer enabled:active:scale-95">
                                    <Eye size={16} />
                                </button>
                            )}
                            {onDelete && (
                                <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:hover:bg-red-100 enabled:cursor-pointer enabled:active:scale-95">
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'violations') {
                        if (violationViewMode === 'summary') {
                            return (
                                <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                                    {checkCell}{noCell}<td className="px-4 py-4">
                                        <div className="flex items-center gap-2">
                                            <p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">{item.name}</p>
                                            {item.status === 'cheated' ? (
                                    <StatusBadge type="violation-indicator" status="cheated" />
                                ) : (
                                    <StatusBadge type="violation-indicator" status="violation" />
                                )}
                            </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-zinc-500 truncate max-w-[200px]">
                            {user?.role === 'superadmin' ? item.email : maskEmail(item.email)}
                        </td>
                        <td className="px-4 py-4 text-center">
                            <span className={cn(
                                "font-semibold text-sm",
                                item.violations_count >= 5 ? "text-red-600 font-bold" : "text-zinc-900"
                            )}>
                                {item.violations_count}
                            </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                            <div className="flex justify-center"><StatusBadge type="participants" status={item.status} /></div>
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-zinc-500">
                            {new Date(item.last_violation).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) || "-"}
                        </td>
                        <td className="px-4 py-4 text-right" onClick={stopProp}>
                            <div className="flex justify-end gap-1.5">
                                {onDetail && <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg enabled:hover:text-zinc-900 enabled:cursor-pointer enabled:active:scale-95"><Eye size={16} /></button>}
                                {onDelete && <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:hover:bg-red-100 enabled:cursor-pointer enabled:active:scale-95" title="Reset Pelanggaran"><Trash2 size={16} /></button>}
                            </div>
                        </td>
                    </tr>
                );
            }
            return (
                <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                    {checkCell}{noCell}<td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                            <p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">{item.name}</p>
                            {item.status === 'cheated' ? (
                                <StatusBadge type="violation-indicator" status="cheated" />
                            ) : (
                                <StatusBadge type="violation-indicator" status="violation" />
                            )}
                        </div>
                    </td><td className="px-4 py-4 text-sm text-zinc-500 truncate max-w-[200px]">
                        {user?.role === 'superadmin' ? item.email : maskEmail(item.email)}
                    </td><td className="px-4 py-4"><div className="flex justify-center"><StatusBadge type="violations" status={item.event_type} /></div></td><td className="px-4 py-4 text-xs text-zinc-500 text-center">{new Date(item.created_at).toLocaleTimeString()}</td>
                    <td className="px-4 py-4 text-center">
                        {item.media_url ? (
                            <button onClick={(e) => { e.stopPropagation(); setPreviewMedia({ url: item.media_url, type: item.media_type }); }} className="flex items-center justify-center w-full group enabled:cursor-pointer">
                                <div className="p-1.5 bg-blue-50 enabled:hover:bg-blue-100 border border-blue-200 rounded-md transition-colors text-blue-600">
                                    <Image size={16} />
                                </div>
                            </button>
                        ) : (
                            <span className="text-zinc-300">-</span>
                        )}
                    </td>
                    <td className="px-4 py-4 text-right" onClick={stopProp}>
                        <div className="flex justify-end gap-1.5">
                            {onDetail && <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg enabled:cursor-pointer enabled:active:scale-95"><Eye size={16} /></button>}
                            {onDelete && <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:cursor-pointer enabled:active:scale-95"><Trash2 size={16} /></button>}
                        </div>
                    </td>
                </tr>
            );
        }

        return (
            <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                {checkCell}
                {noCell}
                <td className="px-6 py-4 text-sm">
                    {activeTab === 'access-codes' ? (
                        <div className="flex items-center gap-2">
                            <button onClick={(e) => { e.stopPropagation(); onCopy(item.code, 'Kode Akses'); }} className="group flex items-center gap-2 font-mono text-sm font-semibold text-zinc-700 transition-colors text-left enabled:cursor-pointer">
                                {item.code}
                                <div className="w-4 h-4 flex items-center justify-center">
                                    <ClipboardList size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                                </div>
                            </button>
                            {item.is_active && (
                                <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[9px] px-1.5 py-0 h-4 font-semibold tracking-wide flex items-center gap-1 shrink-0">
                                    <Zap size={8} fill="currentColor" /> AUTO-SEND
                                </Badge>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            {activeTab === 'questions' && item.image_url && <img src={item.image_url} className="w-8 h-8 rounded border object-cover" alt="Q" />}
                            <div className={cn("text-zinc-900 text-sm max-w-[400px] line-clamp-2", activeTab === 'categories' ? "font-semibold" : "font-semibold")}>
                                {activeTab === 'categories' ? item.name : (
                                    <MathContent content={item.question_text} />
                                )}
                            </div>
                        </div>
                    )}
                </td>
                {activeTab === 'access-codes' && (
                    <td className="px-6 py-4 text-center">
                        <span className="text-xs font-semibold text-zinc-600">{item.duration} Menit</span>
                    </td>
                )}
                {activeTab === 'access-codes' && (
                    <td className="px-6 py-4 text-center text-xs text-zinc-500 font-medium">
                        {item.expires_at ? new Date(item.expires_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Selamanya'}
                    </td>
                )}
                {activeTab !== 'categories' && (
                    <td className="px-6 py-4">
                        <div className="flex justify-center">
                            <StatusBadge 
                                type={activeTab} 
                                category={item.category?.name} 
                                usage={item.usage_count} 
                                limit={item.usage_limit} 
                                isActive={item.is_active ?? true}
                                expiresAt={item.expires_at}
                            />
                        </div>
                    </td>
                )}
                <td className="px-6 py-4 text-center font-semibold text-xs text-zinc-900">
                    {activeTab === 'categories' ? `${item.questions_count} Soal` : (activeTab === 'access-codes' ? `${item.usage_count}/${item.usage_limit || '∞'}` : `${item.points} Poin`)}
                </td>
                {activeTab === 'categories' && <td className="px-6 py-4 text-center font-semibold text-zinc-600">{Number(item.avg_score || 0).toFixed(1)}</td>}
                <td className="px-6 py-4 text-right" onClick={stopProp}>
                    <div className="flex justify-end gap-1.5">
                        {activeTab === 'access-codes' && (
                            <>
                                <Tooltip content={item.is_active ? "Nonaktifkan Auto-Send" : "Aktifkan Auto-Send (Kirim otomatis saat peserta verifikasi)"} side="bottom">
                                    <button 
                                        onClick={() => onToggleActive(item.id)} 
                                        className={cn(
                                            "p-2 border rounded-lg enabled:cursor-pointer enabled:active:scale-95",
                                            item.is_active 
                                                ? "bg-amber-500 border-amber-600 text-white shadow-sm" 
                                                : "bg-white border-zinc-200 text-zinc-400"
                                        )} 
                                    >
                                        {item.is_active ? <Zap size={16} fill="currentColor" /> : <Zap size={16} />}
                                    </button>
                                </Tooltip>
                                <Tooltip content="Kirim Kode ke Peserta Manual" side="bottom">
                                    <button onClick={() => onSend?.(item)} className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg enabled:cursor-pointer enabled:active:scale-95 enabled:hover:bg-emerald-100">
                                        <Send size={16} />
                                    </button>
                                </Tooltip>
                            </>
                        )}
                        {activeTab !== 'access-codes' && onDetail && <button onClick={() => onDetail?.(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg enabled:hover:text-zinc-900 enabled:cursor-pointer enabled:active:scale-95"><Eye size={16} /></button>}
                        {onEdit && <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg enabled:cursor-pointer enabled:active:scale-95"><Edit2 size={16} /></button>}
                        {onDelete && <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg enabled:hover:bg-red-100 enabled:cursor-pointer enabled:active:scale-95"><Trash2 size={16} /></button>}
                    </div>
                </td>
            </tr>
        );
    };

    // --- RENDER STATES OUTSIDE TABLE FOR BETTER MOBILE UI ---
    
    if (loading && safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-24 text-center">
                <div className="flex flex-col items-center gap-4 text-blue-600 animate-pulse">
                    <Loader2 size={32} className="animate-spin" />
                    <p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">
                        Memuat data {loadingText}...
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-16 md:p-24 text-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-2 border border-red-100 shadow-sm">
                        <AlertCircle size={32} className="text-red-500" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-zinc-900 font-bold text-lg">Gagal Memuat Data</h3>
                        <p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
                            Terjadi kendala saat menghubungi server atau koneksi internet Anda terganggu.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (safeData.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-16 md:p-24 text-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-2 border border-zinc-100 shadow-sm">
                        <Filter size={32} className="text-zinc-300" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-zinc-900 font-bold text-lg">Data Tidak Ditemukan</h3>
                        <p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
                            Tidak ada data yang cocok dengan filter atau kata kunci pencarian Anda saat ini.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // --- RENDER TABLE ONLY IF DATA EXISTS ---

    return (
        <>
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="w-full custom-scrollbar-x">
                    <table className="w-full text-left border-collapse min-w-[800px] md:min-w-full">
                        <thead className="border-b border-zinc-200">
                            {renderHeaders()}
                        </thead>
                        <tbody ref={tableRef} className="text-sm divide-y divide-zinc-100">
                            {safeData.map((item, idx) => item ? renderRow(item, idx) : null)}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FULLSCREEN MEDIA PREVIEW MODAL */}
            {previewMedia && (
                <div className="fixed top-0 left-0 w-screen h-screen z-[150] flex items-center justify-center bg-zinc-950/95 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setPreviewMedia(null)}>
                    <div className="relative max-w-5xl max-h-[90vh] flex flex-col items-center gap-4" onClick={e => e.stopPropagation()}>
                        <button 
                            onClick={() => setPreviewMedia(null)} 
                            className="absolute -top-12 right-0 text-white/70 hover:text-white transition-colors"
                        >
                            <Trash2 className="hidden" /> {/* Dummy to keep import valid */}
                            <span className="text-sm font-medium flex items-center gap-2"><span className="px-2 py-0.5 border border-white/30 rounded text-xs">ESC</span> Tutup</span>
                        </button>
                        
                        {previewMedia.type === 'video' ? (
                            <video src={previewMedia.url} controls autoPlay className="max-w-full max-h-[85vh] rounded-lg shadow-2xl border border-white/10 bg-zinc-950" />
                        ) : (
                            <img src={previewMedia.url} alt="Bukti Pelanggaran" className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl border border-white/10" />
                        )}
                        
                        <div className="text-white/60 text-xs font-mono">
                            Klik di luar gambar untuk menutup
                        </div>
                    </div>
                </div>
            )}
        </>
    );
});

export default AdminTable;