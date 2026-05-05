import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import PenaltyBreakdownPanel from "@/components/admin/PenaltyBreakdownPanel";

const PenaltyBreakdownCell = ({ item }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [panelStyle, setPanelStyle] = useState(null);
    const containerRef = useRef(null);
    const triggerRef = useRef(null);
    const panelRef = useRef(null);

    const breakdown = useMemo(
        () => Array.isArray(item.penalty_breakdown) ? item.penalty_breakdown : [],
        [item.penalty_breakdown]
    );

    const totalPenalty = Number(item.penalty_points || 0);
    const hasBreakdown = breakdown.length > 0 || totalPenalty > 0;

    useEffect(() => {
        if (!isOpen) return undefined;

        const handlePointerDown = (event) => {
            const clickedTrigger = containerRef.current?.contains(event.target);
            const clickedPanel = panelRef.current?.contains(event.target);

            if (!clickedTrigger && !clickedPanel) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen]);

    useLayoutEffect(() => {
        if (!isOpen) {
            setPanelStyle(null);
            return undefined;
        }

        const updatePosition = () => {
            if (!triggerRef.current || !panelRef.current) return;

            const triggerRect = triggerRef.current.getBoundingClientRect();
            const panelRect = panelRef.current.getBoundingClientRect();
            const viewportPadding = 8;
            const preferredWidth = Math.min(320, window.innerWidth - (viewportPadding * 2));
            const panelWidth = Math.min(panelRect.width || preferredWidth, preferredWidth);
            const left = Math.min(
                Math.max(triggerRect.left + (triggerRect.width / 2) - (panelWidth / 2), viewportPadding),
                window.innerWidth - panelWidth - viewportPadding
            );
            const fitsBelow = triggerRect.bottom + 8 + panelRect.height <= window.innerHeight - viewportPadding;
            const top = fitsBelow
                ? triggerRect.bottom + 8
                : Math.max(viewportPadding, triggerRect.top - panelRect.height - 8);

            setPanelStyle({
                left: `${left}px`,
                top: `${top}px`,
                width: `${panelWidth}px`,
            });
        };

        const rafId = window.requestAnimationFrame(updatePosition);

        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [isOpen]);

    const breakdownPanel = isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
                ref={panelRef}
                className="fixed z-[120] max-h-[min(70vh,28rem)] overflow-y-auto"
                style={panelStyle ?? {
                    left: 0,
                    top: 0,
                    width: "20rem",
                    visibility: "hidden",
                }}
            >
                <PenaltyBreakdownPanel
                    breakdown={breakdown}
                    totalPenalty={totalPenalty}
                    finalScore={item.score ?? 0}
                    rawScore={item.raw_score ?? 0}
                    compact
                />
            </div>,
            document.body
        )
        : null;

    return (
        <div ref={containerRef} className="relative inline-flex flex-col items-center gap-1.5 py-1">
            <span className={(
                "font-semibold text-sm " + ((item.violations_count || 0) >= 5 ? "text-red-600 font-bold" : "text-zinc-900")
            )}>
                {item.violations_count || 0}
            </span>

            {hasBreakdown ? (
                <>
                    <button
                        ref={triggerRef}
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            setIsOpen((prev) => !prev);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                    >
                        Detail penalti
                        {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    {breakdownPanel}
                </>
            ) : (
                <span className="text-[11px] font-medium text-zinc-400">Tanpa penalti</span>
            )}
        </div>
    );
};

export default PenaltyBreakdownCell;
