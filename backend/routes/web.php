<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Models\User;
use App\Support\ParticipantNoticeBuilder;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/auth/google', [GoogleAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);

if (app()->environment(['local', 'testing'])) {
    Route::prefix('email-preview')->group(function () {
        Route::get('/', function () {
            $previews = [
                [
                    'group' => 'Hasil Ujian',
                    'title' => 'Hasil Ujian Normal',
                    'description' => 'Preview email hasil resmi untuk peserta yang menyelesaikan ujian tanpa diskualifikasi.',
                    'path' => url('/email-preview/result'),
                ],
                [
                    'group' => 'Hasil Ujian',
                    'title' => 'Status Diskualifikasi',
                    'description' => 'Preview email pemberitahuan status ujian untuk peserta yang didiskualifikasi.',
                    'path' => url('/email-preview/disqualified'),
                ],
                [
                    'group' => 'Akses Ujian',
                    'title' => 'Kode Akses',
                    'description' => 'Preview email pengiriman kode akses ujian untuk peserta terdaftar.',
                    'path' => url('/email-preview/access-code'),
                ],
                [
                    'group' => 'Sistem',
                    'title' => 'Pemeliharaan Sistem',
                    'description' => 'Preview email pemberitahuan saat sistem masuk masa pemeliharaan.',
                    'path' => url('/email-preview/maintenance'),
                ],
                [
                    'group' => 'Sistem',
                    'title' => 'Sistem Kembali Aktif',
                    'description' => 'Preview email setelah sistem selesai dipelihara dan sudah bisa diakses lagi.',
                    'path' => url('/email-preview/maintenance-restored'),
                ],
                [
                    'group' => 'Akun',
                    'title' => 'Verifikasi Email',
                    'description' => 'Preview email aktivasi akun untuk pengguna yang baru mendaftar.',
                    'path' => url('/email-preview/verify'),
                ],
                [
                    'group' => 'Akun',
                    'title' => 'Penghapusan Akun',
                    'description' => 'Preview email pemberitahuan saat akun peserta dihapus oleh administrator.',
                    'path' => url('/email-preview/deletion'),
                ],
                [
                    'group' => 'Notifikasi Operasional',
                    'title' => 'Sesi Selesai Otomatis',
                    'description' => 'Preview email saat sesi ujian ditutup otomatis oleh sistem.',
                    'path' => url('/email-preview/forced-submitted'),
                ],
                [
                    'group' => 'Notifikasi Operasional',
                    'title' => 'Akun Dipulihkan',
                    'description' => 'Preview email saat akun peserta berhasil dipulihkan.',
                    'path' => url('/email-preview/account-restored'),
                ],
                [
                    'group' => 'Notifikasi Operasional',
                    'title' => 'Jadwal Ujian Diperbarui',
                    'description' => 'Preview email saat panitia mengubah jadwal sesi ujian.',
                    'path' => url('/email-preview/schedule-updated'),
                ],
            ];

            return view('emails.preview_index', compact('previews'));
        });

        Route::get('/result', function () {
            $item = [
                'name' => 'Peserta Hebat',
                'score' => 85.50,
                'status' => 'submitted',
                'violation_details' => null,
                'ranking_spreadsheet_attached' => true,
                'certificate_attached' => true,
            ];
            return view('emails.exam_result_notif', compact('item'));
        });

        Route::get('/disqualified', function () {
            $item = [
                'name' => 'Peserta Terindikasi',
                'score' => 0.00,
                'status' => 'cheated',
                'violation_details' => 'Berpindah Tab, Fokus Jendela Hilang',
                'ranking_spreadsheet_attached' => true,
                'certificate_attached' => false,
            ];
            return view('emails.exam_result_notif', compact('item'));
        });

        Route::get('/access-code', function () {
            $item = [
                'name' => 'Pendaftar Baru',
                'code' => 'HECO-XYZ123',
                'duration_human' => '90 menit',
                'usage_limit_human' => '1 kali penggunaan',
                'start_at_human' => 'Senin, 20 April 2026 08:00 WIB',
                'expires_at_human' => 'Senin, 20 April 2026 10:00 WIB',
            ];
            return view('emails.access_code_notif', compact('item'));
        });

        Route::get('/maintenance', function () {
            $item = [
                'name' => 'Peserta Terdaftar',
                'is_maintenance' => true,
                'start_time' => 'Senin, 10 April 2026 22:00 WIB',
                'end_time' => 'Selasa, 11 April 2026 04:00 WIB',
                'maintenance_duration' => 'Sekitar 6 jam',
            ];
            return view('emails.system_maintenance', compact('item'));
        });

        Route::get('/maintenance-restored', function () {
            $item = [
                'name' => 'Peserta Terdaftar',
                'is_maintenance' => false,
                'start_time' => 'Senin, 10 April 2026 22:00 WIB',
                'end_time' => 'Selasa, 11 April 2026 04:00 WIB',
                'maintenance_duration' => 'Sekitar 6 jam',
            ];
            return view('emails.system_maintenance', compact('item'));
        });

        Route::get('/verify', function () {
            return view('emails.verify', [
                'name' => 'Pendaftar Baru',
                'url' => 'http://localhost:5173/verify-email?url=test-token'
            ]);
        });

        Route::get('/deletion', function () {
            $item = [
                'name' => 'Akun Terhapus',
                'reason' => 'Data tidak valid / Gagal verifikasi berkas',
                'deleted_at_human' => '16 April 2026, 11:30 WIB',
            ];
            return view('emails.participant_deletion', compact('item'));
        });

        Route::get('/forced-submitted', function () {
            $attempt = new \App\Models\ExamAttempt([
                'score' => 72.5,
                'submitted_at' => now('Asia/Jakarta'),
            ]);

            $item = ParticipantNoticeBuilder::forcedSubmitted($attempt);
            return view('emails.participant_notice', compact('item'));
        });

        Route::get('/account-restored', function () {
            $user = new User([
                'name' => 'Peserta Pulih',
                'email' => 'peserta@example.com',
            ]);

            $item = ParticipantNoticeBuilder::accountRestored($user);
            return view('emails.participant_notice', compact('item'));
        });

        Route::get('/schedule-updated', function () {
            $item = ParticipantNoticeBuilder::scheduleUpdated([
                [
                    'label' => 'Sesi Pagi',
                    'start_at' => '2026-04-20 08:00:00',
                    'end_at' => '2026-04-20 10:00:00',
                ],
                [
                    'label' => 'Sesi Siang',
                    'start_at' => '2026-04-20 13:00:00',
                    'end_at' => '2026-04-20 15:00:00',
                ],
            ]);

            return view('emails.participant_notice', compact('item'));
        });

    });
}

Route::get('/{any}', function () {
    return file_get_contents(public_path('index.html'));
})->where('any', '^(?!api|auth/google).*$');
