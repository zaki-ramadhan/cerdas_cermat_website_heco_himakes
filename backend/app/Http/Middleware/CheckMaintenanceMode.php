<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\Setting;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    /**
     * Handle an incoming request.
     */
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

            return response()->json([
                'message' => 'Sistem sedang dalam pemeliharaan rutin oleh tim IT Himakes. Harap tunggu beberapa saat.',
                'maintenance' => true
            ], 503);
        }

        return $next($request);
    }
}
