import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { ShieldAlert } from "lucide-react";
import api from "@/api/axios";

export const useAdminNotifications = (user) => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isNotifLoading, setIsNotifLoading] = useState(false);
    const [showNotifPanel, setShowNotifPanel] = useState(false);
    const notifRef = useRef(null);
    const lastNotifiedIdRef = useRef(null);

    const fetchNotifications = useCallback(async () => {
        try {
            const res = await api.get("/admin/notifications");
            const newItems = res.data.items || [];
            setNotifications(newItems);
            setUnreadCount(res.data.unread_count || 0);

            if (localStorage.getItem("token")) {
                api.post("/admin/ping").catch(() => {});
            }

            if (newItems.length > 0) {
                const latest = newItems[0];
                if (latest.id !== lastNotifiedIdRef.current && !latest.is_read && latest.type === "violation") {
                    toast.error(
                        <div className="text-left cursor-pointer" onClick={() => { navigate(latest.url); toast.dismiss(); }}>
                            <p className="font-bold text-xs uppercase tracking-wider mb-1 text-red-600 flex items-center gap-1.5">
                                <ShieldAlert size={12} /> Pelanggaran Baru!
                            </p>
                            <div className="text-sm font-medium text-zinc-800 leading-snug" dangerouslySetInnerHTML={{ __html: latest.message }} />
                            <p className="text-[10px] text-zinc-400 mt-1 font-bold uppercase tracking-tighter">Klik untuk periksa detail</p>
                        </div>,
                        { position: "bottom-right", autoClose: 8000, icon: false, className: "border-l-4 border-red-600 shadow-xl" }
                    );
                }
                lastNotifiedIdRef.current = latest.id;
            }
        } catch (err) {
            if (err.response?.status !== 401 && err.response?.status !== 403) console.error("Failed to fetch notifications");
        }
    }, [navigate]);

    const markAllAsRead = async () => {
        const previousCount = unreadCount;
        const previousNotifications = notifications;
        setUnreadCount(0);
        setNotifications([]);
        setIsNotifLoading(true);
        try {
            await api.post("/admin/notifications/read");
            toast.success("Semua notifikasi dibersihkan", { position: "top-center", autoClose: 1500 });
        } catch (err) {
            setUnreadCount(previousCount);
            setNotifications(previousNotifications);
            console.error(err);
        } finally {
            setIsNotifLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchNotifications();
        }
    }, [user, fetchNotifications]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setShowNotifPanel(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return {
        notifications,
        setNotifications,
        unreadCount,
        isNotifLoading,
        markAllAsRead,
        showNotifPanel,
        setShowNotifPanel,
        notifRef
    };
};
