import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const DashboardToolbar = ({
	loading,
	fetchData,
	handleExportCSV,
	handleSendResults,
	hasActiveTask,
}) => {
	return (
		<AdminPageHeader
			title="Panel Pemantauan"
			description="Sistem Kontrol & Manajemen HECO by Himakes"
		>
			<HeaderActions>
				<HeaderActions.Refresh 
					loading={loading}
					onClick={() => fetchData(true)}
				/>
				<HeaderActions.Export 
					onClick={handleExportCSV}
					loading={loading}
					tooltip="Ekspor Data Peserta ke Excel"
				/>
				<HeaderActions.Send 
					onClick={handleSendResults}
					loading={loading}
					disabled={hasActiveTask}
					tooltip={hasActiveTask ? "Proses pengiriman sedang berjalan..." : "Kirim Hasil ke Email Peserta"}
				/>
			</HeaderActions>
		</AdminPageHeader>
	);
};

export default DashboardToolbar;
