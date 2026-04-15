<?php

namespace App\Support;

use App\Models\ExamAttempt;
use App\Models\User;

class AuthUserPayload
{
    public static function make(User $user): array
    {
        $user->loadMissing('latestExamAttempt');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'avatar' => $user->avatar,
            'email_verified_at' => $user->email_verified_at?->toISOString(),
            'latest_exam_attempt' => self::serializeAttempt($user->latestExamAttempt),
        ];
    }

    private static function serializeAttempt(?ExamAttempt $attempt): ?array
    {
        if (!$attempt) {
            return null;
        }

        return [
            'id' => $attempt->id,
            'status' => $attempt->status,
            'result_delivery_status' => $attempt->result_delivery_status,
            'result_sent_at' => $attempt->result_sent_at?->toISOString(),
            'started_at' => $attempt->started_at?->toISOString(),
            'ends_at' => $attempt->ends_at?->toISOString(),
            'submitted_at' => $attempt->submitted_at?->toISOString(),
            'is_simulation' => (bool) $attempt->is_simulation,
        ];
    }
}
