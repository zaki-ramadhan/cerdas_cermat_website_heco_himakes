import {
    Eye, Trash2, Edit2, Hash, Copy, Inbox, Loader2, AlertCircle, Image
} from 'lucide-react';
import { Badge } from '../ui';
import { cn } from '../../utils/utils';
import { StatusBadge } from '../StatusBadge';

const AdminTable = ({ 
    activeTab, 
    loading, 
    error,
    violationViewMode = 'logs',
    data = [], 
    currentPage, 
    itemsPerPage, 
    isBulkMode = false,
    selectedIds = [],
    onSelect,
    onCopy, 
    onDetail, 
    onEdit, 
    onDelete 
}) => {
    const safeData = Array.isArray(data) ? data : [];

    const renderHeaders = () => {
        const noHeader = <th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold">No</th>;
        const checkHeader = (isBulkMode && (activeTab === 'participants' || activeTab === 'dashboard')) ? <th className="w-10 px-2 py-4 text-center font-bold text-zinc-400 text-[10px] uppercase">Pilih</th> : null;

        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr className="text-xs">
                    {checkHeader}
                    {noHeader}
                    <th className="px-6 py-4 min-w-[200px] font-bold text-zinc-500 text-left">Peserta</th>
                    <th className="px-6 py-4 min-w-[200px] font-bold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 min-w-[120px] font-bold text-zinc-500 text-left">Kode</th>
                    <th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">Status</th>
                    <th className="px-6 py-4 w-[120px] font-bold text-center text-zinc-500">Skor</th>
                    <th className="px-6 py-4 w-[140px] text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'admins') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 min-w-[200px] font-bold text-zinc-500 text-left">Administrator</th>
                    <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-left">Peran</th>
                    <th className="px-6 py-4 w-[140px] text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'questions') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-4 py-4 min-w-[300px] font-bold text-zinc-500 text-left">Pertanyaan</th>
                    <th className="px-4 py-4 w-[180px] font-bold text-zinc-500 text-left">Kategori</th>
                    <th className="px-4 py-4 w-[120px] font-bold text-center text-zinc-500 whitespace-nowrap">Poin</th>
                    <th className="px-4 py-4 w-[140px] text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'categories') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">Nama Kategori</th>
                    <th className="px-6 py-4 w-[150px] font-bold text-center text-zinc-500">Total Soal</th>
                    <th className="px-6 py-4 w-[150px] font-bold text-center text-zinc-500">Rerata</th>
                    <th className="px-6 py-4 w-[150px] text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        if (activeTab === 'violations') {
            return (
                <tr className="text-xs">
                    {noHeader}
                    <th className="px-6 py-4 min-w-[180px] font-bold text-zinc-500 text-left whitespace-nowrap">Nama Peserta</th>
                    <th className="px-6 py-4 min-w-[200px] font-bold text-zinc-500 text-left">Email</th>
                    <th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">Jenis</th>
                    <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-left">Waktu</th>
                    <th className="px-6 py-4 w-[100px] font-bold text-center text-zinc-500">Bukti</th>
                    <th className="px-6 py-4 w-[120px] text-right font-bold text-zinc-500">Aksi</th>
                </tr>
            );
        }
        return (
            <tr className="text-xs">
                {noHeader}
                <th className="px-6 py-4 min-w-[180px] font-bold text-zinc-500 text-left">Kode Akses</th>
                <th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-left">Durasi</th>
                <th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-left">Status</th>
                <th className="px-6 py-4 w-[120px] font-bold text-center text-zinc-500">Penggunaan</th>
                <th className="px-6 py-4 w-[120px] text-right font-bold text-zinc-500">Aksi</th>
            </tr>
        );
    };

    const renderRow = (item, index) => {
        const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
        const isSelected = selectedIds.includes(item.id);
        const uniqueKey = `${item.id}-${index}`;
        const noCell = <td className="px-2 py-4 text-center text-xs text-zinc-400 font-medium w-12">{rowNumber}</td>;
        const checkCell = (isBulkMode && (activeTab === 'participants' || activeTab === 'dashboard')) ? (
            <td className="w-10 px-2 py-4 text-center">
                <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer" />
            </td>
        ) : null;

        const handleRowClick = (e) => {
            if (isBulkMode && (activeTab === 'participants' || activeTab === 'dashboard')) {
                onSelect(item.id);
            }
        };

        const stopProp = (e) => e.stopPropagation();

        if (activeTab === 'participants' || activeTab === 'dashboard') {
            return (
                <tr key={uniqueKey} onClick={handleRowClick} className={cn("transition-colors group text-zinc-700 border-b border-zinc-50", isBulkMode && "cursor-pointer", isSelected ? "bg-blue-50/60" : "hover:bg-zinc-50/50")}>
                    {checkCell}{noCell}
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <div className="relative w-8 h-8 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400">
                                {item.avatar ? <img src={item.avatar} className="w-full h-full object-cover" alt="avatar" /> : <span className="font-bold text-xs">{(item.name || 'U').charAt(0)}</span>}
                                {item.latest_exam_attempt?.proctoring_logs_count > 0 && <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 border-2 border-white rounded-full" />}
                            </div>
                            <div>
                                <p className="font-bold text-zinc-900 leading-tight text-sm truncate max-w-[180px]">{item.name || "-"}</p>
                                {item.latest_exam_attempt?.proctoring_logs_count > 0 && <Badge className="bg-red-50 text-red-600 border-red-100 text-[9px] px-1 py-0 h-3.5 font-bold">PELANGGARAN</Badge>}
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-500 truncate max-w-[180px]">{item.email}</td>
                    <td className="px-6 py-4">
                        {item.latest_exam_attempt?.access_code ? (
                            <button onClick={(e) => { stopProp(e); onCopy(item.latest_exam_attempt.access_code.code, 'Kode'); }} className="group relative flex items-center gap-1.5 font-mono text-xs text-zinc-500 hover:text-zinc-900 bg-zinc-100 hover:bg-zinc-200 px-2 py-1 rounded border border-zinc-200 transition-all cursor-pointer">
                                {item.latest_exam_attempt.access_code.code}
                                <Copy size={10} className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400 group-hover:text-zinc-600" />
                            </button>
                        ) : "-"}
                    </td>
                    <td className="px-6 py-4"><StatusBadge type={activeTab} status={item.latest_exam_attempt?.status} /></td>
                    <td className="px-6 py-4 text-zinc-900 font-bold text-xs text-center">{item.latest_exam_attempt?.score || 0} Poin</td>
                    <td className="px-6 py-4 text-right" onClick={stopProp}>
                        <div className="flex justify-end gap-1.5">
                            <button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:text-zinc-900 cursor-pointer active:scale-95"><Eye size={16} /></button>
                            <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 cursor-pointer active:scale-95"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'admins') {
            return (
                <tr key={uniqueKey} className="hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-50">{noCell}<td className="px-6 py-4"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center text-zinc-400 font-bold text-xs">{(item.name || 'A').charAt(0)}</div><p className="font-bold text-zinc-900 text-sm">{item.name}</p></div></td><td className="px-6 py-4 text-sm text-zinc-600">{item.email}</td><td className="px-6 py-4"><StatusBadge type="admins" /></td><td className="px-6 py-4 text-right"><div className="flex justify-end gap-1.5"><button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg hover:bg-blue-100 cursor-pointer active:scale-95"><Edit2 size={16} /></button><button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 cursor-pointer active:scale-95"><Trash2 size={16} /></button></div></td></tr>
            );
        }

        if (activeTab === 'violations') {
            if (violationViewMode === 'summary') {
                return (
                    <tr key={uniqueKey} className="hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-50">{noCell}<td className="px-6 py-4"><p className="font-bold text-zinc-900 text-sm truncate max-w-[180px]">{item.name}</p></td><td className="px-6 py-4 text-sm text-zinc-500 truncate max-w-[200px]">{item.email}</td><td className="px-6 py-4 text-center text-sm font-bold text-red-600">{item.total_violations}</td><td className="px-6 py-4 text-xs text-zinc-500">{new Date(item.last_incident).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</td><td className="px-6 py-4 text-center"><span className="text-zinc-400 text-xs font-medium">-</span></td><td className="px-6 py-4 text-right"><button onClick={() => onDetail(item)} className="px-3 py-1.5 bg-zinc-900 text-white text-[10px] font-bold rounded-lg hover:bg-zinc-800 flex items-center gap-2 ml-auto cursor-pointer active:scale-95"><Eye size={12} /> Riwayat</button></td></tr>
                );
            }
            return (
                <tr key={uniqueKey} className="hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-50">{noCell}<td className="px-6 py-4"><p className="font-bold text-zinc-900 text-sm truncate max-w-[180px]">{item.name}</p></td><td className="px-6 py-4 text-sm text-zinc-500 truncate max-w-[200px]">{item.email}</td><td className="px-6 py-4"><StatusBadge type="violations" status={item.event_type} /></td><td className="px-6 py-4 text-xs text-zinc-500">{new Date(item.created_at).toLocaleTimeString()}</td><td className="px-6 py-4 text-center">{item.media_url ? <button onClick={() => onDetail(item)} className="text-blue-600 hover:underline text-xs font-bold cursor-pointer">Lihat Bukti</button> : <span className="text-zinc-400 text-xs font-medium">-</span>}</td><td className="px-6 py-4 text-right"><div className="flex justify-end gap-1.5"><button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg cursor-pointer active:scale-95"><Eye size={16} /></button><button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg cursor-pointer active:scale-95"><Trash2 size={16} /></button></div></td></tr>
            );
        }

        return (
            <tr key={uniqueKey} className="hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-50">
                {noCell}
                <td className="px-6 py-4 text-sm">
                    {activeTab === 'access-codes' ? (
                        <button onClick={(e) => { e.stopPropagation(); onCopy(item.code, 'Kode Akses'); }} className="group flex items-center gap-2 font-mono text-sm font-bold text-zinc-700 hover:text-blue-600 cursor-pointer transition-colors text-left">
                            {item.code}
                            <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400 hover:text-blue-600" />
                        </button>
                    ) : (
                        <div className="flex items-center gap-3">
                            {activeTab === 'questions' && item.image_url && <img src={item.image_url} className="w-8 h-8 rounded border object-cover" alt="Q" />}
                            <p className="font-bold text-zinc-900 text-sm truncate max-w-[400px]">{activeTab === 'categories' ? item.name : item.question_text}</p>
                        </div>
                    )}
                </td>
                {activeTab === 'access-codes' && (
                    <td className="px-6 py-4">
                        <span className="text-sm font-medium text-zinc-600">{item.duration} Menit</span>
                    </td>
                )}
                {activeTab !== 'categories' && (
                    <td className="px-6 py-4">
                        <StatusBadge type={activeTab} category={item.category?.name} usage={item.usage_count} limit={item.usage_limit} />
                    </td>
                )}
                <td className="px-6 py-4 text-center font-bold text-xs text-zinc-900">
                    {activeTab === 'categories' ? `${item.questions_count} Soal` : (activeTab === 'access-codes' ? `${item.usage_count}/${item.usage_limit || '∞'}` : `${item.points} Poin`)}
                </td>
                {activeTab === 'categories' && <td className="px-6 py-4 text-center font-semibold text-zinc-600">{Number(item.avg_score || 0).toFixed(1)}</td>}
                <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1.5">
                        {activeTab !== 'access-codes' && <button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg cursor-pointer active:scale-95"><Eye size={16} /></button>}
                        <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg cursor-pointer active:scale-95"><Edit2 size={16} /></button>
                        <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg cursor-pointer active:scale-95"><Trash2 size={16} /></button>
                    </div>
                </td>
            </tr>
        );
    };

    return (
        <div className="border border-zinc-200 rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px]">
                    <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-[10px] font-black uppercase tracking-wider">
                        {renderHeaders()}
                    </thead>
                    <tbody className="text-sm divide-y divide-zinc-100">
                    {loading ? (
                        <tr><td colSpan="10" className="p-20 text-center"><div className="flex flex-col items-center gap-3 text-blue-600"><Loader2 size={32} className="animate-spin" /><p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">Memuat Data...</p></div></td></tr>
                    ) : error ? (
                        <tr><td colSpan="10" className="p-20 text-center"><div className="flex flex-col items-center gap-3"><AlertCircle size={32} className="text-red-500" /><p className="text-zinc-900 font-bold">Gagal Memuat Data</p></div></td></tr>
                    ) : safeData.length === 0 ? (
                        <tr><td colSpan="10" className="p-20 text-center"><div className="flex flex-col items-center gap-3"><Inbox size={32} className="text-zinc-300" /><p className="text-zinc-400 font-bold">Tidak ada data ditemukan</p></div></td></tr>
                    ) : safeData.map((item, idx) => item ? renderRow(item, idx) : null)}
                </tbody>
            </table>
        </div>
    </div>
    );
};

export default AdminTable;