<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'user',
        ]);

        $user->sendEmailVerificationNotification();
        
        return response()->json([
            'message' => 'Pendaftaran berhasil. Silakan verifikasi email Anda.',
            'user' => $user
        ], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json(['message' => 'Email ini belum terdaftar.'], 404);
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Password yang Anda masukkan salah.'], 401);
        }

        if (!$user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Akun Anda belum diverifikasi. Silakan cek inbox (atau folder spam) email Anda.',
                'needs_verification' => true
            ], 403);
        }

        // Hapus token lama agar user otomatis logout di device lain (Single Device / Anti-Joki)
        $user->tokens()->delete();

        $token = $user->createToken('auth_token')->plainTextToken;

        // --- AUTO SEND ACCESS CODE (If Active) ---
        $activeCode = \App\Models\AccessCode::where('is_active', true)->first();
        $codeSent = false;
        if ($activeCode) {
            \App\Jobs\SendAccessCodeJob::dispatch($activeCode, [$user->id]);
            $codeSent = true;
        }

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
            'access_code_sent' => $codeSent
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Berhasil keluar akun.']);
    }

    public function redirectToGoogle()
    {
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function handleGoogleCallback()
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
            $frontendUrl = config('app.frontend_url', 'http://localhost:5173');

            // 1. Security Check: Pastikan email Google sudah terverifikasi
            // Jangan izinkan login jika email Google itu sendiri statusnya unverified
            if (empty($googleUser->user['verified_email'])) {
                return redirect()->away($frontendUrl . "/login?message=Email Google tidak terverifikasi. Gunakan email lain.");
            }

            $user = User::where('email', $googleUser->getEmail())->first();

            if (!$user) {
                // Skenario: User Baru
                $user = User::create([
                    'name' => $googleUser->getName(),
                    'email' => $googleUser->getEmail(),
                    'password' => Hash::make(Str::random(32)), // Password acak yang kuat
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                    'email_verified_at' => now(),
                    'role' => 'user',
                ]);
            } else {
                // Skenario: User Lama (Account Linking)
                
                // Security: Anti-Squatting
                // Jika akun lokal ada TAPI belum verifikasi, dan belum pernah connect Google sebelumnya:
                // Ada kemungkinan akun ini dibuat orang lain (imposter).
                // Kita reset passwordnya agar imposter tidak bisa login pakai password yang dia buat.
                if (!$user->hasVerifiedEmail() && is_null($user->google_id)) {
                    $user->password = Hash::make(Str::random(32)); // Invalidate old password
                    $user->markEmailAsVerified(); // Percaya pada verifikasi Google
                }

                $user->update([
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                ]);
            }

            // Security: Hapus token lama (Single Device Policy)
            $user->tokens()->delete();

            $token = $user->createToken('auth_token')->plainTextToken;

            // --- AUTO SEND ACCESS CODE (If Active) ---
            // Cek apakah ada kode akses aktif, jika ya, kirimkan ke user ini (bahkan jika user lama login kembali)
            $activeCode = \App\Models\AccessCode::where('is_active', true)->first();
            $codeSent = false;
            if ($activeCode) {
                \App\Jobs\SendAccessCodeJob::dispatch($activeCode, [$user->id]);
                $codeSent = true;
            }

            // Redirect to frontend with token
            $redirectUrl = $frontendUrl . "/auth/callback?token=" . $token;
            if ($codeSent) $redirectUrl .= "&code_sent=1";

            return redirect()->away($redirectUrl);

        } catch (\Exception $e) {
            \Log::error('Google Auth Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal terhubung dengan Google. Silakan coba lagi.'], 500);
        }
    }

    

    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        
        $request->validate([
            'name' => 'required|string|max:255',
            'current_password' => 'nullable|required_with:new_password',
            'new_password' => 'nullable|string|min:8|confirmed',
        ]);

        $user->name = $request->name;

        if ($request->new_password) {
            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json(['message' => 'Password saat ini tidak sesuai.'], 422);
            }
            $user->password = Hash::make($request->new_password);
        }

        $user->save();

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => $user
        ]);
    }

    public function verify(Request $request)
    {
        $user = User::findOrFail($request->id);

        if (!hash_equals((string) $request->hash, sha1($user->getEmailForVerification()))) {
            return response()->json(['message' => 'Link verifikasi tidak valid.'], 403);
        }

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi sebelumnya.']);
        }

        if ($user->markEmailAsVerified()) {
            event(new \Illuminate\Auth\Events\Verified($user));

            // --- AUTO SEND ACCESS CODE ---
            $activeCode = \App\Models\AccessCode::where('is_active', true)->first();
            if ($activeCode) {
                \App\Jobs\SendAccessCodeJob::dispatch($activeCode, [$user->id]);
            }
        }

        return response()->json(['message' => 'Email berhasil diverifikasi!']);
    }

    public function resendVerificationEmail(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'Link verifikasi baru telah dikirim.']);
    }
}

    