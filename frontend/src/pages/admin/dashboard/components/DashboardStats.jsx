import React from "react";
import {
	Users,
	Activity,
	CheckCircle2,
	ShieldAlert,
	Target,
	Shapes,
	UserCheck,
	ClipboardList,
} from "lucide-react";
import StatCard from "@/components/admin/StatCard";

const DashboardStats = ({ stats, loading, isError, user, navigate }) => {
	const coreStats = [
		{
			label: "Pendaftar",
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
			path: "/admin/participants?status=submitted",
			info: "Peserta yang sudah kirim jawaban.",
		},
		{
			label: "Pelanggar",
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
			path: "/admin/results",
			info: "Rata-rata nilai dari peserta selesai.",
			suffix: "Poin",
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
			value: stats.total_admins,
			icon: UserCheck,
			color: "cyan",
			path: "/admin/admins",
			info: "Jumlah admin sistem yang aktif.",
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
				onClick={() =>
					navigate?.(
						item.path,
					)
				}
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
