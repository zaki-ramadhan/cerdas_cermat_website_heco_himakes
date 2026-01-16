import React, { useState } from 'react';
import { Label, Input } from './ui';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../utils/utils';

export const FormField = ({ 
    label, 
    error, 
    type = "text", 
    className, 
    ...props 
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
        <div className="space-y-1 w-full">
            {label && <Label className={error ? "text-red-600" : ""}>{label}</Label>}
            <div className="relative">
                <Input 
                    type={inputType}
                    className={cn(
                        isPassword && "pr-10",
                        error ? "border-red-500 focus:ring-red-200" : "",
                        className
                    )}
                    {...props}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-800 rounded-md p-0.5"
                    >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}
            </div>
            {error && <p className="text-[11px] text-red-600 font-medium">{error[0] || error}</p>}
        </div>
    );
};
