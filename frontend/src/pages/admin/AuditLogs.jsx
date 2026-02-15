import React from "react";
import { useOutletContext } from "react-router";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";

// Modular Components
import AuditLogsHeader from "./audit-logs/components/AuditLogsHeader";
import AuditLogsToolbar from "./audit-logs/components/AuditLogsToolbar";

// Modular Hooks
import { useAuditLogsData } from "./audit-logs/hooks/useAuditLogsData";

const AuditLogs = () => {
    const { user } = useOutletContext();

    // 1. Data Hook
    const {
        data, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, filterAction, setFilterAction,
        filterTarget, setFilterTarget, sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        isSortLoading, setIsSortLoading, isFilterLoading, setIsFilterLoading,
        setPendingIndicator, isInitialized
    } = useAuditLogsData();

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            <AuditLogsHeader loading={loading} onRefresh={() => fetchData(true)} />

            <AuditLogsToolbar 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterAction={filterAction} setFilterAction={setFilterAction}
                filterTarget={filterTarget} setFilterTarget={setFilterTarget}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                loading={loading}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                isFilterLoading={isFilterLoading} setIsFilterLoading={setIsFilterLoading}
                setPendingIndicator={setPendingIndicator}
            />

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 p-24 text-center">Gagal memuat data.</div>
            ) : (
                <>
                    <AdminTable 
                        activeTab="audit-logs"
                        data={data}
                        loading={loading}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                    />
                    {!loading && data.length > 0 && (
                        <div className="border-t border-zinc-100">
                            <Pagination 
                                currentPage={currentPage}
                                totalItems={totalServerItems}
                                totalPages={Math.ceil(totalServerItems / itemsPerPage)}
                                itemsPerPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                                onItemsPerPageChange={setItemsPerPage}
                            />
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default AuditLogs;