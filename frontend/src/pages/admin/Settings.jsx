import React from "react";
import { useOutletContext } from "react-router";
import { Save, RefreshCw, Power } from "lucide-react";

import { useSettingsLogic } from "./settings/hooks/useSettingsLogic";
import { Button } from "@/components/ui";
import SettingsCard from "./settings/components/SettingsCard";
import MaintenanceSettings from "./settings/components/MaintenanceSettings";
import SettingsSkeleton from "./settings/components/SettingsSkeleton";
import SettingsError from "./settings/components/SettingsError";

const Settings = () => {
    const { askConfirmation } = useOutletContext();
    const {
        settings, setSettings, loading, saving, isError, isInitialized,
        fetchSettings, handleSave, handleToggleMaintenance, handleToggleExam
    } = useSettingsLogic(askConfirmation);

    if (loading && !isInitialized) return <SettingsSkeleton />;
    
    if (isError && !isInitialized) return <SettingsError onRetry={() => fetchSettings(true)} />;

    return (
        <div className="max-w-2xl mx-auto py-8 px-4 md:px-0 space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Pengaturan Sistem</h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">Konfigurasi operasional global aplikasi HECO</p>
            </div>

            <div className="grid gap-6">
                <SettingsCard 
                    icon={Power}
                    title="Kontrol Akses Ujian"
                    subtitle="Aksesibilitas Ujian Peserta"
                    label="Status Aktif Ujian"
                    description="Menentukan apakah peserta diperbolehkan melakukan login dan pengerjaan soal saat ini."
                    isActive={settings.is_exam_active}
                    onToggle={handleToggleExam}
                    loading={loading}
                    footerInfo="Jika dimatikan, seluruh peserta yang sedang ujian akan terputus otomatis."
                />

                <MaintenanceSettings 
                    settings={settings}
                    setSettings={setSettings}
                    onToggle={handleToggleMaintenance}
                    loading={loading}
                />

                <div className="flex justify-end gap-3 pt-4 pb-8">
                    <Button variant="secondary" onClick={() => fetchSettings(true)} className="h-11 px-6 font-semibold">Batal</Button>
                    <Button 
                        onClick={handleSave} 
                        disabled={saving} 
                        className="h-11 pl-4 pr-6 bg-zinc-950 text-white font-semibold rounded-xl active:scale-95 transition-all"
                    >
                        {saving ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
                        Simpan Perubahan
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
