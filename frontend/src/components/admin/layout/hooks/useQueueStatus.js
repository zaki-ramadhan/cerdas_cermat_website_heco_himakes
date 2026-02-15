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
            const isActive = res.data.active_jobs > 0;
            
            if (hasActiveTask && !isActive) {
                setShowSuccessAlert(true);
                setIsTaskAlertVisible(false);
                setTimeout(() => setShowSuccessAlert(false), 10000);
            }
            if (isActive && !hasActiveTask) {
                setIsTaskAlertVisible(true);
                setShowSuccessAlert(false);
            }
            
            setHasActiveTask(isActive);
            setActiveJobsCount(res.data.active_jobs);
        } catch (err) {
            if (err.response?.status !== 401 && err.response?.status !== 403) {
                console.error("Failed to fetch queue status");
            }
        }
    }, [hasActiveTask]);

    useEffect(() => {
        checkQueueStatus();
        const interval = setInterval(checkQueueStatus, 3000);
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
