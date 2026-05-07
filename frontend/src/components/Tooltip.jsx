import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/utils';

export const Tooltip = ({ content, children, className, triggerClassName, side = 'top', disabled = false }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, xOffset: '-50%', arrowOffset: '50%' });
    const triggerRef = useRef(null);
    const tooltipRef = useRef(null);

    const cleanContent = typeof content === 'string' ? content.replace(/\.+$/, "") : content;

    const isTouchDevice = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    const updatePosition = () => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            let top = 0;
            let left = centerX + window.scrollX;
            let xOffset = '-50%';
            let arrowOffset = '50%';
            const offset = 10;
            const padding = 12;

            const estimatedWidth = Math.min(200, viewportWidth - (padding * 2));
            const halfWidth = estimatedWidth / 2;

            if (centerX - halfWidth < padding) {
                const shift = padding - (centerX - halfWidth);
                xOffset = `calc(-50% + ${shift}px)`;
                arrowOffset = `calc(50% - ${shift}px)`;
            } else if (centerX + halfWidth > viewportWidth - padding) {
                const shift = (viewportWidth - padding) - (centerX + halfWidth);
                xOffset = `calc(-50% + ${shift}px)`;
                arrowOffset = `calc(50% - ${shift}px)`;
            }

            if (side === 'top') {
                 top = rect.top + window.scrollY - offset;
            } else if (side === 'bottom') {
                 top = rect.bottom + window.scrollY + offset;
            } else if (side === 'left') {
                top = centerY + window.scrollY;
                left = rect.left + window.scrollX - offset;
                xOffset = '-100%';
            } else if (side === 'right') {
                top = centerY + window.scrollY;
                left = rect.right + window.scrollX + offset;
                xOffset = '0%';
            }

            setCoords({ top, left, xOffset, arrowOffset });
        }
    };

    const handleMouseEnter = () => {
        if (isTouchDevice || disabled) return;
        updatePosition();
        setIsVisible(true);
    };

    const handleToggle = (e) => {
        if (!isTouchDevice || disabled) return;

        const interactiveTarget = e.target instanceof Element
            ? e.target.closest('button, a, input, textarea, select, [role="button"]')
            : null;

        if (interactiveTarget) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        updatePosition();
        setIsVisible(!isVisible);
    };

    useEffect(() => {
        const handleClickOutside = () => {
            if (isVisible && isTouchDevice) setIsVisible(false);
        };
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, [isVisible, isTouchDevice]);

    useEffect(() => {
        const handleScroll = () => {
            if (isVisible) setIsVisible(false);
        };

        if (isVisible) {
            window.addEventListener('scroll', handleScroll, { capture: true });
        }
        return () => window.removeEventListener('scroll', handleScroll, { capture: true });
    }, [isVisible]);

    const getInitial = () => {
        switch(side) {
            case 'top': return { opacity: 0, x: coords.xOffset, y: '-90%', scale: 0.95 };
            case 'bottom': return { opacity: 0, x: coords.xOffset, y: '10%', scale: 0.95 };
            case 'left': return { opacity: 0, x: '-90%', y: '-50%', scale: 0.95 };
            case 'right': return { opacity: 0, x: '10%', y: '-50%', scale: 0.95 };
            default: return {};
        }
    };

    const getAnimate = () => {
        switch(side) {
            case 'top': return { opacity: 1, x: coords.xOffset, y: '-100%', scale: 1 };
            case 'bottom': return { opacity: 1, x: coords.xOffset, y: '0%', scale: 1 };
            case 'left': return { opacity: 1, x: '-100%', y: '-50%', scale: 1 };
            case 'right': return { opacity: 1, x: '0%', y: '-50%', scale: 1 };
            default: return {};
        }
    };

    const getExit = () => {
         switch(side) {
            case 'top': return { opacity: 0, x: coords.xOffset, y: '-90%', scale: 0.95 };
            case 'bottom': return { opacity: 0, x: coords.xOffset, y: '10%', scale: 0.95 };
            case 'left': return { opacity: 0, x: '-90%', y: '-50%', scale: 0.95 };
            case 'right': return { opacity: 0, x: '10%', y: '-50%', scale: 0.95 };
            default: return {};
        }
    };

    return (
        <>
            <div
                ref={triggerRef}
                className={cn("relative inline-flex items-center", triggerClassName)}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={() => setIsVisible(false)}
                onFocus={handleMouseEnter}
                onBlur={() => setIsVisible(false)}
                onClick={handleToggle}
            >
                {children}
            </div>
            {createPortal(
                <AnimatePresence>
                    {isVisible && (
                        <motion.div
                            ref={tooltipRef}
                            initial={getInitial()}
                            animate={getAnimate()}
                            exit={getExit()}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            style={{
                                top: coords.top,
                                left: coords.left,
                                position: 'absolute',
                                zIndex: 9999
                            }}
                            className={cn(
                                "px-3 py-1.5 pointer-events-none",
                                "bg-zinc-900 text-white text-[11px] font-medium leading-tight rounded-lg shadow-xl",
                                "w-max max-w-[180px] whitespace-normal text-center break-words",
                                className
                            )}
                        >
                            {cleanContent}
                            <div
                                style={{ left: (side === 'top' || side === 'bottom') ? coords.arrowOffset : undefined }}
                                className={cn(
                                    "absolute border-4 border-transparent",
                                    side === 'top' && "top-full -translate-x-1/2 border-t-zinc-900 -mt-px",
                                    side === 'bottom' && "bottom-full -translate-x-1/2 border-b-zinc-900 -mb-px",
                                    side === 'left' && "left-full top-1/2 -translate-y-1/2 border-l-zinc-900 -ml-px",
                                    side === 'right' && "right-full top-1/2 -translate-y-1/2 border-r-zinc-900 -mr-px"
                                )}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </>
    );
};

export default Tooltip;
