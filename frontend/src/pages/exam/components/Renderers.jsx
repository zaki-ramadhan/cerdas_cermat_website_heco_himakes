import React, { useEffect, useRef } from "react";
import { cn, renderMath, sanitizeHtml } from "@/utils/utils";

// KOMPONEN TERISOLASI UNTUK SOAL
export const QuestionRenderer = React.memo(({ htmlContent }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent]);

    return (
        <div 
            ref={containerRef}
            className="text-xl md:text-2xl font-semibold leading-relaxed text-zinc-800 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
}, (prev, next) => prev.htmlContent === next.htmlContent);

// KOMPONEN TERISOLASI UNTUK OPSI JAWABAN
export const OptionRenderer = React.memo(({ htmlContent, isSelected }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent]);

    return (
        <div 
            ref={containerRef}
            className={cn("text-base [&_p]:m-0 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4", isSelected ? "font-medium text-blue-900" : "text-zinc-700")}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
});
