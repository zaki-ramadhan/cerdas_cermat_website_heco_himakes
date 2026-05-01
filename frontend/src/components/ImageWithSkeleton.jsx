import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { cn } from '@/utils/utils';

const ImageWithSkeletonContent = ({ src, alt }) => {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    return (
        <>
            {!loaded && !error && <div className="absolute inset-0 animate-pulse bg-slate-200 z-10" />}
            {error ? (
                <div className="flex flex-col items-center justify-center p-4 text-slate-400 text-center">
                    <AlertTriangle className="w-8 h-8 mb-2 opacity-20" />
                    <span className="text-xs font-medium italic">Gambar tidak dapat dimuat:</span>
                    <span className="text-xs font-bold uppercase">{alt || 'Konten Soal'}</span>
                </div>
            ) : (
                <img
                    key={src}
                    src={src}
                    alt={alt || "Gambar Ujian"}
                    onLoad={() => setLoaded(true)}
                    onError={() => setError(true)}
                    className={cn(
                        "w-full h-full object-contain transition-opacity duration-300",
                        loaded ? "opacity-100" : "opacity-0"
                    )}
                />
            )}
        </>
    );
};

const ImageWithSkeleton = ({ src, alt, className }) => {
    return (
        <div className={cn("relative overflow-hidden bg-slate-100 rounded-lg flex items-center justify-center", className)}>
            <ImageWithSkeletonContent key={src} src={src} alt={alt} />
        </div>
    );
};

export default ImageWithSkeleton;
