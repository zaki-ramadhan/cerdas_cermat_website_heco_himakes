import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { Bell, ShieldAlert, Info, ChevronDown, ChevronUp, Loader2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow, format } from "date-fns";
import { id } from "date-fns/locale";
import DOMPurify from "dompurify";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { Tooltip } from "@/components/ui";
import StateDisplay from "@/components/admin/StateDisplay";

const NotificationCenter = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showPanel, setShowPanel] = useState(false);
    const [expandUnread, setExpandUnread] = useState(false);
    const [expandRead, setExpandRead] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const notifRef = useRef(null);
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
                        { position: "bottom-right", autoClose: 8000, icon: false }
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
        const interval = setInterval(fetchNotifications, 30000); // Check every 30s
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) setShowPanel(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const markAllAsRead = async () => {
        setUnreadCount(0);
        setNotifications([]);
        setIsLoading(true);
        try {
            await api.post("/admin/notifications/read");
            toast.success("Notifikasi dibersihkan", { autoClose: 1500 });
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="relative" ref={notifRef}>
            <button onClick={() => setShowPanel(!showPanel)} className={cn("w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer relative group", showPanel ? "bg-zinc-100 text-zinc-900" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100")}>
                <Tooltip content="Notifikasi Sistem" side="bottom">
                    <div className="flex items-center justify-center w-full h-full relative">
                        <Bell size={20} className={cn("transition-transform group-active:scale-90", showPanel && "fill-current")} />
                        {unreadCount > 0 && (
                            <span className="absolute top-0 right-0 min-w-[18px] h-4.5 px-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white translate-x-1 -translate-y-1">
                                {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                        )}
                    </div>
                </Tooltip>
            </button>

            <AnimatePresence>
                {showPanel && (
                    <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} className="absolute top-full right-0 mt-2 w-80 bg-white border border-zinc-200 shadow-md rounded-2xl overflow-hidden z-50 origin-top-right">
                        <div className="px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                            <h4 className="text-xs font-bold text-zinc-900 uppercase">Pusat Notifikasi</h4>
                            {unreadCount > 0 && <button onClick={markAllAsRead} className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">Bersihkan Semua</button>}
                        </div>
                        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                            {notifications.length === 0 ? (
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
                                        <div key={n.id} onClick={() => { setShowPanel(false); navigate(n.url); }} className={cn("p-4 flex gap-3 items-start cursor-pointer hover:bg-zinc-50", !n.is_read && "bg-blue-50/20")}>
                                            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5", n.type === "violation" ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500")}>
                                                {n.type === "violation" ? <ShieldAlert size={16} /> : <Info size={16} />}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex justify-between items-start gap-3">
                                                    <p className="text-xs font-bold text-zinc-900 truncate">{n.title}</p>
                                                    <span className="text-[10px] text-zinc-400">{n.time ? formatDistanceToNow(new Date(n.time), { addSuffix: true, locale: id }) : ""}</span>
                                                </div>
                                                <p className="text-[11px] text-zinc-600 line-clamp-2 mt-0.5" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.message) }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationCenter;
