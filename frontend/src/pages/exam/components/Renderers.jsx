import React, { useLayoutEffect, useRef } from "react";
import { cn, renderMath, sanitizeHtml } from "@/utils/utils";

export const QuestionRenderer = React.memo(({ htmlContent }) => {
    const containerRef = useRef(null);

    useLayoutEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent]);

    return (
        <div
            ref={containerRef}
            className="min-w-0 max-w-full overflow-x-hidden break-words text-xl md:text-2xl font-normal leading-relaxed text-zinc-700 [overflow-wrap:anywhere] [&_*]:max-w-full [&_.MathJax]:max-w-full [&_.MathJax]:whitespace-normal [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_p]:m-0 [&_p]:break-words [&_span]:break-words [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4 [&_li]:break-words [&_img]:h-auto [&_img]:max-w-full [&_table]:w-full [&_table]:table-fixed"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
}, (prev, next) => prev.htmlContent === next.htmlContent);

export const OptionRenderer = React.memo(({ htmlContent, isSelected }) => {
    const containerRef = useRef(null);

    useLayoutEffect(() => {
        if (containerRef.current) {
            renderMath(containerRef.current);
        }
    }, [htmlContent, isSelected]);

    return (
        <div
            ref={containerRef}
            className={cn("min-w-0 max-w-full overflow-x-hidden break-words text-base [overflow-wrap:anywhere] [&_*]:max-w-full [&_.MathJax]:max-w-full [&_.MathJax]:whitespace-normal [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_p]:m-0 [&_p]:break-words [&_span]:break-words [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4 [&_li]:break-words [&_img]:h-auto [&_img]:max-w-full", isSelected ? "font-medium text-blue-900" : "text-zinc-700")}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(htmlContent) }}
        />
    );
});
