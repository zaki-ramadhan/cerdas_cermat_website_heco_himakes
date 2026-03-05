import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const DashboardToolbar = ({
	loading,
	isProcessing,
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
					loading={loading || isProcessing}
					onClick={() => fetchData(true)}
				/>
				<HeaderActions.Export 
					onClick={handleExportCSV}
					loading={isProcessing}
					disabled={loading || hasActiveTask || isProcessing}
					tooltip="Ekspor Data Peserta ke Excel"
				/>
				<HeaderActions.Send 
					onClick={handleSendResults}
					loading={isProcessing || hasActiveTask}
					disabled={hasActiveTask || loading || isProcessing}
					tooltip={hasActiveTask ? "Proses pengiriman sedang berjalan" : "Kirim Hasil ke Email Peserta"}
				/>
			</HeaderActions>
		</AdminPageHeader>
	);
};

export default DashboardToolbar;
