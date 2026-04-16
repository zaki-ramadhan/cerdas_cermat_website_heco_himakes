<?php

namespace App\Support;

use App\Jobs\SendAccessCodeJob;
use App\Models\AccessCode;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

class AccessCodeEmailDispatcher
{
    public static function dispatchLatestForUser(User $user, int $cooldownMinutes = 15): bool
    {
        if ($user->role !== 'user' || empty($user->email)) {
            return false;
        }

        $activeCode = AccessCode::deliverable()->first();

        if (!$activeCode) {
            return false;
        }

        $cacheKey = "access_code_email_recent:user:{$user->id}:code:{$activeCode->id}";
        $shouldQueue = Cache::add($cacheKey, now()->timestamp, now()->addMinutes($cooldownMinutes));

        if (!$shouldQueue) {
            return false;
        }

        SendAccessCodeJob::dispatch($activeCode, [$user->id]);

        return true;
    }
}
