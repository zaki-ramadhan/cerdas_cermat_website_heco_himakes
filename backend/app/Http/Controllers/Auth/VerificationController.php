<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AccessCodeEmailDispatcher;
use App\Support\ParticipantEmailEligibility;
use Illuminate\Http\Request;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\Cache;

class VerificationController extends Controller
{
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
            event(new Verified($user));
            AccessCodeEmailDispatcher::dispatchLatestForUser($user);
        }

        return response()->json(['message' => 'Email berhasil diverifikasi!']);
    }

    public function resend(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        $cacheKey = "verification_email_resend:{$request->user()->id}";
        $allowed = Cache::add($cacheKey, now()->timestamp, now()->addMinutes(2));

        if (!$allowed) {
            return response()->json([
                'message' => 'Permintaan kirim ulang terlalu cepat. Silakan tunggu sekitar 2 menit sebelum mencoba lagi.'
            ], 429);
        }

        $assessment = ParticipantEmailEligibility::assess($request->user()->email, true);
        if (!$assessment['deliverable']) {
            return response()->json([
                'message' => $assessment['reason'] ?? 'Alamat email peserta tidak valid untuk menerima email verifikasi.'
            ], 422);
        }

        $request->user()->sendEmailVerificationNotification();
        return response()->json(['message' => 'Link verifikasi baru telah dikirim.']);
    }
}
