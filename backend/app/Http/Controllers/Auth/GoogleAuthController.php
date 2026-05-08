<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AccessCodeEmailDispatcher;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Traits\LogsActivity;

class GoogleAuthController extends Controller
{
    use LogsActivity;

    private function purgeExcessTokens(User $user, int $maxActiveTokens): void
    {
        $staleTokenIds = $user->tokens()
            ->orderByDesc('created_at')
            ->pluck('id')
            ->slice($maxActiveTokens)
            ->values();

        if ($staleTokenIds->isNotEmpty()) {
            $user->tokens()->whereIn('id', $staleTokenIds)->delete();
        }
    }

    public function redirectToGoogle()
    {
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function handleGoogleCallback()
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
            $frontendUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/');

            if (empty($googleUser->user['verified_email'])) {
                return redirect()->away($frontendUrl . "/login?message=Email Google tidak terverifikasi.&type=warning");
            }

            $user = User::withTrashed()->where('email', $googleUser->getEmail())->first();

            if ($user?->trashed()) {
                return redirect()->away($frontendUrl . "/login?message=Akun dengan email ini sedang dinonaktifkan. Silakan hubungi panitia untuk pemulihan akun.&type=warning");
            }

            if (!$user) {
                $user = User::create([
                    'name' => $googleUser->getName(),
                    'email' => $googleUser->getEmail(),
                    'password' => Hash::make(Str::random(32)),
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                    'email_verified_at' => now(),
                    'role' => 'user',
                ]);
            } else {
                if (!$user->hasVerifiedEmail()) {
                    $user->email_verified_at = now();
                }

                $user->update([
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                ]);
            }

            $expirationMinutes = in_array($user->role, ['admin', 'super_admin']) ? 360 : 180;
            $expiresAt = now()->addMinutes($expirationMinutes);
            $maxActiveTokens = $user->role === 'super_admin' ? 2 : 1;

            if ($maxActiveTokens === 1) {
                $user->tokens()->delete();
            }

            $token = $user->createToken('auth_token', ['*'], $expiresAt)->plainTextToken;
            $this->purgeExcessTokens($user, $maxActiveTokens);

            if (in_array($user->role, ['admin', 'super_admin'])) {
                $roleLabel = $user->role === 'super_admin' ? 'Super Admin' : 'Admin';
                $this->logActivity('LOGIN', 'User', "{$roleLabel} {$user->name} logged in via Google.");
            }

            $codeSent = AccessCodeEmailDispatcher::dispatchLatestForUser($user);

            $redirectUrl = rtrim($frontendUrl, '/') . "/auth/callback?token=" . $token;
            if ($codeSent) $redirectUrl .= "&code_sent=1";

            return redirect()->away($redirectUrl);
        } catch (\Exception $e) {
            Log::error('Google Auth Error: ' . $e->getMessage());
            return redirect()->away(rtrim((string) config('app.frontend_url', config('app.url')), '/') . "/login?message=Gagal terhubung dengan Google.&type=warning");
        }
    }
}
