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

            // Grace period before fully blocking the app (countdown window).
            try {
                $countdown = (int) Setting::getValue('maintenance_countdown', 0);
                $startedAtRaw = Setting::getValue('maintenance_started_at', null);

                if ($countdown > 0 && $startedAtRaw) {
                    $startedAt = \Carbon\Carbon::parse($startedAtRaw, 'Asia/Jakarta');
                    $diff = now('Asia/Jakarta')->diffInSeconds($startedAt, false);
                    // diff < 0 means now is after startedAt.
                    $elapsed = max(0, -$diff);
                    if ($elapsed < $countdown) {
                        return $next($request);
                    }
                }
            } catch (\Exception $e) {
                // fallthrough to blocking response
            }

            return response()->json([
                'message' => 'Sistem sedang dalam pemeliharaan rutin oleh tim IT Himakes. Harap tunggu beberapa saat.',
                'maintenance' => true
            ], 503);
        }

        return $next($request);
    }
}
