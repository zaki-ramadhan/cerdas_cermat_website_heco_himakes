import { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import echo from "@/api/echo";

/**
 * Custom Hook for Dashboard Real-time synchronization.
 */
export const useDashboardRealtime = (setStats, setData, setIsProcessing) => {
    const progressToastId = useRef(null);

    useEffect(() => {
        const statsChannel = echo.private('dashboard-stats');

        statsChannel.listen('.stats.updated', (event) => {
            setStats(event.stats);
            const cached = sessionStorage.getItem('admin_dashboard_cache');
            if (cached) {
                const parsed = JSON.parse(cached);
                sessionStorage.setItem('admin_dashboard_cache', JSON.stringify({ ...parsed, stats: event.stats }));
            }
        }).listen('.participant.finished', (event) => {
            setData(prev => {
                const newList = [event.participant, ...prev.filter(p => p.id !== event.participant.id)].slice(0, 5);
                const cached = sessionStorage.getItem('admin_dashboard_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    sessionStorage.setItem('admin_dashboard_cache', JSON.stringify({ ...parsed, data: newList }));
                }
                return newList;
            });
        });

        const notifChannel = echo.private('admin-notifications');

        const handleProgress = (event) => {
            const { current, total, message, type } = event.data;

            if (type === 'result' || type === 'access_code') {
                const isOngoing = current < total;
                setIsProcessing(isOngoing);

                if (!progressToastId.current) {
                    progressToastId.current = toast.info(message, {
                        autoClose: false,
                        closeOnClick: false,
                        draggable: false,
                        position: "bottom-right",
                        progress: total > 0 ? (current / total) : 0,
                    });
                } else {
                    toast.update(progressToastId.current, {
                        render: message,
                        type: isOngoing ? "info" : "success",
                        autoClose: isOngoing ? false : 5000,
                        progress: total > 0 ? (current / total) : 1,
                    });

                    if (!isOngoing) {
                        progressToastId.current = null;
                    }
                }
            }
        };

        notifChannel.listen('.email.progress', handleProgress);

        return () => {
            statsChannel.stopListening('.stats.updated').stopListening('.participant.finished');
            notifChannel.stopListening('.email.progress');
        };
    }, [setStats, setData, setIsProcessing]);
};
