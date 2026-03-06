<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\URL;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Http\Request;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $adminModels = [
            \App\Models\User::class,
            \App\Models\Question::class,
            \App\Models\Category::class,
            \App\Models\AccessCode::class,
            \App\Models\ExamAttempt::class,
        ];

        foreach ($adminModels as $model) {
            $model::observe(\App\Observers\DashboardObserver::class);
            $model::observe(\App\Observers\GlobalAdminObserver::class);
        }

        \App\Models\Category::observe(\App\Observers\CategoryObserver::class);
        \App\Models\ProctoringLog::observe(\App\Observers\DashboardObserver::class);

        // Rate Limiter untuk Login: 5 percobaan per menit
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by($request->email.$request->ip());
        });

        // Rate Limiter untuk API umum: 180 permintaan per menit (3 per detik) per user
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(180)->by($request->user()?->id ?: $request->ip());
        });

        VerifyEmail::toMailUsing(function ($notifiable, $url) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            $verificationUrl = $frontendUrl . '/verify-email?url=' . urlencode($url);

            return (new MailMessage)
                ->subject('Heco by Himakes - Aktivasi Akun')
                ->view('emails.verify', [
                    'name' => $notifiable->name,
                    'url' => $verificationUrl
                ]);
        });
    }
}
