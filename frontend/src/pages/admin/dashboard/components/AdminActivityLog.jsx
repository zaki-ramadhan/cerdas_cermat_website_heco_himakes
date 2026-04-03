import React from "react";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";

const AdminActivityLog = ({ logs = [], loading, isFetching, isInitialized, isError, navigate }) => {
	const recentLogs = logs;

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h2 className="text-lg font-bold text-zinc-900">
					Aktivitas
					Administrator
					Terbaru
				</h2>
				<Button
					variant="ghost"
					size="sm"
					onClick={() =>
						navigate(
							"/admin/audit-logs",
						)
					}
					className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider"
				>
					Lihat
					Semua
				</Button>
			</div>
			{recentLogs.length >
				0 ||
			loading ? (
				<AdminTable
					activeTab="audit-logs"
					loading={
						loading
					}
					isFetching={
						isFetching
					}
					isInitialized={
						isInitialized
					}
					error={
						isError
					}
					data={
						recentLogs
					}
					currentPage={
						1
					}
					itemsPerPage={
						5
					}
				/>
			) : (
				<div className="min-h-80 grid place-content-center bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 text-center">
					<div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
						<ClipboardList className="w-6 h-6 text-zinc-300" />
					</div>
					<p className="text-sm font-bold text-zinc-900">
						Log
						Aktivitas
						Kosong
					</p>
					<p className="text-xs text-zinc-500 mt-1">
						Setiap
						tindakan
						admin
						akan
						tercatat
						di
						sini
						secara
						otomatis.
					</p>
				</div>
			)}
		</div>
	);
};

export default AdminActivityLog;
