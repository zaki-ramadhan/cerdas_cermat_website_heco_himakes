import { useEffect } from 'react';

export const useEscapeToClose = (isOpen, onClose, { disabled = false } = {}) => {
    useEffect(() => {
        if (!isOpen || disabled || typeof onClose !== 'function') {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key !== 'Escape') return;
            onClose();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, disabled]);
};

export default useEscapeToClose;
