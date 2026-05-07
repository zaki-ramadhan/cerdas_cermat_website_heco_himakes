import { useState } from "react";
import { toast } from "react-toastify";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";

export const useSettingsLogic = (askConfirmation) => {
    const queryClient = useQueryClient();
    const [isUpdating, setIsUpdating] = useState(false);
    const allowedKeys = new Set([
        "is_maintenance_mode",
        "is_exam_active",
        "maintenance_duration",
        "maintenance_countdown",
        "exam_time_windows",
        "violation_penalties",
    ]);

    const { data: settings, isLoading: loading, isError, refetch } = useQuery({
        queryKey: ['admin_settings'],
        queryFn: async () => {
            const res = await api.get("/admin/settings");
            return res.data.data || res.data;
        },
        staleTime: 0,
    });

    const { mutateAsync: saveSettings } = useMutation({
        mutationFn: async (payload) => {
            const res = await api.post("/admin/settings", payload);
            return res.data.data || res.data;
        },
        onSuccess: (data) => {
            window.dispatchEvent(new CustomEvent('admin-system-status', {
                detail: {
                    isMaintenance: !!data.is_maintenance_mode,
                    examInactive: !data.is_exam_active,
                    duration: data.maintenance_duration || "15-30 Menit"
                }
            }));
            queryClient.setQueryData(['admin_settings'], data);
        }
    });

    const updateField = async (newSettings, successMsg) => {
        setIsUpdating(true);
        try {
            const payload = Object.fromEntries(
                Object.entries(newSettings).filter(([key]) => allowedKeys.has(key))
            );
            await saveSettings(payload);
            if (successMsg) toast.success(successMsg);
        } catch (err) {
            toast.error(err?.response?.data?.message || "Gagal menyimpan perubahan.");
            refetch();
        } finally {
            setIsUpdating(false);
        }
    };

    const handleToggleMaintenance = () => {
        if (loading || isUpdating) return;
        const nextState = !settings?.is_maintenance_mode;

        askConfirmation(async () => {
            await updateField({
                is_maintenance_mode: nextState,
                ...(nextState ? { is_exam_active: false } : {})
            }, nextState ? "Mode Pemeliharaan Sistem Aktif" : "Sistem Kembali Normal");
        }, {
            title: nextState ? "Aktifkan Mode Pemeliharaan Sistem?" : "Matikan Mode Pemeliharaan Sistem?",
            message: nextState ?
                "Aplikasi akan terkunci total dan akses ujian akan otomatis dimatikan." :
                "Aplikasi akan kembali normal dan dapat diakses oleh seluruh peserta.",
            confirmText: nextState ? "Ya, Aktifkan" : "Ya, Normalkan",
            type: nextState ? "danger" : "info",
        });
    };

    const handleToggleExam = () => {
        if (loading || isUpdating) return;
        const nextState = !settings?.is_exam_active;

        if (nextState && settings?.is_maintenance_mode) {
            askConfirmation(async () => {
                await updateField({ is_exam_active: true, is_maintenance_mode: false }, "Mode Pemeliharaan Dinonaktifkan & Ujian Dibuka");
            }, {
                title: "Matikan Pemeliharaan Sistem & Buka Ujian?",
                message: "Mode pemeliharaan sistem sedang aktif. Mengaktifkan akses ujian akan otomatis mematikan mode ini agar sistem dapat diakses peserta.",
                confirmText: "Ya, Buka Ujian",
                type: "warning"
            });
            return;
        }

        askConfirmation(async () => {
            await updateField({ is_exam_active: nextState }, nextState ? "Akses Ujian Dibuka" : "Akses Ujian Ditutup");
        }, {
            title: nextState ? "Buka Akses Ujian?" : "Tutup Akses Ujian?",
            message: nextState ? 
                "Peserta akan diperbolehkan untuk login dan mulai mengerjakan soal." : 
                "Peserta tidak bisa memulai ujian baru sampai akses dibuka kembali. Pengerjaan yang sedang berjalan tidak diputus otomatis (disarankan koordinasikan terlebih dahulu).",
            confirmText: nextState ? "Ya, Buka" : "Ya, Tutup",
            type: nextState ? "info" : "danger",
        });
    };

    const handleUpdateText = (key, value) => {
        if (settings[key] === value) return;
        updateField({ [key]: value }, "Detail diperbarui");
    };

    return {
        settings: settings || {},
        loading: loading || isUpdating,
        isError,
        isInitialized: !!settings,
        fetchSettings: refetch,
        handleToggleMaintenance,
        handleToggleExam,
        handleUpdateText
    };
};
