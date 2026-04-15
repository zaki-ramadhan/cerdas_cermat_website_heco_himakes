<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\Setting;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        $examService = app(\App\Services\ExamService::class);

        if ($examService->isMaintenanceMode()) {
            $user = $request->user();

            if ($user && in_array($user->role, ['admin', 'super_admin'])) {
                return $next($request);
            }

            if ($request->is('api/login') || $request->is('api/me') || $request->is('api/logout')) {
                return $next($request);
            }

            $isActiveExamRoute =
                $request->is('api/exam/ping') ||
                $request->is('api/exam/finish') ||
                $request->is('api/exam/questions') ||
                $request->is('api/exam/questions/*') ||
                $request->is('api/exam/submit-answer') ||
                $request->is('api/exam/toggle-flag') ||
                $request->is('api/exam/log-event') ||
                $request->is('api/exam/upload-recording');

            if ($user && $isActiveExamRoute) {
                try {
                    $attempt = $user->currentExamAttempt ?? null;
                    if ($attempt && $attempt->status === 'in_progress') {
                        return $next($request);
                    }
                } catch (\Exception $e) {
                }
            }

            try {
                $countdown = (int) Setting::getValue('maintenance_countdown', 0);
                $startedAtRaw = Setting::getValue('maintenance_started_at', null);

                if ($countdown > 0 && $startedAtRaw) {
                    $startedAt = \Carbon\Carbon::parse($startedAtRaw, 'Asia/Jakarta');
                    $diff = now('Asia/Jakarta')->diffInSeconds($startedAt, false);
                    $elapsed = max(0, -$diff);
                    if ($elapsed < $countdown) {
                        return $next($request);
                    }
                }
            } catch (\Exception $e) {
            }

            return response()->json([
                'message' => 'Sistem sedang dalam pemeliharaan rutin oleh tim IT Himakes. Harap tunggu beberapa saat.',
                'maintenance' => true
            ], 503);
        }

        return $next($request);
    }
}
