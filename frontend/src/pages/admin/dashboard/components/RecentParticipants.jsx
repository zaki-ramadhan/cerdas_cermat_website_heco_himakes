import React from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";

const RecentParticipants = ({
	data = [],
	loading,
	isFetching,
	isInitialized,
	isError,
	navigate,
	handleCopy,
}) => {
	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h2 className="text-lg font-bold text-zinc-900">
					Aktivitas
					Peserta
					Terbaru
				</h2>
				<Button
					variant="ghost"
					size="sm"
					onClick={() =>
						navigate(
							"/admin/participants",
						)
					}
					className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider"
				>
					Lihat
					Semua
				</Button>
			</div>
			{data.length >
				0 ||
			loading ? (
				<AdminTable
					activeTab="dashboard"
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
						data
					}
					currentPage={
						1
					}
					itemsPerPage={
						5
					}
					onDetail={(
						item,
					) =>
						navigate(
							"/admin/participants",
							{
								state: {
									initialSearch: item.name,
									selectedItem: item,
								},
							},
						)
					}
					onCopy={(
						text,
					) =>
						handleCopy(
							text,
							"Kode Akses",
						)
					}
				/>
			) : (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-12 text-center">
					<div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
						<Users className="w-6 h-6 text-zinc-300" />
					</div>
					<p className="text-sm font-bold text-zinc-900">
						Belum
						Ada
						Aktivitas
						Peserta
					</p>
					<p className="text-xs text-zinc-500 mt-1">
						Aktivitas
						pengerjaan
						ujian
						akan
						muncul
						di
						sini.
					</p>
				</div>
			)}
		</div>
	);
};

export default RecentParticipants;
