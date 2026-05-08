<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ParticipantEmailEligibility;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class RegisterController extends Controller
{
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                'unique:users',
                function ($attribute, $value, $fail) {
                    $assessment = ParticipantEmailEligibility::assess($value, true);
                    if (!$assessment['deliverable']) {
                        $fail($assessment['reason'] ?? 'Alamat email peserta tidak valid untuk menerima pesan sistem.');
                    }
                },
            ],
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'user',
        ]);

        $user->sendEmailVerificationNotification();

        try {
            broadcast(new \App\Events\ParticipantRegistered($user));
        } catch (\Throwable $e) {
            Log::warning('Participant registration broadcast failed', [
                'message' => $e->getMessage(),
                'user_id' => $user->id,
            ]);
        }
        
        return response()->json([
            'message' => 'Pendaftaran berhasil. Silakan verifikasi email Anda.',
            'user' => $user
        ], 201);
    }
}
