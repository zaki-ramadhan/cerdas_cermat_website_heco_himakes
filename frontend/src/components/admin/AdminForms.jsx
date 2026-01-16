import React from 'react';
import { Label, Input } from '../ui';

export const AdminForm = ({ formData, setFormData, editMode }) => (
    <div className="space-y-4">
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Nama Lengkap</Label>
            <Input value={formData.name || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" onChange={(e) => setFormData({...formData, name: e.target.value})} required />
        </div>
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Email Admin</Label>
            <Input type="email" value={formData.email || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" onChange={(e) => setFormData({...formData, email: e.target.value})} required />
        </div>
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Password</Label>
            <Input type="password" value={formData.password || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11" placeholder="Minimal 8 karakter" onChange={(e) => setFormData({...formData, password: e.target.value})} required={!editMode} />
        </div>
    </div>
);

export const CategoryForm = ({ formData, setFormData }) => (
    <div className="space-y-2">
        <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Nama Kategori</Label>
        <Input value={formData.name || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11 focus:border-blue-500" placeholder="Misal: Kedokteran" onChange={(e) => setFormData({...formData, name: e.target.value})} required />
    </div>
);

export const QuestionForm = ({ formData, setFormData, categories, editMode }) => (
    <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Kategori</Label>
                <select 
                    value={formData.category_id || ''} 
                    className="w-full bg-gray-50 border border-zinc-200 rounded-lg h-11 px-4 text-sm focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" 
                    onChange={(e) => setFormData({...formData, category_id: e.target.value})} 
                    required
                >
                    <option value="">Pilih Kategori</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>
            <div className="space-y-2">
                <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Poin</Label>
                <Input type="number" value={formData.points || 1} className="bg-gray-50 border-zinc-200 h-11" onChange={(e) => setFormData({...formData, points: e.target.value})} />
            </div>
        </div>
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Soal</Label>
            <textarea 
                value={formData.question_text || ''} 
                className="w-full bg-gray-50 border border-zinc-200 rounded-lg p-4 font-medium text-sm min-h-[100px] resize-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 outline-none" 
                placeholder="Tulis soal..." 
                onChange={(e) => setFormData({...formData, question_text: e.target.value})} 
                required 
            />
        </div>
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">URL Gambar (Opsional)</Label>
            <Input value={formData.image_url || ''} className="bg-gray-50 border-zinc-200" placeholder="https://link-gambar.com/soal.jpg" onChange={(e) => setFormData({...formData, image_url: e.target.value})} />
            {formData.image_url && (
                <div className="mt-2 w-20 h-20 rounded border overflow-hidden bg-white">
                    <img src={formData.image_url} alt="Preview" className="w-full h-full object-cover" />
                </div>
            )}
        </div>
        {!editMode && (
            <p className="text-[10px] text-zinc-400 italic">* Opsi jawaban dapat ditambahkan setelah soal dibuat (di menu edit).</p>
        )}
    </div>
);

export const AccessCodeForm = ({ formData, setFormData }) => (
    <div className="space-y-4">
        <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Kode Akses</Label>
            <Input value={formData.code || ''} className="bg-gray-50 border-zinc-200 rounded-lg h-11 font-mono uppercase tracking-widest" placeholder="TOKEN-2026" onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})} required />
        </div>
        <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Durasi (Menit)</Label>
                <Input type="number" value={formData.duration || 60} className="bg-gray-50 border-zinc-200 h-11" onChange={(e) => setFormData({...formData, duration: e.target.value})} required />
            </div>
            <div className="space-y-2">
                <Label className="text-xs font-bold text-zinc-400 uppercase ml-1 tracking-normal">Limit Penggunaan</Label>
                <Input type="number" value={formData.usage_limit || 0} className="bg-gray-50 border-zinc-200 h-11" placeholder="0 = Tak terbatas" onChange={(e) => setFormData({...formData, usage_limit: e.target.value})} required />
            </div>
        </div>
    </div>
);
