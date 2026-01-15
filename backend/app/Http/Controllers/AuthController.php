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
            'message' => 'Registration successful. Please verify your email.',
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
            return response()->json(['message' => 'Email ini belum terdaftar. Silakan daftar akun terlebih dahulu.'], 404);
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Password yang Anda masukkan salah. Silakan coba lagi.'], 401);
        }

        if (!$user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Akun Anda belum diverifikasi. Silakan cek inbox (atau folder spam) email Anda untuk mengaktifkan akun.',
                'needs_verification' => true
            ], 403);
        }

        Auth::login($user);
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out successfully']);
    }

    public function redirectToGoogle()
    {
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function handleGoogleCallback()
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
            
            $user = User::where('email', $googleUser->getEmail())->first();

            if (!$user) {
                $user = User::create([
                    'name' => $googleUser->getName(),
                    'email' => $googleUser->getEmail(),
                    'password' => Hash::make(Str::random(24)),
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                    'email_verified_at' => now(), // Google emails are pre-verified
                    'role' => 'user',
                ]);
            } else {
                $user->update([
                    'google_id' => $googleUser->getId(),
                    'avatar' => $googleUser->getAvatar(),
                ]);
            }

            $token = $user->createToken('auth_token')->plainTextToken;

            // Redirect to frontend with token
            $frontendUrl = config('app.frontend_url', 'http://localhost:5173');
            return redirect()->away($frontendUrl . "/auth/callback?token=" . $token);

        } catch (\Exception $e) {
            return response()->json(['message' => 'Google authentication failed', 'error' => $e->getMessage()], 500);
        }
    }

        public function me(Request $request)

        {

            return response()->json($request->user());

        }

    

        public function verify(Request $request)

        {

            $user = User::findOrFail($request->id);

    

            if (!hash_equals((string) $request->hash, sha1($user->getEmailForVerification()))) {

                return response()->json(['message' => 'Invalid verification link'], 403);

            }

    

            if ($user->hasVerifiedEmail()) {

                return response()->json(['message' => 'Email already verified']);

            }

    

            if ($user->markEmailAsVerified()) {

                event(new \Illuminate\Auth\Events\Verified($user));

            }

    

            return response()->json(['message' => 'Email verified successfully']);

        }

    

        public function resendVerificationEmail(Request $request)

        {

            if ($request->user()->hasVerifiedEmail()) {

                return response()->json(['message' => 'Email already verified']);

            }

    

            $request->user()->sendEmailVerificationNotification();

    

            return response()->json(['message' => 'Verification link sent']);

        }

    }

    