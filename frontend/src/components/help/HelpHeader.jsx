import React from 'react';
import { ArrowLeft } from 'lucide-react';

const HelpHeader = ({ view, onBack }) => (
    <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
        {view === 'whatsapp' && (
            <button onClick={onBack} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer">
                <ArrowLeft size={16} className="text-slate-600" />
            </button>
        )}
        <div className="text-left">
            <h4 className="font-bold text-slate-800">
                {view === 'menu' ? 'Butuh Bantuan?' : 'Pilih Kendala'}
            </h4>
            <p className="text-slate-500 text-[10px] uppercase tracking-wider font-semibold">
                {view === 'menu' ? 'Tim Himakes siap membantu' : 'Agar laporan lebih cepat diproses'}
            </p>
        </div>
    </div>
);

export default HelpHeader;