import { useEffect } from 'react';

export const useExamKeyboard = ({ 
    exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit, onScreenshotAttempt = null
}) => {
    useEffect(() => {
        const isScreenshotShortcut = (event) => {
            const key = event.key?.toLowerCase?.() || '';

            return (
                event.key === 'PrintScreen' ||
                event.code === 'PrintScreen' ||
                ((event.metaKey || event.ctrlKey) && event.shiftKey && ['3', '4', '5', 's'].includes(key))
            );
        };

        const handleScreenshotAttempt = (e) => {
            if (!onScreenshotAttempt || !isScreenshotShortcut(e)) return false;
            e.preventDefault();
            onScreenshotAttempt();
            return true;
        };

        const handleKeyDown = (e) => {
            const targetTag = e.target?.tagName?.toLowerCase();
            const isTypingContext = ['input', 'textarea', 'select'].includes(targetTag) || e.target?.isContentEditable;
            if (isTypingContext) return;
            if (exam.loading || exam.submitting || exam.isDisqualified || isConfirmOpen || isViolationModalOpen || isLowLightLockOpen || isOfflineLockOpen) return;
            const key = e.key.toLowerCase();

            if (handleScreenshotAttempt(e)) {
                return;
            }

            if (key === 'arrowright' || key === 'enter') {
                e.preventDefault();
                if (exam.currentIdx < exam.questions.length - 1) {
                    exam.setCurrentIdx(prev => prev + 1);
                } else if (key === 'enter') {
                    handleManualSubmit();
                }
            } else if (key === 'arrowleft') {
                e.preventDefault();
                if (exam.currentIdx > 0) {
                    exam.setCurrentIdx(prev => prev - 1);
                }
            } else if (key === ' ') {
                e.preventDefault();
                exam.handleToggleFlag();
            } else if (/^[a-z]$/.test(key) && exam.currentQuestion?.options) {
                const optIdx = key.charCodeAt(0) - 97;
                if (optIdx >= 0 && exam.currentQuestion.options[optIdx]) {
                    exam.handleOptionSelect(exam.currentQuestion.id, exam.currentQuestion.options[optIdx].id);
                }
            }
        };

        const handleKeyUp = (e) => {
            const targetTag = e.target?.tagName?.toLowerCase();
            const isTypingContext = ['input', 'textarea', 'select'].includes(targetTag) || e.target?.isContentEditable;
            if (isTypingContext) return;
            if (exam.loading || exam.submitting || exam.isDisqualified || isConfirmOpen || isViolationModalOpen || isLowLightLockOpen || isOfflineLockOpen) return;

            handleScreenshotAttempt(e);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit, onScreenshotAttempt]);
};
