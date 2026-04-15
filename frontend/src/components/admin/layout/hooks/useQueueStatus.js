import { useEffect, useRef, useState } from "react";
import { useAdminQueueStatusQuery } from "@/hooks/useAdminQueueStatusQuery";

export const useQueueStatus = () => {
    const [isTaskAlertVisible, setIsTaskAlertVisible] = useState(true);
    const [showSuccessAlert, setShowSuccessAlert] = useState(false);
    const previousActiveStateRef = useRef(false);
    const queueStatus = useAdminQueueStatusQuery({ enabled: !!localStorage.getItem("token") });
    const hasActiveTask = queueStatus.hasActiveTask;
    const activeJobsCount = queueStatus.activeJobsCount;

    useEffect(() => {
        const wasActive = previousActiveStateRef.current;

        if (wasActive && !hasActiveTask) {
            const stateTimeoutId = window.setTimeout(() => {
                setShowSuccessAlert(true);
                setIsTaskAlertVisible(false);
            }, 0);
            const timeoutId = window.setTimeout(() => setShowSuccessAlert(false), 5000);
            previousActiveStateRef.current = hasActiveTask;
            return () => {
                window.clearTimeout(stateTimeoutId);
                window.clearTimeout(timeoutId);
            };
        }

        if (!wasActive && hasActiveTask) {
            const stateTimeoutId = window.setTimeout(() => {
                setIsTaskAlertVisible(true);
                setShowSuccessAlert(false);
            }, 0);
            previousActiveStateRef.current = hasActiveTask;
            return () => window.clearTimeout(stateTimeoutId);
        }

        previousActiveStateRef.current = hasActiveTask;
        return undefined;
    }, [hasActiveTask]);

    return {
        hasActiveTask,
        activeJobsCount,
        isTaskAlertVisible,
        setIsTaskAlertVisible,
        showSuccessAlert,
        setShowSuccessAlert,
        checkQueueStatus: queueStatus.refetch
    };
};
