import React from "react";
import { useOutletContext } from "react-router";
import { Power } from "lucide-react";

import { useSettingsLogic } from "./settings/hooks/useSettingsLogic";
import SettingsCard from "./settings/components/SettingsCard";
import MaintenanceSettings from "./settings/components/MaintenanceSettings";
import ExamScheduleSettings from "./settings/components/ExamScheduleSettings";
import ViolationPenaltySettings from "./settings/components/ViolationPenaltySettings";
import SettingsSkeleton from "./settings/components/SettingsSkeleton";
import SettingsError from "./settings/components/SettingsError";

const Settings = () => {
	const { askConfirmation } = useOutletContext();
	const {
		settings,
		loading,
		isError,
		isInitialized,
		fetchSettings,
		handleToggleMaintenance,
		handleToggleExam,
		handleUpdateText,
		updatingKey,
	} = useSettingsLogic(askConfirmation);

	return (
		<div className="max-w-2xl mx-auto py-8 px-4 md:px-0 space-y-8 animate-in fade-in duration-500 pb-20">
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
					Pengaturan
					Sistem
				</h1>
				<p className="text-sm text-zinc-500 mt-1 font-medium">
					Konfigurasi
					operasional
					global
					aplikasi
					HECO
				</p>
			</div>

			{loading && !isInitialized ? (
				<SettingsSkeleton />
			) : isError && !isInitialized ? (
				<SettingsError
					onRetry={() =>
						fetchSettings(
							true,
						)
					}
				/>
			) : (
				<div className="grid gap-6">
					<SettingsCard
						icon={
							Power
						}
						title="Kontrol Akses Ujian"
						subtitle="Aksesibilitas Ujian Peserta"
						label="Status Aktif Ujian"
						description="Kontrol izin akses bagi peserta untuk masuk dan mengerjakan soal ujian secara real-time."
						isActive={
							!!settings.is_exam_active
						}
						onToggle={
							handleToggleExam
						}
						loading={
							loading
						}
						isUpdating={updatingKey === "is_exam_active"}
					/>

					<MaintenanceSettings
						settings={
							settings
						}
						onUpdateText={
							handleUpdateText
						}
						onToggle={
							handleToggleMaintenance
						}
						loading={
							loading
						}
						updatingKey={updatingKey}
					/>

					<ExamScheduleSettings
						settings={settings}
						onSave={handleUpdateText}
						loading={loading}
						isUpdating={updatingKey === "exam_time_windows"}
					/>

					<ViolationPenaltySettings
						settings={settings}
						onSave={handleUpdateText}
						loading={loading}
						isUpdating={updatingKey === "violation_penalties"}
					/>
				</div>
			)}
		</div>
	);
};

export default Settings;
