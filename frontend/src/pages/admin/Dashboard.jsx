import React, { useState } from "react";
import { useOutletContext } from "react-router";

import AdminTable from "@/components/admin/AdminTable";
import DetailModal from "@/components/admin/DetailModal";

import DashboardStats from "./dashboard/components/DashboardStats";
import DashboardToolbar from "./dashboard/components/DashboardToolbar";
import AdminGuide from "./dashboard/components/AdminGuide";
import AdminActivityLog from "./dashboard/components/AdminActivityLog";
import RecentParticipants from "./dashboard/components/RecentParticipants";

import { useDashboardLogic } from "./dashboard/useDashboardLogic";

const AdminDashboard = () => {
    const { user, askConfirmation } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const {
        stats, loading, isFetching, isError: error, data: recentParticipants,
        fetchData: fetchDashboardData, handleSendResults, handleExportCSV,
        hasActiveTask, navigate, handleCopy, isInitialized, isProcessing
    } = useDashboardLogic();

    const activityLogs = stats.recent_logs || [];

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    return (
        <div className="flex flex-col gap-8 p-4 md:p-8 min-h-[calc(100vh-80px)] bg-zinc-50/30">
            <div className="space-y-6">
                <DashboardToolbar
                    loading={loading || isFetching}
                    fetchData={fetchDashboardData}
                    handleExportCSV={handleExportCSV}
                    handleSendResults={handleSendResults}
                    hasActiveTask={hasActiveTask}
                />

                <DashboardStats
                    stats={stats}
                    loading={loading || isFetching}
                    user={user}
                    navigate={navigate}
                    isError={error}
                />
            </div>

            <div className="flex flex-col gap-8">
                <RecentParticipants
                    data={recentParticipants}
                    loading={loading}
                    isFetching={isFetching}
                    isInitialized={isInitialized}
                    isError={error}
                    navigate={navigate}
                    handleCopy={handleCopy}
                    onDetail={handleDetail}
                />

                <AdminActivityLog
                    logs={activityLogs}
                    loading={loading}
                    isFetching={isFetching}
                    isInitialized={isInitialized}
                    isError={error}
                    navigate={navigate}
                />

                <AdminGuide navigate={navigate} />
            </div>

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