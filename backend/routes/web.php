<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\GoogleAuthController;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/auth/google', [GoogleAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);

if (app()->environment(['local', 'testing'])) {
    Route::prefix('email-preview')->group(function () {
        Route::get('/result', function () {
            $item = [
                'name' => 'Peserta Hebat',
                'score' => 85.50,
                'status' => 'submitted',
                'violation_details' => null
            ];
            return view('emails.exam_result_notif', compact('item'));
        });

        Route::get('/disqualified', function () {
            $item = [
                'name' => 'Peserta Terindikasi',
                'score' => 0.00,
                'status' => 'cheated',
                'violation_details' => 'Berpindah Tab, Fokus Jendela Hilang'
            ];
            return view('emails.exam_result_notif', compact('item'));
        });

        Route::get('/access-code', function () {
            $item = [
                'name' => 'Pendaftar Baru',
                'code' => 'HECO-XYZ123'
            ];
            return view('emails.access_code_notif', compact('item'));
        });

        Route::get('/maintenance', function () {
            $item = [
                'name' => 'Peserta Terdaftar',
                'is_maintenance' => true,
                'start_time' => 'Senin, 10 April 2026 22:00 WIB',
                'end_time' => 'Selasa, 11 April 2026 04:00 WIB'
            ];
            return view('emails.system_maintenance', compact('item'));
        });

        Route::get('/maintenance-restored', function () {
            $item = [
                'name' => 'Peserta Terdaftar',
                'is_maintenance' => false,
                'start_time' => 'Senin, 10 April 2026 22:00 WIB',
                'end_time' => 'Selasa, 11 April 2026 04:00 WIB'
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
                'reason' => 'Data tidak valid / Gagal verifikasi berkas'
            ];
            return view('emails.participant_deletion', compact('item'));
        });
    });
}
