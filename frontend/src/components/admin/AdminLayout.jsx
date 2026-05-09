import React, { useState, useEffect, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import { flushSync } from "react-dom";
import { Menu, AlertTriangle } from "lucide-react";
import { toast } from "react-toastify";

import { useAuth } from "@/context/AuthContext";
import api from "@/api/axios";
import echo from "@/api/echo";
import { useAdminQueueStatusQuery } from "@/hooks/useAdminQueueStatusQuery";
import { Button } from "@/components/ui";
import AdminSidebar from "@/components/admin/AdminSidebar";
import ConfirmModal from "@/components/ConfirmModal";
import { cn, copyToClipboard } from "@/utils/utils";
import {
    EMAIL_PROGRESS_CLEAR_EVENT,
    EMAIL_PROGRESS_LOCAL_EVENT,
} from "@/utils/emailProgressEvents";

import GlobalSearch from "./layout/GlobalSearch";
import NotificationCenter from "./layout/NotificationCenter";
import SystemStatusDropdown from "./layout/SystemStatusDropdown";
import TaskAlertCenter from "./layout/TaskAlertCenter";

const getEmailProgressMeta = (type) => {
    switch (type) {
        case "access_code":
            return {
                noun: "email kode akses",
                preparing: "Sistem sedang menyiapkan batch email kode akses.",
                progress: "email kode akses",
            };
        case "result":
            return {
                noun: "email hasil ujian",
                preparing: "Sistem sedang menyiapkan batch email hasil ujian.",
                progress: "email hasil ujian",
            };
        case "maintenance":
            return {
                noun: "email pemeliharaan",
                preparing: "Sistem sedang menyiapkan batch email pemeliharaan.",
                progress: "email pemeliharaan",
            };
        default:
            return {
                noun: "email",
                preparing: "Sistem sedang menyiapkan batch email.",
                progress: "email",
            };
    }
};

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isConfirmLoading, setIsConfirmLoading] = useState(false);
    const [confirmLoadingActionId, setConfirmLoadingActionId] = useState(null);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: "", message: "", type: "danger" });

    const [showInfoAlert, setShowInfoAlert] = useState(false);
    const [infoMessage, setInfoMessage] = useState("");

    const [emailProgress, setEmailProgress] = useState(null);
    const queueStatus = useAdminQueueStatusQuery({ enabled: !!user });

    const activeTab = location.pathname.split("/").pop() || "dashboard";

    useEffect(() => {
        const fetchSystemStatus = async () => {
            try {
                const res = await api.get("/admin/settings");
                const data = res.data.data || res.data;

                window.dispatchEvent(new CustomEvent('admin-system-status', {
                    detail: {
                        isMaintenance: !!data.is_maintenance_mode,
                        examInactive: !data.is_exam_active,
                        duration: data.maintenance_duration || "15-30 Menit"
                    }
                }));
            } catch (err) {
                console.error("Gagal memuat status sistem admin.", err);
            }
        };
        fetchSystemStatus();
    }, []);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
        setLoggingOut(false);
        navigate("/login");
    };

    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const isLocalPreparing = emailProgress?.source === "local" && emailProgress?.stage === "preparing";
    const hasActiveTask = queueStatus.hasActiveTask || isLocalPreparing;
    const isConfirmTaskLocked = hasActiveTask && confirmConfig?.taskType === "email";

    const runConfirmAction = (action, actionId = "confirm") => {
        if (!action || isConfirmTaskLocked) return;

        flushSync(() => {
            setIsConfirmOpen(false);
            setConfirmAction(null);
        });

        window.setTimeout(async () => {
            setIsConfirmLoading(true);
            setConfirmLoadingActionId(actionId);

            try {
                await action();
            } catch (err) {
                console.error("Action failed:", err);
            } finally {
                setIsConfirmLoading(false);
                setConfirmLoadingActionId(null);
            }
        }, 0);
    };

    const showProcessInfo = (msg) => {
        setInfoMessage(msg);
        setShowInfoAlert(true);
        setTimeout(() => setShowInfoAlert(false), 12000);
    };

    const handleCopy = (text, label) => copyToClipboard(text, label);
    const emailProcessedCount = Number(emailProgress?.processed ?? emailProgress?.current ?? 0);
    const emailSentCount = Number(emailProgress?.sent ?? 0);
    const emailFailedCount = Number(emailProgress?.failed ?? 0);
    const emailProgressMeta = getEmailProgressMeta(emailProgress?.type);
    const emailProgressStage = emailProgress?.stage ?? "processing";
    const emailProgressPercent = emailProgress?.total ? Math.min(100, Math.round((emailProcessedCount / emailProgress.total) * 100)) : (emailProgressStage === "preparing" ? 10 : 0);
    const emailProgressRemaining = emailProgress?.total
        ? Math.max(0, emailProgress.total - emailProcessedCount)
        : 0;

    const progressToastId = useRef(null);

    const resetEmailProgress = () => {
        if (progressToastId.current) {
            toast.dismiss(progressToastId.current);
            progressToastId.current = null;
        }
        setEmailProgress(null);
    };

    const applyEmailProgress = (payload) => {
        const { total, current, processed, message, type, failed = 0, is_finished = false, stage = "processing" } = payload;
        setEmailProgress(payload);

        if (type !== "result" && type !== "access_code" && type !== "maintenance") {
            return;
        }

        const processedCount = Number(processed ?? current ?? 0);
        const totalCount = Number(total ?? 0);
        const failedCount = Number(failed ?? 0);
        const isPreparing = stage === "preparing";
        const isOngoing = isPreparing || (!is_finished && (totalCount === 0 || processedCount < totalCount));
        const toastType = isOngoing ? "info" : (failedCount > 0 ? "warning" : "success");

        if (!progressToastId.current) {
            progressToastId.current = toast.info(message, {
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                position: "bottom-right",
                toastId: "admin-email-progress",
            });
            return;
        }

        toast.update(progressToastId.current, {
            render: message,
            type: toastType,
            autoClose: isOngoing ? false : 5000,
        });

        if (!isOngoing) {
            setTimeout(() => {
                progressToastId.current = null;
                setEmailProgress(null);
            }, 5000);
        }
    };

    useEffect(() => {
        if (!user) return;

        const channel = echo.private('admin-notifications')
            .listen('.violation.logged', (event) => {
            })
            .listen('.email.progress', (event) => {
                applyEmailProgress(event.data);
            });

        const handleLocalEmailProgress = (event) => {
            applyEmailProgress(event.detail);
        };

        const handleLocalEmailClear = () => {
            resetEmailProgress();
        };

        window.addEventListener(EMAIL_PROGRESS_LOCAL_EVENT, handleLocalEmailProgress);
        window.addEventListener(EMAIL_PROGRESS_CLEAR_EVENT, handleLocalEmailClear);

        return () => {
            channel.stopListening('.violation.logged');
            channel.stopListening('.email.progress');
            echo.leaveChannel('admin-notifications');
            window.removeEventListener(EMAIL_PROGRESS_LOCAL_EVENT, handleLocalEmailProgress);
            window.removeEventListener(EMAIL_PROGRESS_CLEAR_EVENT, handleLocalEmailClear);
            if (progressToastId.current) toast.dismiss(progressToastId.current);
        };
    }, [user, navigate]);

    useEffect(() => {
        if (!queueStatus.hasActiveTask && emailProgress?.source === "local" && emailProgress?.stage !== "preparing") {
            const timer = window.setTimeout(() => {
                resetEmailProgress();
            }, 1500);

            return () => window.clearTimeout(timer);
        }

        return undefined;
    }, [queueStatus.hasActiveTask, emailProgress]);

    const matchEventToMessage = (type, name) => {
        switch (type) {
            case 'tab_switch': return `${name} terdeteksi meninggalkan halaman ujian.`;
            case 'window_blur': return `${name} terdeteksi membuka aplikasi lain.`;
            case 'multiple_faces': return `Terdeteksi lebih dari satu orang di kamera ${name}.`;
            case 'no_face': return `Wajah ${name} tidak terdeteksi di kamera.`;
            case 'fullscreen_exit': return `${name} keluar dari mode layar penuh.`;
            default: return `Aktivitas mencurigakan terdeteksi dari ${name}.`;
        }
    };

    return (
        <div className="flex h-screen bg-white text-zinc-900 font-sans antialiased overflow-hidden">
            <AdminSidebar
                activeTab={activeTab === "admin" ? "dashboard" : activeTab}
                setActiveTab={(tab) => navigate(tab === "dashboard" ? "/admin" : `/admin/${tab}`)}
                isCollapsed={isSidebarCollapsed}
                setIsCollapsed={setIsSidebarCollapsed}
                user={user}
                loggingOut={loggingOut}
                onLogout={() => askConfirmation(handleLogout, {
                    title: "Konfirmasi Keluar",
                    message: "Apakah Anda yakin ingin mengakhiri sesi ini?",
                    type: "danger",
                    confirmText: "Ya, Keluar Sesi",
                })}
                isMobileOpen={isMobileSidebarOpen}
                setIsMobileOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col min-w-0 relative bg-[#F4F4F5]">
                <header className="h-16 border-b border-zinc-200 bg-white shrink-0 z-40">
                    <div className="max-w-7xl mx-auto w-full h-full px-4 md:px-8 flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                            <button onClick={() => navigate("/admin")} className="md:hidden">
                                <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                            </button>
                            <GlobalSearch />
                        </div>

                        <div className="flex items-center gap-2">
                            <SystemStatusDropdown />
                            <NotificationCenter />
                            <Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(true)} className="md:hidden">
                                <Menu size={20} />
                            </Button>
                        </div>
                    </div>
                </header>

                {emailProgress && (
                    <div className="bg-white border-b border-zinc-200 shrink-0">
                        <div className="max-w-7xl mx-auto w-full px-4 md:px-8 py-2 flex flex-col gap-1 animate-in slide-in-from-top duration-300">
                            <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                                <span>{emailProgress.message}</span>
                                <span>{emailProgressStage === "preparing" ? "Menyiapkan" : `${emailProgressPercent}%`}</span>
                            </div>
                            {emailProgressStage === "preparing" ? (
                                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-medium">
                                    <span>{emailProgressMeta.preparing}</span>
                                    <span>{emailProgress?.total ? `${emailProgress.total} email target` : "Menunggu antrean siap"}</span>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-medium">
                                    <span>{emailProcessedCount}/{emailProgress.total} {emailProgressMeta.progress} diproses</span>
                                    <span>{emailProgressRemaining} tersisa di batch ini</span>
                                </div>
                            )}
                            {(emailProgress?.total > 0 || emailSentCount > 0 || emailFailedCount > 0) && (
                                <div className="text-[10px] text-zinc-400 font-medium">
                                    <div className="flex items-center justify-between gap-3 text-[11px] text-zinc-500 font-medium">
                                        <span>{emailSentCount} {emailProgressMeta.noun} diteruskan ke server email</span>
                                        <span>{emailFailedCount} gagal diproses</span>
                                    </div>
                                    {emailProgress?.type === 'result' && (
                                        <div className="mt-1">
                                            Status selesai di sini berarti email hasil ujian sudah diproses aplikasi dan diteruskan ke server email. Inbox peserta masih bisa tertunda beberapa menit atau masuk folder spam.
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-600 transition-all duration-500 ease-out"
                                    style={{ width: `${emailProgressPercent}%` }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                <main className="flex-1 overflow-y-auto scroll-smooth">
                    <div className="max-w-7xl mx-auto w-full">
                        <Outlet
                            context={{
                                user,
                                askConfirmation,
                                showProcessInfo,
                                handleCopy,
                                hasActiveTask,
                            }}
                        />
                    </div>
                </main>

                <TaskAlertCenter
                    showInfoAlert={showInfoAlert}
                    setShowInfoAlert={setShowInfoAlert}
                    infoMessage={infoMessage}
                />
            </div>

            <ConfirmModal
                isOpen={isConfirmOpen}
                onClose={() => !isConfirmLoading && setIsConfirmOpen(false)}
                isLoading={isConfirmLoading}
                confirmDisabled={isConfirmTaskLocked}
                loadingActionId={confirmLoadingActionId}
                onConfirm={() => runConfirmAction(confirmAction, "confirm")}
                extraActions={(confirmConfig.extraActions || []).map((action, index) => ({
                    ...action,
                    id: action.id ?? `extra-${index}`,
                    disabled: action.disabled || isConfirmTaskLocked,
                    onClick: () => runConfirmAction(action.action ?? action.onClick, action.id ?? `extra-${index}`),
                }))}
                {...confirmConfig}
            />
        </div>
    );
};

export default AdminLayout;
