import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const startResultDeliveryBatch = async ({ mode = "remaining", onQueued } = {}) => {
    const loadingToastId = toast.loading(
        mode === "all"
            ? "Menyiapkan kirim ulang email hasil ujian..."
            : "Menyiapkan pengiriman email hasil ujian..."
    );

    try {
        const res = await api.post("/admin/participants/send-results", { mode });
        const payload = res.data?.data || {};
        const queuedCount = Number(payload.queued_count || 0);
        const dispatched = !!payload.dispatched;
        const message = res.data?.message
            || (mode === "all"
                ? "Antrean kirim ulang seluruh hasil dimulai."
                : "Antrean pengiriman email hasil dimulai.");

        if (dispatched) {
            toast.update(loadingToastId, {
                render: queuedCount > 0
                    ? `${message} (${queuedCount} peserta)`
                    : message,
                type: "success",
                isLoading: false,
                autoClose: 3000,
            });
            onQueued?.(payload);
        } else {
            toast.update(loadingToastId, {
                render: message,
                type: "info",
                isLoading: false,
                autoClose: 3000,
            });
        }
    } catch (err) {
        toast.update(loadingToastId, {
            render: err.response?.data?.message || "Gagal memulai pengiriman email hasil ujian",
            type: "error",
            isLoading: false,
            autoClose: 4000,
        });
        throw err;
    }
};

export const buildResultDeliveryConfirmation = (user, submitAction) => {
    const isSuperAdmin = user?.role === "super_admin";

    return {
        title: isSuperAdmin ? "Kelola Pengiriman Hasil" : "Kirim Hasil Ujian?",
        taskType: "email",
        footerInline: isSuperAdmin,
        message: (
            <div className="space-y-3 text-left">
                <p className="text-zinc-600 text-xs md:text-sm">
                    Sistem akan mengirimkan hasil ujian ke email peserta.
                    {isSuperAdmin
                        ? " Anda dapat memilih hanya yang tersisa atau mengirim ulang seluruh hasil selesai untuk kebutuhan uji ulang."
                        : " Batch ini hanya menyasar peserta yang status pengirimannya masih tertunda atau perlu dikirim ulang."}
                </p>
                <ActionImpactNotice
                    type="info"
                    title="Informasi Pengiriman"
                    items={[
                        { label: "Antrean", desc: "Proses berjalan otomatis di latar belakang." },
                        { label: "Kirim yang Tersisa", desc: "Hanya peserta yang belum sukses menerima hasil yang akan diproses." },
                        ...(isSuperAdmin ? [{ label: "Kirim Ulang Semua", desc: "Semua hasil ujian yang sudah selesai akan didaftarkan ulang ke antrean kirim." }] : []),
                        { label: "Notifikasi", desc: "Status pengiriman dapat dipantau di pusat tugas." }
                    ]}
                />
            </div>
        ),
        type: "info",
        confirmText: isSuperAdmin ? "Kirim yang Tersisa" : "Ya, Kirim Sekarang",
        extraActions: isSuperAdmin ? [{
            id: "resend-all",
            label: "Kirim Ulang Semua",
            variant: "danger",
            loadingText: "Menjadwalkan...",
            onClick: () => submitAction("all"),
        }] : [],
    };
};
