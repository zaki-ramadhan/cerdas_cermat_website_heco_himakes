import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";

export const useSettingsLogic = (askConfirmation) => {
    const queryClient = useQueryClient();
    const [localSettings, setLocalSettings] = useState(null);

    // Ambil data pengaturan dari API
    const { data: settings, isLoading: loading, isError, refetch } = useQuery({
        queryKey: ['admin_settings'],
        queryFn: async () => {
            const res = await api.get("/admin/settings");
            return res.data;
        },
        staleTime: 5 * 60 * 1000,
    });

    // Sinkronisasi data API ke state lokal (untuk input form)
    useEffect(() => {
        if (settings && !localSettings) {
            setLocalSettings(settings);
        }
    }, [settings, localSettings]);

    // Mutation untuk menyimpan data
    const { mutate: handleSave, isPending: saving } = useMutation({
        mutationFn: async (payload) => {
            return await api.post("/admin/settings", payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin_settings'] });
            toast.success("Pengaturan berhasil disimpan.");
        },
        onError: () => {
            toast.error("Gagal menyimpan pengaturan.");
        }
    });

    const onSave = () => {
        const payload = {
            ...localSettings,
            duration: localSettings.maintenance_duration,
            countdown: localSettings.maintenance_countdown
        };
        handleSave(payload);
    };

    const handleToggleMaintenance = () => {
        if (loading || isError) return;
        const nextState = !localSettings.is_maintenance_mode;
        
        askConfirmation(() => setLocalSettings(prev => ({ ...prev, is_maintenance_mode: nextState })), {
            title: nextState ? "Aktifkan Mode Pemeliharaan?" : "Matikan Mode Pemeliharaan?",
            message: nextState ? (
                <>Website akan <strong>terkunci total</strong> untuk seluruh peserta. Hanya Admin yang tetap bisa mengakses Dashboard. Gunakan ini hanya untuk perbaikan mendadak atau update sistem.</>
            ) : "Website akan kembali normal dan dapat diakses oleh seluruh peserta.",
            confirmText: nextState ? "Ya, Masuk Mode Maintenance" : "Ya, Normalkan Kembali",
            type: nextState ? "danger" : "info",
        });
    };

    const handleToggleExam = () => {
        if (loading || isError) return;
        const nextState = !localSettings.is_exam_active;
        
        askConfirmation(() => setLocalSettings(prev => ({ ...prev, is_exam_active: nextState })), {
            title: nextState ? "Aktifkan Akses Ujian?" : "Matikan Akses Ujian?",
            message: nextState ? (
                <>Anda akan <strong>membuka kembali</strong> akses login dan pengerjaan ujian untuk seluruh peserta.</>
            ) : (
                <>Tindakan ini akan <strong>memutus paksa</strong> pengerjaan ujian yang sedang berlangsung. Seluruh peserta <strong>tidak akan bisa login</strong> atau memulai ujian baru sampai diaktifkan kembali.</>
            ),
            confirmText: nextState ? "Ya, Aktifkan" : "Ya, Matikan Sekarang",
            type: nextState ? "info" : "danger",
        });
    };

    return {
        settings: localSettings || settings || {},
        setSettings: setLocalSettings,
        loading,
        saving,
        isError,
        isInitialized: !!settings,
        fetchSettings: refetch,
        handleSave: onSave,
        handleToggleMaintenance,
        handleToggleExam
    };
};
