import {
    Eye, Trash2, Edit2, Hash, Copy, HelpCircle, Inbox, Loader2, AlertCircle
} from 'lucide-react';
import { Badge } from '../ui';

import { StatusBadge } from '../StatusBadge';

const AdminTable = ({ 

    activeTab, 

    loading, 

    error,

    violationViewMode = 'logs',

    data = [], 

    currentPage, 

    itemsPerPage, 

    onCopy, 

    onDetail, 

    onEdit, 

    onDelete 

}) => {

    const safeData = Array.isArray(data) ? data : [];



    const renderHeaders = () => {

        const noHeader = <th className="px-6 py-4 w-16 text-center text-zinc-400 font-bold">No</th>;

        if (activeTab === 'participants' || activeTab === 'dashboard') {

            return (

                <tr className="text-xs">

                    {noHeader}

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Peserta</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Email</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kode Akses</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Status Ujian</th>

                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Skor</th>

                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                </tr>

            );

        }

        if (activeTab === 'admins') {

            return (

                <tr className="text-xs">

                    {noHeader}

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Administrator</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Email</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Peran</th>

                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                </tr>

            );

        }

        if (activeTab === 'questions') {

            return (

                <tr className="text-xs">

                    {noHeader}

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Pertanyaan</th>

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kategori</th>

                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Poin</th>

                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                </tr>

            );

        }

        if (activeTab === 'categories') {

            return (

                <tr className="text-xs">

                    {noHeader}

                    <th className="px-6 py-4 font-bold text-zinc-500 text-left">Nama Kategori</th>

                    <th className="px-6 py-4 font-bold text-center text-zinc-500">Total Soal</th>

                    <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                </tr>

            );

        }

                if (activeTab === 'violations') {

                    if (violationViewMode === 'summary') {

                        return (

                            <tr className="text-xs">

                                {noHeader}

                                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Nama Peserta</th>

                                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Email</th>

                                <th className="px-6 py-4 font-bold text-zinc-500 text-center">Total Melanggar</th>

                                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Insiden Terakhir</th>

                                <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                            </tr>

                        );

                    }

                    return (

                        <tr className="text-xs">

                            {noHeader}

                            <th className="px-6 py-4 font-bold text-zinc-500 text-left">Peserta</th>

                            <th className="px-6 py-4 font-bold text-zinc-500 text-left">Jenis Pelanggaran</th>

                            <th className="px-6 py-4 font-bold text-zinc-500 text-left">Waktu Kejadian</th>

                            <th className="px-6 py-4 font-bold text-center text-zinc-500">Bukti</th>

                            <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>

                        </tr>

                    );

                }

        


        return (
            <tr className="text-xs">
                {noHeader}
                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Kode Akses</th>
                <th className="px-6 py-4 font-bold text-zinc-500 text-left">Status</th>
                <th className="px-6 py-4 font-bold text-center text-zinc-500">Penggunaan</th>
                <th className="px-6 py-4 text-right font-bold text-zinc-500">Aksi</th>
            </tr>
        );
    };

    const renderRow = (item, index) => {
        const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
        const noCell = <td className="px-6 py-4 text-center text-sm text-zinc-400 font-medium w-16">{rowNumber}</td>;

                if (activeTab === 'participants' || activeTab === 'dashboard') {

                    return (

                        <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">

                            {noCell}

                            <td className="px-6 py-4">

                                <div className="flex items-center gap-4">

                                    <div className="relative w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400 shadow-sm">

                                        {item.avatar ? <img src={item.avatar} className="w-full h-full object-cover" alt="avatar" /> : <span className="font-bold text-sm">{(item.name || 'U').charAt(0).toUpperCase()}</span>}

                                        {item.latest_exam_attempt?.proctoring_logs_count > 0 && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full animate-pulse" />}

                                    </div>

                                    <div>

                                        <p className="font-bold text-zinc-900 leading-tight mb-0.5 truncate max-w-[180px] text-sm">{item.name || "-"}</p>

                                        {item.latest_exam_attempt?.proctoring_logs_count > 0 && <Badge className="bg-red-50 text-red-600 border-red-100 text-[10px] px-1.5 py-0 h-4 shadow-none font-bold">PELANGGARAN</Badge>}

                                    </div>

                                </div>

                            </td>

                            <td className="px-6 py-4 text-sm text-zinc-500 font-normal truncate max-w-[180px]">{item.email || "-"}</td>

                            <td className="px-6 py-4">

                                {item.latest_exam_attempt?.access_code ? (

                                    <button onClick={() => onCopy(item.latest_exam_attempt.access_code.code, 'Kode Akses')} className="group/code flex items-center gap-2 font-mono text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors bg-zinc-100/50 hover:bg-zinc-100 border border-zinc-200 px-2 py-1 rounded cursor-pointer">

                                        <Hash size={12} className="text-zinc-400 group-hover/code:text-zinc-600" />

                                        {item.latest_exam_attempt.access_code.code}

                                        <Copy size={10} className="opacity-0 group-hover/code:opacity-100 transition-opacity" />

                                    </button>

                                ) : <span className="text-zinc-400 text-sm font-medium">-</span>}

                            </td>

                            <td className="px-6 py-4">

                                <StatusBadge 

                                    type={activeTab} 

                                    status={item.latest_exam_attempt?.status} 

                                />

                            </td>

                            <td className="px-6 py-4 text-zinc-900 font-bold text-sm text-center">{item.latest_exam_attempt?.score !== undefined ? `${item.latest_exam_attempt.score}%` : '0%'}</td>

                            <td className="px-6 py-4 text-right">

        
                        <div className="flex justify-end gap-2">
                            <button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 shadow-sm transition-all"><Eye size={16} /></button>
                            <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 shadow-sm transition-all"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'admins') {
            return (
                <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                    {noCell}
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                            <div className="relative w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0 overflow-hidden text-zinc-400 shadow-sm"><span className="font-bold text-sm">{(item.name || 'A').charAt(0).toUpperCase()}</span></div>
                            <p className="font-bold text-zinc-900 text-sm">{item.name || "-"}</p>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 font-medium">{item.email || "-"}</td>
                    <td className="px-6 py-4">
                        <StatusBadge type="admins" />
                    </td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg hover:bg-blue-100 transition-all shadow-sm"><Edit2 size={16} /></button>
                            <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 transition-all shadow-sm"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        if (activeTab === 'violations') {
            if (violationViewMode === 'summary') {
                return (
                    <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                        {noCell}
                        <td className="px-6 py-4">
                            <p className="font-bold text-zinc-900 text-sm">{item.name}</p>
                        </td>
                        <td className="px-6 py-4">
                            <p className="text-sm text-zinc-400 font-normal">{item.email}</p>
                        </td>
                        <td className="px-6 py-4 text-center">
                            <span className="text-sm font-normal text-zinc-500">
                                {item.total_violations}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-zinc-500">
                            {new Date(item.last_incident).toLocaleString('id-ID', { 
                                dateStyle: 'medium', timeStyle: 'short'
                            })}
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                                <button onClick={() => onDetail(item)} className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-lg hover:bg-zinc-800 transition-all shadow-sm flex items-center gap-2">
                                    <Eye size={14} /> Riwayat
                                </button>
                            </div>
                        </td>
                    </tr>
                );
            }
            return (
                <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                    {noCell}
                    <td className="px-6 py-4">
                        <div>
                            <p className="font-bold text-zinc-900 leading-tight mb-0.5">{item.name}</p>
                            <p className="text-xs text-zinc-400 font-medium">{item.email}</p>
                        </div>
                    </td>
                    <td className="px-6 py-4">
                        <StatusBadge 
                            type="violations" 
                            status={item.event_type} 
                        />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-zinc-600">
                        {new Date(item.created_at).toLocaleString('id-ID', { 
                            hour: '2-digit', minute: '2-digit', second: '2-digit',
                            day: '2-digit', month: 'short'
                        })}
                    </td>
                    <td className="px-6 py-4 text-center">
                        {item.media_url ? (
                            <button 
                                onClick={() => onDetail(item)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
                            >
                                <ImageIcon size={14} /> Lihat Bukti
                            </button>
                        ) : (
                            <span className="text-zinc-300 text-xs font-medium">Tanpa Media</span>
                        )}
                    </td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 shadow-sm transition-all"><Eye size={16} /></button>
                            <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 shadow-sm transition-all"><Trash2 size={16} /></button>
                        </div>
                    </td>
                </tr>
            );
        }

        return (
            <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors group text-zinc-700">
                {noCell}
                <td className="px-6 py-4 text-sm">
                    {activeTab === 'access-codes' ? (
                        <div className="flex flex-col items-start gap-1">
                            <button onClick={() => onCopy(item.code, 'Kode Akses')} className="group/code flex items-center gap-2 font-mono text-sm font-bold text-zinc-700 hover:text-zinc-900 transition-colors cursor-pointer">
                                <Hash size={16} className="text-zinc-400 group-hover/code:text-zinc-600" />{item.code || "-"}<Copy size={12} className="opacity-0 group-hover/code:opacity-100 transition-opacity text-zinc-400" />
                            </button>
                            <span className="text-xs text-zinc-400 font-medium pl-6">Durasi: {item.duration || 0} Menit</span>
                        </div>
                    ) : (
                        <div className="flex items-start gap-3">
                            {activeTab === 'questions' && (item.image_url ? (<div className="w-12 h-12 shrink-0 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 cursor-pointer" onClick={() => onDetail(item)}><img src={item.image_url} alt="Thumb" className="w-full h-full object-cover" /></div>) : (<div className="mt-0.5 text-zinc-400"><HelpCircle size={18} /></div>))}
                            <div className="min-w-0"><p className="font-bold text-zinc-900 leading-tight mb-0.5 truncate max-w-[350px]">{activeTab === 'categories' ? (item.name || "-") : (item.question_text?.substring(0, 60) + (item.question_text?.length > 60 ? '...' : ''))}</p>{activeTab === 'questions' && <p className="text-xs text-zinc-400 font-medium">{`${item.options?.length || 0} Opsi Jawaban`}</p>}</div>
                        </div>
                    )}
                </td>
                {activeTab !== 'categories' && (
                    <td className="px-6 py-4">
                        <StatusBadge
                            type={activeTab}
                            category={item.category?.name}
                            usage={item.usage_count}
                            limit={item.usage_limit}
                        />
                    </td>
                )}
                <td className="px-6 py-4 text-zinc-900 font-bold text-sm text-center">
                    {activeTab === 'categories' ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-600">{item.questions_count || 0} Soal</span> : (activeTab === 'access-codes' ? `${item.usage_count || 0}/${item.usage_limit || '∞'}` : (item.points !== undefined ? `${item.points} Poin` : '0 Poin'))}
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                        {activeTab !== 'access-codes' && <button onClick={() => onDetail(item)} className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 shadow-sm transition-all"><Eye size={16} /></button>}
                        <button onClick={() => onEdit(item)} className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg hover:bg-blue-100 transition-all shadow-sm"><Edit2 size={16} /></button>
                        <button onClick={() => onDelete(item.id)} className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg hover:bg-red-100 transition-all shadow-sm"><Trash2 size={16} /></button>
                    </div>
                </td>
            </tr>
        );
    };

    return (
        <div className="border border-zinc-200 rounded-xl bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px] md:min-w-[1000px]">
                    <thead className="bg-zinc-50/50 border-b border-zinc-200 text-zinc-500 text-xs font-bold uppercase tracking-normal">
                        {renderHeaders()}
                    </thead>
                    <tbody className="text-sm divide-y divide-zinc-100">
                    {loading ? (
                        <tr>
                            <td colSpan="10" className="p-20 text-center">
                                <div className="flex flex-col items-center justify-center gap-3 text-blue-600">
                                    <Loader2 size={32} className="animate-spin" />
                                    <p className="font-medium text-sm text-zinc-500">Memuat data...</p>
                                </div>
                            </td>
                        </tr>
                    ) : error ? (
                        <tr>
                            <td colSpan="10" className="p-20 text-center">
                                <div className="flex flex-col items-center justify-center gap-3">
                                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center border border-red-100">
                                        <AlertCircle size={32} className="text-red-500" />
                                    </div>
                                    <p className="text-zinc-900 font-semibold">Gagal Memuat Data</p>
                                    <p className="text-zinc-400 text-sm max-w-xs font-medium">Terjadi kesalahan sistem saat mengambil data. Silakan coba segarkan halaman.</p>
                                </div>
                            </td>
                        </tr>
                    ) : safeData.length === 0 ? (
                        <tr>
                            <td colSpan="10" className="p-20 text-center">
                                <div className="flex flex-col items-center justify-center gap-3">
                                    <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center border border-zinc-100">
                                        <Inbox size={32} className="text-zinc-300" />
                                    </div>
                                    <p className="text-zinc-900 font-semibold">Data tidak ditemukan</p>
                                    <p className="text-zinc-400 text-sm max-w-xs font-medium">Tidak ada data yang cocok dengan kriteria saat ini.</p>
                                </div>
                            </td>
                        </tr>
                    ) : safeData.map((item, idx) => item ? renderRow(item, idx) : null)}
                </tbody>
            </table>
        </div>
    </div>
    );
};

export default AdminTable;
