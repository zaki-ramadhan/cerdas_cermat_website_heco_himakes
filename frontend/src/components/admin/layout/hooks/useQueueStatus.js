import { useState, useEffect, useCallback } from "react";
import api from "@/api/axios";

export const useQueueStatus = () => {
    const [hasActiveTask, setHasActiveTask] = useState(false);
    const [activeJobsCount, setActiveJobsCount] = useState(0);
    const [isTaskAlertVisible, setIsTaskAlertVisible] = useState(true);
    const [showSuccessAlert, setShowSuccessAlert] = useState(false);

    const checkQueueStatus = useCallback(async () => {
        try {
            const res = await api.get("/admin/queue-status");
            const count = res.data.active_jobs || 0;
            const isActive = count > 0;
            
            setHasActiveTask(prev => {
                if (prev && !isActive) {
                    setShowSuccessAlert(true);
                    setIsTaskAlertVisible(false);
                    setTimeout(() => setShowSuccessAlert(false), 5000);
                }
                if (!prev && isActive) {
                    setIsTaskAlertVisible(true);
                    setShowSuccessAlert(false);
                }
                return isActive;
            });

            setActiveJobsCount(count);
        } catch (err) {
            if (err.response?.status !== 401 && err.response?.status !== 403) {
                console.error("Queue status check failed");
            }
        }
    }, []);

    useEffect(() => {
        checkQueueStatus();
        
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                checkQueueStatus();
            }
        }, 15000);
        
        return () => clearInterval(interval);
    }, [checkQueueStatus]);

    return {
        hasActiveTask,
        activeJobsCount,
        isTaskAlertVisible,
        setIsTaskAlertVisible,
        showSuccessAlert,
        setShowSuccessAlert,
        checkQueueStatus
    };
};
