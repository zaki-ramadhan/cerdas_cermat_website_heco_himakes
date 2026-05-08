<?php

namespace App\Support;

use App\Models\ExamAttempt;
use App\Models\User;
use Carbon\Carbon;

class ParticipantNoticeBuilder
{
    private static function frontendLoginUrl(): string
    {
        return rtrim((string) config('app.frontend_url', config('app.url')), '/') . '/login';
    }

    public static function forcedSubmitted(ExamAttempt $attempt): array
    {
        $submittedAt = $attempt->submitted_at
            ? $attempt->submitted_at->copy()->timezone('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB'
            : now('Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB';

        return [
            'subject' => 'Sesi Ujian Diselesaikan Otomatis - HECO by Himakes',
            'eyebrow' => 'Status Ujian',
            'title' => 'Sesi Ujian Anda Diselesaikan Otomatis',
            'intro' => [
                'Sistem kami mencatat bahwa waktu pengerjaan ujian Anda telah berakhir, sehingga sesi ditutup otomatis untuk menjaga integritas data jawaban.',
                'Anda tidak perlu mengirim ulang jawaban. Hasil sesi ini tetap tersimpan dan akan mengikuti alur penilaian atau distribusi hasil dari panitia.',
            ],
            'panel' => [
                'variant' => 'warning',
                'title' => 'Yang Perlu Anda Ketahui',
                'text' => 'Penutupan otomatis ini biasanya terjadi karena waktu pengerjaan habis atau sesi aktif tidak lagi dapat dilanjutkan sesuai aturan sistem.',
            ],
            'details' => [
                ['label' => 'Status Akhir', 'value' => 'Selesai Otomatis'],
                ['label' => 'Waktu Penutupan', 'value' => $submittedAt],
                ['label' => 'Nilai Tercatat', 'value' => $attempt->score !== null ? (string) $attempt->score : 'Masih diproses'],
            ],
            'note' => 'Jika Anda merasa sesi ditutup tidak semestinya, hubungi panitia dan sertakan nama akun serta perkiraan waktu kejadian.',
            'button' => [
                'text' => 'Masuk ke Dashboard',
                'url' => self::frontendLoginUrl(),
            ],
            'closing' => 'Tim Panitia HECO by Himakes',
        ];
    }

    public static function accountRestored(User $user): array
    {
        return [
            'subject' => 'Akun Peserta Berhasil Dipulihkan - HECO by Himakes',
            'eyebrow' => 'Status Akun Peserta',
            'title' => 'Akun Anda Kembali Aktif',
            'greeting_name' => $user->name,
            'intro' => [
                'Akun peserta Anda telah berhasil dipulihkan oleh panitia dan kini dapat digunakan kembali untuk mengakses layanan yang tersedia.',
                'Silakan masuk kembali ke dashboard untuk memeriksa status ujian, kode akses, atau arahan terbaru dari sistem.',
            ],
            'panel' => [
                'variant' => 'success',
                'title' => 'Akses Sudah Dibuka Kembali',
                'text' => 'Jika sebelumnya Anda terkunci karena akun dinonaktifkan, pembatasan tersebut sudah dilepas.',
            ],
            'button' => [
                'text' => 'Masuk ke Dashboard',
                'url' => self::frontendLoginUrl(),
            ],
            'note' => 'Jika Anda masih tidak dapat masuk setelah pemulihan akun, hubungi panitia melalui email resmi untuk pengecekan lanjutan.',
            'closing' => 'Tim Admin Sistem HECO by Himakes',
        ];
    }

    public static function scheduleUpdated(array $windows): array
    {
        $details = [];

        foreach (array_values($windows) as $index => $window) {
            $start = self::formatWindowTime($window['start_at'] ?? null);
            $end = self::formatWindowTime($window['end_at'] ?? null);
            $label = trim((string) ($window['label'] ?? '')) ?: 'Sesi ' . ($index + 1);

            if ($start && $end) {
                $details[] = [
                    'label' => $label,
                    'value' => "{$start} - {$end}",
                ];
            }
        }

        if (empty($details)) {
            $details[] = [
                'label' => 'Status Jadwal',
                'value' => 'Panitia telah memperbarui jadwal ujian. Silakan cek dashboard untuk melihat sesi terbaru.',
            ];
        }

        return [
            'subject' => 'Jadwal Ujian Diperbarui - HECO by Himakes',
            'eyebrow' => 'Jadwal Ujian',
            'title' => 'Ada Perubahan Jadwal Sesi Ujian',
            'intro' => [
                'Panitia telah memperbarui jadwal sesi ujian pada sistem. Mohon periksa waktu sesi terbaru agar Anda tidak melewatkan kesempatan memulai ujian.',
            ],
            'panel' => [
                'variant' => 'info',
                'title' => 'Jadwal Terbaru',
                'text' => 'Ujian hanya dapat dimulai pada rentang waktu sesi yang aktif. Di luar jadwal tersebut, akses masuk ke ruang ujian akan ditutup oleh sistem.',
            ],
            'details' => $details,
            'button' => [
                'text' => 'Lihat Dashboard Peserta',
                'url' => self::frontendLoginUrl(),
            ],
            'note' => 'Jika Anda menerima pembaruan ini saat sudah menyiapkan diri untuk sesi lama, gunakan jadwal terbaru sebagai acuan utama.',
            'closing' => 'Tim Panitia HECO by Himakes',
        ];
    }

    private static function formatWindowTime(?string $value): ?string
    {
        if (!$value) {
            return null;
        }

        try {
            return Carbon::parse($value, 'Asia/Jakarta')->translatedFormat('d F Y, H:i') . ' WIB';
        } catch (\Throwable) {
            return null;
        }
    }
}
