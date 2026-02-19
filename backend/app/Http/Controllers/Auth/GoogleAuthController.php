<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\AccessCode;
use App\Jobs\SendAccessCodeJob;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    public function redirectToGoogle()
    {
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function handleGoogleCallback()
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
            $frontendUrl = config('app.frontend_url', 'http://localhost:5173');

            if (empty($googleUser->user['verified_email'])) {
                return redirect()->away($frontendUrl . "/login?message=Email Google tidak terverifikasi.");
            }

            $user = User::where('email', $googleUser->getEmail())->first();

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
                if (!$user->hasVerifiedEmail() && is_null($user->google_id)) {
                    $user->password = Hash::make(Str::random(32));
                    $user->markEmailAsVerified();
                }

                $user->update([
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                ]);
            }

            $user->tokens()->delete();
            $token = $user->createToken('auth_token')->plainTextToken;

            $activeCode = AccessCode::where('is_active', true)->first();
            $codeSent = false;
            
            if ($activeCode && $user->role === 'user') {
                SendAccessCodeJob::dispatch($activeCode, [$user->id]);
                $codeSent = true;
            }

            $redirectUrl = $frontendUrl . "/auth/callback?token=" . $token;
            if ($codeSent) $redirectUrl .= "&code_sent=1";

            return redirect()->away($redirectUrl);
        } catch (\Exception $e) {
            Log::error('Google Auth Error: ' . $e->getMessage());
            return redirect()->away(config('app.frontend_url', 'http://localhost:5173') . "/login?message=Gagal terhubung dengan Google.");
        }
    }
}
