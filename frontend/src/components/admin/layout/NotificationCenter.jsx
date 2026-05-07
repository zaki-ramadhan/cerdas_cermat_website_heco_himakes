import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { Bell, ShieldAlert, Info, Loader2 } from "lucide-react";
import DOMPurify from "dompurify";
import { toast } from "react-toastify";
import api from "@/api/axios";
import echo from "@/api/echo";
import { cn } from "@/utils/utils";
import { Tooltip, HeaderDropdown } from "@/components/ui";
import StateDisplay from "@/components/admin/StateDisplay";

const formatNotificationTime = (value) => {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSeconds < 60) return "baru saja";

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} hari lalu`;

    const diffWeeks = Math.floor(diffDays / 7);
    if (diffDays < 30) return `${diffWeeks} mgg lalu`;

    const diffMonths = Math.floor(diffDays / 30);
    if (diffDays < 365) return `${diffMonths} bln lalu`;

    const diffYears = Math.floor(diffDays / 365);
    return `${diffYears} thn lalu`;
};

const NotificationCenter = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const lastNotifiedIdRef = useRef(null);

    const fetchNotifications = useCallback(async () => {
        if (!localStorage.getItem("token")) return;
        try {
            const res = await api.get("/admin/notifications");
            const newItems = res.data.items || [];
            setNotifications(newItems);
            setUnreadCount(res.data.unread_count || 0);

            if (newItems.length > 0) {
                const latest = newItems[0];
                if (latest.id !== lastNotifiedIdRef.current && !latest.is_read && latest.type === "violation") {
                    toast.error(
                        <div className="text-left cursor-pointer" onClick={() => { navigate(latest.url); toast.dismiss(); }}>
                            <p className="font-bold text-xs uppercase tracking-wider mb-1 text-red-600 flex items-center gap-1.5"><ShieldAlert size={12} /> Pelanggaran Baru!</p>
                            <div className="text-sm font-medium text-zinc-800 leading-snug" dangerouslySetInnerHTML={{ __html: latest.message }} />
                        </div>,
                        { position: "top-right", autoClose: 8000, icon: false, toastId: `violation-${latest.id}` }
                    );
                }
                lastNotifiedIdRef.current = latest.id;
            }
        } catch (err) {
            console.error("Failed to fetch notifications");
        }
    }, [navigate]);

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        if (!localStorage.getItem("token")) return;

        const channel = echo.private('admin-notifications')
            .listen('.violation.logged', fetchNotifications)
            .listen('.participant.registered', fetchNotifications)
            .listen('.email.progress', fetchNotifications)
            .listen('.database.changed', fetchNotifications);

        return () => {
            channel.stopListening('.violation.logged');
            channel.stopListening('.participant.registered');
            channel.stopListening('.email.progress');
            channel.stopListening('.database.changed');
            echo.leaveChannel('admin-notifications');
        };
    }, [fetchNotifications]);

    const markAllAsRead = async () => {
        const previousCount = unreadCount;
        const previousNotifications = notifications;
        setUnreadCount(0);
        setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
        setIsLoading(true);
        try {
            await api.post("/admin/notifications/read");
            toast.success("Notifikasi ditandai sudah dibaca", { autoClose: 1500 });
        } catch (err) {
            setUnreadCount(previousCount);
            setNotifications(previousNotifications);
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <HeaderDropdown
            className="w-[22rem]"
            trigger={(isOpen) => (
                <Tooltip content="Notifikasi Sistem" side="bottom">
                    <button className={cn("w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer relative group", isOpen ? "bg-zinc-100 text-zinc-900 shadow-inner" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100")}>
                        <Bell size={20} className={cn("transition-transform group-active:scale-90", isOpen && "fill-current")} />
                        {unreadCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 min-w-4.5 h-4.5 px-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                                {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                        )}
                    </button>
                </Tooltip>
            )}
        >
            {(close) => (
                <>
                    <div className="px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                        <h4 className="text-xs font-bold text-zinc-900 uppercase">Pusat Notifikasi</h4>
                        {unreadCount > 0 && <button onClick={markAllAsRead} className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">Bersihkan Semua</button>}
                    </div>
                    <div className="max-h-100 overflow-y-auto custom-scrollbar">
                        {isLoading ? (
                            <div className="py-12 flex justify-center"><Loader2 size={24} className="animate-spin text-zinc-300" /></div>
                        ) : notifications.length === 0 ? (
                            <div className="py-8">
                                <StateDisplay
                                    type="empty"
                                    title="Kotak Masuk Kosong"
                                    description="Belum ada notifikasi baru untuk saat ini."
                                    size="sm"
                                />
                            </div>
                        ) : (
                            <div className="divide-y divide-zinc-50">
                                {notifications.map(n => (
                                    <div key={n.id} onClick={() => { close(); navigate(n.url); }} className={cn("p-4 flex gap-3 items-start cursor-pointer hover:bg-zinc-50", !n.is_read && "bg-blue-50/20")}>
                                        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5", n.type === "violation" ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500")}>
                                            {n.type === "violation" ? <ShieldAlert size={16} /> : <Info size={16} />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex justify-between items-start gap-3">
                                                <p className="text-xs font-bold text-zinc-900 line-clamp-2 pr-1">{n.title}</p>
                                                <span className="text-[10px] text-zinc-400 whitespace-nowrap">{formatNotificationTime(n.time)}</span>
                                            </div>
                                            <p className="text-[11px] text-zinc-600 line-clamp-2 mt-0.5" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.message) }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </HeaderDropdown>
    );
};

export default NotificationCenter;
