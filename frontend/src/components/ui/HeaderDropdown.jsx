import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/utils';

export const HeaderDropdown = ({ trigger, children, className, align = 'right' }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const containerRef = React.useRef(null);

    React.useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={containerRef}>
            <div onClick={() => setIsOpen(!isOpen)}>
                {trigger(isOpen)}
            </div>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className={cn(
                            "absolute top-full mt-2 bg-white border border-zinc-200 shadow-xl rounded-2xl overflow-hidden z-50",
                            align === 'right' ? "right-0 origin-top-right" : "left-0 origin-top-left",
                            className
                        )}
                    >
                        {typeof children === 'function' ? children(() => setIsOpen(false)) : children}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
