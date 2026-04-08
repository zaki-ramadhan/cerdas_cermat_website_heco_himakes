import { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import echo from "@/api/echo";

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
            const { current, total, type } = event.data;
            if (type === 'result' || type === 'access_code') {
                const isOngoing = current < total;
                setIsProcessing(isOngoing);
            }
        };

        notifChannel.listen('.participant.registered', (event) => {
            setData(prev => {
                const user = event.user;
                const newList = [user, ...prev.filter(p => p.id !== user.id)].slice(0, 5);
                return newList;
            });
        }).listen('.database.changed', (event) => {
            const forceManualFetch = true;
            window.dispatchEvent(new CustomEvent('REFRESH_ADMIN_DASHBOARD', { detail: { manual: true } }));
        }).listen('.email.progress', handleProgress);

        return () => {
            statsChannel.stopListening('.stats.updated').stopListening('.participant.finished');
            notifChannel.stopListening('.participant.registered').stopListening('.email.progress');
            echo.leaveChannel('dashboard-stats');
            echo.leaveChannel('admin-notifications');
        };
    }, [setStats, setData, setIsProcessing]);
};
