<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\AccessCode;
use App\Jobs\SendAccessCodeJob;
use App\Support\AuthUserPayload;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

use App\Traits\LogsActivity;

class LoginController extends Controller
{
    use LogsActivity;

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

        $user->tokens()->delete();

        $expirationMinutes = in_array($user->role, ['admin', 'super_admin']) ? 360 : 180;
        $expiresAt = now()->addMinutes($expirationMinutes);

        $token = $user->createToken('auth_token', ['*'], $expiresAt)->plainTextToken;

        if (in_array($user->role, ['admin', 'super_admin'])) {
            $roleLabel = $user->role === 'super_admin' ? 'Super Admin' : 'Admin';
            $this->logActivity('LOGIN', 'User', "{$roleLabel} {$user->name} logged in.");
        }

        $now = now();
        $activeCode = AccessCode::where('is_active', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('start_at')->orWhere('start_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
            })
            ->where(function ($q) {
                $q->where('usage_limit', 0)->orWhereRaw('usage_count < usage_limit');
            })
            ->first();

        $codeSent = false;

        if ($activeCode && $user->role === 'user') {
            SendAccessCodeJob::dispatch($activeCode, [$user->id]);
            $codeSent = true;
        }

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
