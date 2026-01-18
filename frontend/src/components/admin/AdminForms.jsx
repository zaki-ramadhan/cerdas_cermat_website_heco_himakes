import { useEffect } from 'react';

import { FormField } from '@/components/FormField';
import { cn } from '@/utils/utils';

export const AdminForm = ({ formData, setFormData, editMode }) => (
    <div className="space-y-4">
        <FormField 
            label="Nama Lengkap" 
            value={formData.name || ''} 
            onChange={(e) => setFormData({...formData, name: e.target.value})} 
            required 
        />
        <FormField 
            label="Email Admin" 
            type="email" 
            value={formData.email || ''} 
            onChange={(e) => setFormData({...formData, email: e.target.value})} 
            required 
        />
        <FormField 
            label="Password" 
            type="password" 
            value={formData.password || ''} 
            placeholder="Minimal 8 karakter" 
            onChange={(e) => setFormData({...formData, password: e.target.value})} 
            required={!editMode} 
        />
    </div>
);

export const CategoryForm = ({ formData, setFormData }) => (
    <div className="space-y-2">
        <FormField 
            label="Nama Kategori" 
            value={formData.name || ''} 
            placeholder="Misal: Kedokteran" 
            onChange={(e) => setFormData({...formData, name: e.target.value})} 
            required 
        />
    </div>
);

export const QuestionForm = ({ formData, setFormData, categories, editMode }) => {
    // Inisialisasi 4 opsi jika belum ada (Gunakan useEffect untuk menghindari loop)
    useEffect(() => {
        if (!formData.options || formData.options.length === 0) {
            const initialOptions = [
                { option_text: '', is_correct: true, image_url: '' }, // Default A benar
                { option_text: '', is_correct: false, image_url: '' },
                { option_text: '', is_correct: false, image_url: '' },
                { option_text: '', is_correct: false, image_url: '' }
            ];
            setFormData(prev => ({ 
                ...prev, 
                options: prev.options && prev.options.length > 0 ? prev.options : initialOptions 
            }));
        }
    }, []);

    const handleOptionChange = (index, field, value) => {
        const newOptions = [...(formData.options || [])];
        if (!newOptions[index]) {
            newOptions[index] = { option_text: '', is_correct: false, image_url: '' };
        }
        newOptions[index][field] = value;
        
        // Jika mengubah is_correct ke true, pastikan yang lain false
        if (field === 'is_correct' && value === true) {
            newOptions.forEach((opt, i) => {
                if (i !== index) opt.is_correct = false;
            });
        }
        
        setFormData({ ...formData, options: newOptions });
    };

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium leading-none mb-2 block text-zinc-700 transition-colors">Kategori</label>
                    <select 
                        value={formData.category_id || ''} 
                        className="w-full bg-transparent border border-zinc-200 rounded-lg h-10 px-3 text-sm focus:ring-2 focus:ring-zinc-950 focus:border-zinc-200 outline-none transition-all" 
                        onChange={(e) => setFormData({...formData, category_id: e.target.value})} 
                        required
                    >
                        <option value="">Pilih Kategori</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <FormField 
                    label="Poin" 
                    type="number" 
                    value={formData.points || 1} 
                    onChange={(e) => setFormData({...formData, points: e.target.value})} 
                />
            </div>
            <div className="space-y-2">
                <label className="text-sm font-medium leading-none mb-2 block text-zinc-700 transition-colors">Soal</label>
                <textarea 
                    value={formData.question_text || ''} 
                    className="w-full bg-transparent border border-zinc-200 rounded-lg p-4 font-medium text-sm min-h-[80px] resize-none focus:ring-2 focus:ring-zinc-950 outline-none transition-all" 
                    placeholder="Tulis soal..." 
                    onChange={(e) => setFormData({...formData, question_text: e.target.value})} 
                    required 
                />
            </div>
            <FormField 
                label="URL Gambar Soal (Opsional)" 
                value={formData.image_url || ''} 
                placeholder="https://..." 
                onChange={(e) => setFormData({...formData, image_url: e.target.value})} 
            />

            <div className="space-y-3 pt-2">
                <label className="text-xs font-black text-zinc-900 uppercase ml-1 tracking-widest border-b border-zinc-100 pb-2 mb-4 block">Pilihan Jawaban</label>
                
                {(formData.options || []).slice(0, 4).map((opt, index) => (
                    <div key={`opt-${index}`} className={cn("p-4 rounded-xl border transition-all shadow-sm", opt.is_correct ? "border-blue-200 bg-blue-50/20" : "border-zinc-100 bg-gray-50/30")}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black border", opt.is_correct ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200" : "bg-white text-zinc-400 border-zinc-200")}>
                                {String.fromCharCode(65 + index)}
                            </div>
                            <input 
                                type="radio" 
                                name="correct_answer" 
                                checked={opt.is_correct} 
                                onChange={() => handleOptionChange(index, 'is_correct', true)}
                                className="w-4 h-4 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-zinc-400 uppercase">Kunci Jawaban</span>
                        </div>
                        <div className="space-y-3">
                            <FormField 
                                placeholder={`Teks Opsi ${String.fromCharCode(65 + index)} (Opsional)`} 
                                value={opt.option_text || ''} 
                                onChange={(e) => handleOptionChange(index, 'option_text', e.target.value)} 
                            />
                            <FormField 
                                placeholder="URL Gambar Opsi (Opsional)" 
                                value={opt.image_url || ''} 
                                className="text-[11px]"
                                onChange={(e) => handleOptionChange(index, 'image_url', e.target.value)} 
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const AccessCodeForm = ({ formData, setFormData }) => (
    <div className="space-y-4">
        <FormField 
            label="Kode Akses" 
            value={formData.code || ''} 
            className="font-mono uppercase tracking-widest" 
            placeholder="TOKEN-2026" 
            onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})} 
            required 
        />
        <div className="grid grid-cols-2 gap-4">
            <FormField 
                label="Durasi (Menit)" 
                type="number" 
                value={formData.duration || 60} 
                onChange={(e) => setFormData({...formData, duration: e.target.value})} 
                required 
            />
            <FormField 
                label="Limit Penggunaan" 
                type="number" 
                value={formData.usage_limit || 0} 
                placeholder="0 = Tak terbatas" 
                onChange={(e) => setFormData({...formData, usage_limit: e.target.value})} 
                required 
            />
        </div>
        <div className="grid grid-cols-2 gap-4">
            <FormField 
                label="Mulai Berlaku (Opsional)" 
                type="datetime-local" 
                value={formData.start_at || ''} 
                onChange={(e) => setFormData({...formData, start_at: e.target.value})} 
            />
            <FormField 
                label="Berakhir (Opsional)" 
                type="datetime-local" 
                value={formData.expires_at || ''} 
                onChange={(e) => setFormData({...formData, expires_at: e.target.value})} 
            />
        </div>
        <p className="text-[10px] text-zinc-400 italic font-medium px-1">* Kosongkan 'Mulai' dan 'Berakhir' jika kode ingin langsung aktif selamanya.</p>
    </div>
);