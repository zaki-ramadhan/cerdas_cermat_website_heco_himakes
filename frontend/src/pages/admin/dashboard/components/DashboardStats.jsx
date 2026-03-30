import React from "react";
import {
	Users,
	Activity,
	CheckCircle2,
	ShieldAlert,
	Target,
	Shapes,
	Zap,
	UserCheck,
	ClipboardList,
} from "lucide-react";
import StatCard from "@/components/admin/StatCard";

const DashboardStats = ({ stats, loading, isError, user, navigate }) => {
	const coreStats = [
		{
			label: "Total Peserta",
			value: stats.total_participants,
			icon: Users,
			color: "blue",
			path: "/admin/participants",
			info: "Total peserta yang terdaftar.",
		},
		{
			label: "Ujian Aktif",
			value: stats.active_exams,
			icon: Activity,
			color: "amber",
			path: "/admin/participants?status=in_progress",
			info: "Peserta sedang ujian saat ini.",
		},
		{
			label: "Selesai",
			value: stats.completed_exams,
			icon: CheckCircle2,
			color: "green",
			path: "/admin/results",
			info: "Daftar hasil dan nilai ujian peserta.",
		},
		{
			label: "Pelanggaran",
			value: stats.violation_count,
			icon: ShieldAlert,
			color: "red",
			path: "/admin/violations",
			info: "Peserta yang terdeteksi curang.",
		},
		{
			label: "Skor Rata-rata",
			value: stats.average_score,
			icon: Target,
			color: "indigo",
			info: "Rata-rata nilai dari peserta selesai.",
			suffix: "Poin",
		},
		{
			label: "Kode Akses",
			value: stats.total_access_codes,
			icon: Zap,
			color: "amber",
			path: "/admin/access-codes",
			info: "Total token/kode akses yang tersedia.",
		},
		{
			label: "Total Soal",
			value: stats.total_questions,
			icon: Shapes,
			color: "zinc",
			path: "/admin/questions",
			info: "Seluruh soal di bank soal.",
		},
	];

	const adminStats = [
		{
			label: "Total Admin",
			value: stats.total_admins || 0,
			icon: UserCheck,
			color: "cyan",
			path: "/admin/admins",
			info: "Jumlah administrator.",
		},
		{
			label: "Log Aktivitas",
			value: stats.total_logs,
			icon: ClipboardList,
			color: "slate",
			path: "/admin/audit-logs",
			info: "Rekaman jejak aktivitas sistem.",
		},
	];

	const renderList = (list) =>
		list.map((item) => (
			<StatCard
				key={
					item.label
				}
				{...item}
				{...(item.path ? { onClick: () => navigate?.(item.path) } : {})}
				loading={
					loading
				}
				error={
					isError
				}
			/>
		));

	return (
		<div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
			{renderList(
				coreStats,
			)}
			{user?.role ===
				"super_admin" &&
				renderList(
					adminStats,
				)}
		</div>
	);
};

export default DashboardStats;
