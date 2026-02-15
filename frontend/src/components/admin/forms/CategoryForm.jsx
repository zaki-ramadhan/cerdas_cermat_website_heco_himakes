import React from "react";
import { FormField } from "@/components/FormField";
import { cn } from "@/utils/utils";

export const CategoryForm = ({ formData, setFormData, errors = {} }) => (
    <div className="space-y-4">
        <FormField
            label="Nama Kategori"
            value={formData.name || ""}
            placeholder="Misal: Ilmu Kesehatan"
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
            required
        />
        <div className="space-y-2">
            <label className="text-sm font-medium leading-none text-zinc-700 block mb-2">Deskripsi Kategori (Opsional)</label>
            <textarea
                value={formData.description || ""}
                placeholder="Penjelasan singkat mengenai kategori ini..."
                className={cn(
                    "w-full bg-white border rounded-xl p-4 text-sm focus:ring-2 focus:ring-zinc-950 outline-none transition-all shadow-sm min-h-[100px] resize-none",
                    errors.description ? "border-red-500" : "border-zinc-200"
                )}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            {errors.description && (
                <p className="text-xs text-red-600 font-bold">{errors.description[0]}</p>
            )}
        </div>
    </div>
);

export default CategoryForm;
