<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckExamAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user || ($user->role !== 'user')) {
            return $next($request);
        }

        $attempt = $user->latestExamAttempt;

        if ($attempt && $attempt->status === 'finished' && !$request->isMethod('get')) {
            return response()->json([
                'message' => 'Anda sudah menyelesaikan ujian ini.',
                'code' => 'EXAM_ALREADY_FINISHED'
            ], 403);
        }

        return $next($request);
    }
}
