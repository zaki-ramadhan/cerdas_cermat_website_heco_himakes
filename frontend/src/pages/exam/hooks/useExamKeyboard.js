import { useEffect } from 'react';

export const useExamKeyboard = ({ 
    exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit 
}) => {
    useEffect(() => {
        const handleKeyDown = (e) => {
            const targetTag = e.target?.tagName?.toLowerCase();
            const isTypingContext = ['input', 'textarea', 'select'].includes(targetTag) || e.target?.isContentEditable;
            if (isTypingContext) return;
            if (exam.loading || exam.submitting || exam.isDisqualified || isConfirmOpen || isViolationModalOpen || isLowLightLockOpen || isOfflineLockOpen || exam.isDownloadModalOpen) return;
            const key = e.key.toLowerCase();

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
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit]);
};
