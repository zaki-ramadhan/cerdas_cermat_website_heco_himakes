import React, { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useSettingsLogic = (askConfirmation) => {
    const [settings, setSettings] = useState({
        is_exam_active: true,
        is_maintenance_mode: false,
        maintenance_duration: '15-20 Menit',
        maintenance_countdown: 60
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isError, setIsError] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isFetching = useRef(false);

    const fetchSettings = useCallback(async (isManual = false) => {
        if (isFetching.current) return;
        isFetching.current = true;

        const toastId = "settings-fetch";
        if (isManual || !isInitialized) setIsError(false);
        if (isManual === true) toast.loading("Memperbarui pengaturan...", { toastId });
        if (!isInitialized) setLoading(true);

        try {
            const res = await api.get("/admin/settings");
            setSettings(res.data);
            if (isManual === true) toast.update(toastId, { render: "Pengaturan diperbarui.", type: "success", isLoading: false, autoClose: 2000 });
            setIsInitialized(true);
        } catch (err) {
            setIsError(true);
            const errorMsg = "Gagal memuat pengaturan.";
            if (isManual === true) toast.update(toastId, { render: errorMsg, type: "error", isLoading: false, autoClose: 3000 });
            else if (isInitialized) toast.error(errorMsg, { toastId });
        } finally {
            setLoading(false);
            isFetching.current = false;
        }
    }, [isInitialized]);

    useEffect(() => {
        fetchSettings(false);
    }, [fetchSettings]);

    const handleSave = async () => {
        setSaving(true);
        const toastId = toast.loading("Menyimpan perubahan...");
        try {
            const payload = {
                ...settings,
                duration: settings.maintenance_duration,
                countdown: settings.maintenance_countdown
            };
            await api.post("/admin/settings", payload);
            toast.update(toastId, { render: "Pengaturan berhasil disimpan.", type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            toast.update(toastId, { render: "Gagal menyimpan pengaturan.", type: "error", isLoading: false, autoClose: 3000 });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleMaintenance = () => {
        if (loading || isError) return;
        const nextState = !settings.is_maintenance_mode;
        if (nextState) {
            askConfirmation(() => setSettings(prev => ({ ...prev, is_maintenance_mode: nextState })), {
                title: "Aktifkan Mode Pemeliharaan?",
                message: <>Website akan <strong>terkunci total</strong> untuk seluruh peserta. Hanya Admin yang tetap bisa mengakses Dashboard. Gunakan ini hanya untuk perbaikan mendadak atau update sistem.</>,
                confirmText: "Ya, Masuk Mode Maintenance",
                type: "danger",
            });
        } else {
            askConfirmation(() => setSettings(prev => ({ ...prev, is_maintenance_mode: nextState })), {
                title: "Matikan Mode Pemeliharaan?",
                message: "Website akan kembali normal dan dapat diakses oleh seluruh peserta.",
                confirmText: "Ya, Normalkan Kembali",
                type: "info",
            });
        }
    };

    const handleToggleExam = () => {
        if (loading || isError) return;
        const nextState = !settings.is_exam_active;
        if (nextState) {
            askConfirmation(() => setSettings(prev => ({ ...prev, is_exam_active: nextState })), {
                title: "Aktifkan Akses Ujian?",
                message: <>Anda akan <strong>membuka kembali</strong> akses login dan pengerjaan ujian untuk seluruh peserta.</>,
                confirmText: "Ya, Aktifkan",
                type: "info",
            });
        } else {
            askConfirmation(() => setSettings(prev => ({ ...prev, is_exam_active: nextState })), {
                title: "Matikan Akses Ujian?",
                message: <>Tindakan ini akan <strong>memutus paksa</strong> pengerjaan ujian yang sedang berlangsung. Seluruh peserta <strong>tidak akan bisa login</strong> atau memulai ujian baru sampai diaktifkan kembali.</>,
                confirmText: "Ya, Matikan Sekarang",
                type: "danger",
            });
        }
    };

    return {
        settings, setSettings, loading, saving, isError, isInitialized,
        fetchSettings, handleSave, handleToggleMaintenance, handleToggleExam
    };
};
