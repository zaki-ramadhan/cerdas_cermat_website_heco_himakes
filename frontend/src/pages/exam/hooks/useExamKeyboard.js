import { useEffect } from 'react';

export const useExamKeyboard = ({ 
    exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit 
}) => {
    useEffect(() => {
        const handleKeyDown = (e) => {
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
            } else if (['a', 'b', 'c', 'd'].includes(key) && exam.currentQuestion?.options) {
                const mapKeyToIdx = { 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
                const optIdx = mapKeyToIdx[key];
                if (exam.currentQuestion.options[optIdx]) exam.handleOptionSelect(exam.currentQuestion.id, exam.currentQuestion.options[optIdx].id);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [exam, isConfirmOpen, isViolationModalOpen, isLowLightLockOpen, isOfflineLockOpen, handleManualSubmit]);
};
