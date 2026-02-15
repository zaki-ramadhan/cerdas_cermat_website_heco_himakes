import React, { useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { toast } from "react-toastify";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui";
import AdminSidebar from "@/components/admin/AdminSidebar";
import ConfirmModal from "@/components/ConfirmModal";

// Modular Layout Components
import GlobalSearch from "./layout/GlobalSearch";
import NotificationCenter from "./layout/NotificationCenter";
import TaskAlertCenter from "./layout/TaskAlertCenter";

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // UI States
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // Confirmation Modal State
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: "", message: "", type: "danger" });

    // Process Info State (passed to Outlet context)
    const [showInfoAlert, setShowInfoAlert] = useState(false);
    const [infoMessage, setInfoMessage] = useState("");

    const activeTab = location.pathname.split("/").pop() || "dashboard";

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

    const showProcessInfo = (msg) => {
        setInfoMessage(msg);
        setShowInfoAlert(true);
        setTimeout(() => setShowInfoAlert(false), 12000);
    };

    const handleCopy = (text, label = "Teks") => {
        navigator.clipboard.writeText(text);
        toast.success(
            <div className="text-left text-sm font-medium">
                {label} berhasil disalin!<br />Tersimpan di clipboard.
            </div>,
            { position: "top-center", autoClose: 2000 }
        );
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
                <header className="h-16 border-b border-zinc-200 px-4 md:px-8 flex items-center justify-between bg-white shrink-0 z-40">
                    <div className="flex items-center gap-4 flex-1">
                        <button onClick={() => navigate("/admin")} className="md:hidden">
                            <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                        </button>
                        <GlobalSearch />
                    </div>

                    <div className="flex items-center gap-2">
                        <NotificationCenter />
                        <Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(true)} className="md:hidden">
                            <Menu size={20} />
                        </Button>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto scroll-smooth">
                    <div className="max-w-7xl mx-auto">
                        <Outlet
                            context={{
                                user,
                                askConfirmation,
                                showProcessInfo,
                                handleCopy,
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
                onClose={() => setIsConfirmOpen(false)}
                onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }}
                {...confirmConfig}
            />
        </div>
    );
};

export default AdminLayout;
