<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AccessCodeEmailDispatcher;
use App\Support\AuthUserPayload;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

use App\Traits\LogsActivity;

class LoginController extends Controller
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

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::withTrashed()->where('email', $request->email)->first();

        if (!$user) {
            return response()->json(['message' => 'Email ini belum terdaftar.'], 404);
        }

        if ($user->trashed()) {
            return response()->json([
                'message' => 'Akun dengan email ini sedang dinonaktifkan. Silakan hubungi panitia untuk pemulihan akun.'
            ], 403);
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Password yang Anda masukkan salah.'], 401);
        }

        if (!$user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Akun Anda belum diverifikasi.',
                'needs_verification' => true
            ], 403);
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
            $this->logActivity('LOGIN', 'User', "{$roleLabel} {$user->name} logged in.");
        }

        $codeSent = AccessCodeEmailDispatcher::dispatchLatestForUser($user);

        $user->loadMissing('latestExamAttempt');

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => AuthUserPayload::make($user),
            'access_code_sent' => (bool) $codeSent
        ]);
    }

    public function logout(Request $request)
    {
        $user = $request->user();
        if ($user && in_array($user->role, ['admin', 'super_admin'])) {
            $roleLabel = $user->role === 'super_admin' ? 'Super Admin' : 'Admin';
            $this->logActivity('LOGOUT', 'User', "{$roleLabel} {$user->name} logged out.");
        }
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Berhasil keluar akun.']);
    }
}
