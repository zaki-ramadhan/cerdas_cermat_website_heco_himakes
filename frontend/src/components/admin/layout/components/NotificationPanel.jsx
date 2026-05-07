import React, { useState } from "react";
import { Bell, Loader2, ShieldAlert, Info, ChevronUp, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import DOMPurify from "dompurify";
import { useNavigate } from "react-router";
import { Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

const formatNotificationTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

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

const NotificationPanel = ({
    notifications, setNotifications, unreadCount,
    isNotifLoading, markAllAsRead,
    showNotifPanel, setShowNotifPanel, notifRef
}) => {
    const navigate = useNavigate();
    const [expandUnread, setExpandUnread] = useState(false);
    const [expandRead, setExpandRead] = useState(false);

    const unreadNotifications = notifications.filter(n => !n.is_read);
    const readNotifications = notifications.filter(n => n.is_read);

    const renderNotifItem = (n, isRead) => (
        <div
            key={n.id}
            onClick={() => {
                if (!isRead) markAllAsRead();
                setShowNotifPanel(false);
                navigate(n.url);
            }}
            className={cn(
                "p-5 md:p-4 transition-all flex gap-4 md:gap-3 items-start group cursor-pointer relative",
                !isRead ? "hover:bg-blue-50/40" : "hover:bg-zinc-50"
            )}
        >
            <div className={cn(
                "w-10 h-10 md:w-9 md:h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm",
                isRead ? "bg-zinc-100 text-zinc-400 grayscale opacity-60" :
                (n.type === "violation" ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500")
            )}>
                {n.type === "violation" ? <ShieldAlert size={18} className="md:w-3.5 md:h-3.5" /> : <Info size={18} className="md:w-3.5 md:h-3.5" />}
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex justify-between items-start gap-3 mb-1">
                    <p className={cn("text-sm md:text-xs leading-snug line-clamp-2 pr-1", !isRead ? "font-bold text-zinc-900" : "font-semibold text-zinc-500")}>
                        {n.title}
                    </p>
                    <span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap px-1.5 py-0.5">
                        {formatNotificationTime(n.time)}
                    </span>
                </div>
                <p
                    className={cn("text-sm md:text-[11px] leading-relaxed line-clamp-3 mb-1.5", !isRead ? "text-zinc-600" : "text-zinc-400")}
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.message) }}
                />
                <p className={cn("text-[10px] font-medium uppercase", !isRead ? "text-zinc-400" : "text-zinc-300")}>
                    {n.time ? format(new Date(n.time), "d MMM yyyy • HH:mm", { locale: id }) : "-"}
                </p>
            </div>
        </div>
    );

    return (
        <div className="relative" ref={notifRef}>
            <button
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                className={cn(
                    "w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer relative group z-10",
                    showNotifPanel ? "bg-zinc-100 text-zinc-900 shadow-inner" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100"
                )}
            >
                <Tooltip content="Notifikasi Sistem" side="bottom">
                    <div className="flex items-center justify-center w-full h-full relative">
                        <Bell size={20} className={cn("transition-transform group-active:scale-90", showNotifPanel && "fill-current")} />
                        {unreadCount > 0 && (
                            <span className="absolute top-0 right-0 min-w-[18px] h-4.5 px-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-in zoom-in duration-300 shadow-sm translate-x-1 -translate-y-1">
                                {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                        )}
                    </div>
                </Tooltip>
            </button>

            <AnimatePresence>
                {showNotifPanel && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowNotifPanel(false)} className="fixed inset-0 bg-zinc-900/20 backdrop-blur-[2px] z-40 md:hidden" />
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="fixed md:absolute top-20 md:top-full left-auto right-4 w-[300px] md:w-[22rem] bg-white border border-zinc-200 shadow-md rounded-2xl overflow-hidden z-50 origin-top md:origin-top-right"
                        >
                            <div className="px-5 py-3 md:px-4 md:py-2.5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50 relative z-20">
                                <div className="flex items-center gap-2">
                                    <h4 className="text-sm md:text-xs font-bold text-zinc-900 uppercase tracking-tight">Pusat Notifikasi</h4>
                                    {isNotifLoading && <Loader2 size={12} className="animate-spin text-zinc-400" />}
                                </div>
                                {unreadCount > 0 && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); markAllAsRead(); }}
                                        disabled={isNotifLoading}
                                        className="text-xs md:text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer p-1 relative z-30 disabled:opacity-50"
                                    >
                                        Tandai Semua Dibaca
                                    </button>
                                )}
                            </div>
                            <div className="max-h-[60vh] md:max-h-[400px] overflow-y-auto custom-scrollbar bg-white">
                                {notifications.length === 0 ? (
                                    <div className="p-14 md:p-10 text-center">
                                        <div className="w-16 h-16 md:w-12 md:h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100">
                                            <Bell size={20} className="text-zinc-200" />
                                        </div>
                                        <p className="text-base md:text-sm font-bold text-zinc-900">Kotak Masuk Kosong</p>
                                        <p className="text-sm md:text-xs text-zinc-500 font-medium px-4">Belum ada aktivitas terbaru.</p>
                                        <p className="text-[10px] text-zinc-400 font-medium px-6 mt-2">ℹ️ Notifikasi otomatis dihapus setelah 24 jam</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-zinc-50">
                                        {unreadNotifications.length > 0 && (
                                            <div className="bg-blue-50/5">
                                                <div className="px-5 py-2 md:px-4 md:py-1.5 bg-blue-50/30 border-b border-blue-100/50 sticky top-0 z-10 backdrop-blur-md">
                                                    <p className="text-xs md:text-[10px] font-bold text-blue-600 uppercase tracking-tight">Terbaru ({unreadNotifications.length})</p>
                                                </div>
                                                {(expandUnread ? unreadNotifications : unreadNotifications.slice(0, 3)).map(n => renderNotifItem(n, false))}
                                                {unreadNotifications.length > 3 && (
                                                    <button
                                                        onClick={() => setExpandUnread(!expandUnread)}
                                                        className="w-full py-2.5 md:py-2 text-[10px] font-bold text-blue-500 hover:text-blue-600 bg-blue-50/30 hover:bg-blue-50/50 transition-colors uppercase tracking-widest border-t border-blue-100/30 flex items-center justify-center gap-2"
                                                    >
                                                        {expandUnread ? <>Sembunyikan <ChevronUp size={12} /></> : <>Lihat {unreadNotifications.length - 3} Lainnya <ChevronDown size={12} /></>}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                        {readNotifications.length > 0 && (
                                            <div className={unreadNotifications.length > 0 ? "border-t-4 border-zinc-100" : ""}>
                                                <div className="px-5 py-2 md:px-4 md:py-1.5 bg-zinc-50 border-b border-zinc-100 sticky top-0 z-10">
                                                    <p className="text-xs md:text-[10px] font-bold text-zinc-400 uppercase tracking-tight">Sudah Dibaca ({readNotifications.length})</p>
                                                </div>
                                                {(expandRead ? readNotifications : readNotifications.slice(0, 3)).map(n => renderNotifItem(n, true))}
                                                {readNotifications.length > 3 && (
                                                    <button
                                                        onClick={() => setExpandRead(!expandRead)}
                                                        className="w-full py-2.5 md:py-2 text-[10px] font-bold text-zinc-400 hover:text-zinc-600 bg-zinc-50/50 hover:bg-zinc-50 transition-colors uppercase tracking-widest border-t border-zinc-100 flex items-center justify-center gap-2"
                                                    >
                                                        {expandRead ? <>Sembunyikan <ChevronUp size={12} /></> : <>Lihat {readNotifications.length - 3} Lainnya <ChevronDown size={12} /></>}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="px-4 py-2.5 md:py-2 bg-zinc-50/50 border-t border-zinc-300">
                                <button onClick={() => setNotifications([])} className="w-full text-xs md:text-[11px] font-bold text-zinc-400 hover:text-zinc-600 uppercase py-2 transition-all cursor-pointer active:scale-95 text-center">
                                    Bersihkan Notifikasi
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationPanel;
