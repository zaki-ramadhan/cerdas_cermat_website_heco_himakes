import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';

import { cn } from '@/utils/utils';
import { Label, Input } from '@/components/ui';

export const FormField = ({ 
    label, 
    error, 
    type = "text", 
    className, 
    value,
    onChange,
    ...props 
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    const handleClear = (e) => {
        e.preventDefault();
        if (onChange) {
            // Mengirimkan event buatan agar handler onChange di parent tetap bekerja
            onChange({ target: { value: '', name: props.name } });
        }
    };

    return (
        <div className="space-y-1 w-full">
            {label && (
                <Label className={cn("transition-colors", error ? "text-red-600" : "")}>
                    {label}
                    {props.required && <span className="text-red-500 ml-1" title="Wajib diisi">*</span>}
                </Label>
            )}
            <div className="relative group">
                <Input 
                    type={inputType}
                    value={value}
                    onChange={onChange}
                    className={cn(
                        (isPassword || (value && !isPassword)) && "pr-10",
                        error ? "border-red-500 focus:ring-red-200 bg-red-50/10" : "",
                        className
                    )}
                    {...props}
                />
                
                {/* Tombol Clear (X) - Muncul jika ada isi dan bukan password */}
                {!isPassword && !!value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        tabIndex="-1"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-300 hover:text-zinc-600 focus:text-zinc-900 outline-none p-1 rounded-md transition-all cursor-pointer hover:bg-zinc-100"
                        title="Bersihkan input"
                    >
                        <X size={14} strokeWidth={3} />
                    </button>
                )}

                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:text-zinc-900 outline-none p-1 rounded-md transition-all cursor-pointer hover:bg-zinc-100 focus:ring-1 focus:ring-zinc-300 focus:bg-zinc-100"
                    >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}
            </div>
            {error && (
                <p className="text-[11px] text-red-600 flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
                    <span className="w-1 h-1 bg-red-600 rounded-full" /> {Array.isArray(error) ? error[0] : error}
                </p>
            )}
        </div>
    );
};
