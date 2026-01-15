<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\URL;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        VerifyEmail::toMailUsing(function ($notifiable, $url) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            $verificationUrl = $frontendUrl . '/verify-email?url=' . urlencode($url);

            return (new MailMessage)
                ->success() // Mencoba memberikan indikasi warna hijau (level success)
                ->subject('Aktivasi Akun Heco by Himakes')
                ->greeting('Halo, ' . $notifiable->name . '!')
                ->line('Selamat datang di platform ujian online Heco by Himakes.')
                ->line('Terima kasih telah mendaftar. Satu langkah lagi untuk mengaktifkan akun Anda, silakan klik tombol di bawah ini untuk memverifikasi alamat email Anda:')
                ->action('Verifikasi Email Sekarang', $verificationUrl)
                ->line('Link verifikasi ini berlaku selama 60 menit.')
                ->line('Jika Anda tidak merasa melakukan pendaftaran ini, abaikan saja email ini.')
                ->salutation('Salam hangat,' . "\r\n" . 'Panitia Heco by Himakes');
        });
    }
}
