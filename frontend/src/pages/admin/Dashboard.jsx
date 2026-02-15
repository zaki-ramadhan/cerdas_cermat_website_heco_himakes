import React, { useState } from "react";
import { useOutletContext } from "react-router";

import AdminTable from "@/components/admin/AdminTable";
import DetailModal from "@/components/admin/DetailModal";

// Modular Components
import DashboardStats from "./dashboard/components/DashboardStats";
import DashboardToolbar from "./dashboard/components/DashboardToolbar";
import AdminGuide from "./dashboard/components/AdminGuide";
import AdminActivityLog from "./dashboard/components/AdminActivityLog";
import RecentParticipants from "./dashboard/components/RecentParticipants";
import BackToTopButton from "./dashboard/components/BackToTopButton";

// Logic Hook
import { useDashboardLogic } from "./dashboard/useDashboardLogic";

const AdminDashboard = () => {
    const { user, askConfirmation } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const {
        stats, loading, isError: error, data: recentParticipants,
        fetchData: fetchDashboardData, isAutoRefresh: isRefreshing,
        countdown, toggleAutoRefresh, handleSendResults, handleExportCSV,
        hasActiveTask, scrollToTop, showScrollTop, navigate, handleCopy,
        isInitialized
    } = useDashboardLogic();

    const activityLogs = stats.recent_logs || [];

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    return (
        <div className="flex flex-col gap-8 p-4 md:p-8 min-h-[calc(100vh-80px)] bg-zinc-50/30">
            {/* Header & Toolbar */}
            <div className="space-y-6">
                <DashboardToolbar 
                    loading={loading}
                    isAutoRefresh={isRefreshing}
                    countdown={countdown}
                    toggleAutoRefresh={toggleAutoRefresh}
                    fetchData={fetchDashboardData}
                    handleExportCSV={handleExportCSV}
                    handleSendResults={handleSendResults}
                    hasActiveTask={hasActiveTask}
                />

                {/* Statistics Cards */}
                <DashboardStats 
                    stats={stats} 
                    loading={loading} 
                    user={user}
                    navigate={navigate}
                    isError={error}
                />
            </div>

            <div className="flex flex-col gap-8">
                {/* Recent Participants Table */}
                <RecentParticipants 
                    data={recentParticipants}
                    loading={loading}
                    isInitialized={isInitialized}
                    isError={error}
                    navigate={navigate} 
                    handleCopy={handleCopy}
                    onDetail={handleDetail}
                />

                {/* Activity Logs */}
                <AdminActivityLog 
                    logs={activityLogs} 
                    loading={loading} 
                    isInitialized={isInitialized}
                    isError={error}
                    navigate={navigate}
                />

                {/* Admin Guide Section */}
                <AdminGuide navigate={navigate} />
            </div>

            {/* Back to Top */}
            <BackToTopButton show={showScrollTop} onClick={scrollToTop} />

            {/* Detail Modal */}
            <DetailModal 
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                selectedItem={selectedItem}
                activeTab="participants"
            />
        </div>
    );
};

export default AdminDashboard;