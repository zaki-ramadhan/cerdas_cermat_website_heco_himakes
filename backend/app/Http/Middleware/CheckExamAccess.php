<?php

namespace App\Http\Middleware;

use App\Support\ProctoringEventCatalog;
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
        $allowCompletedAttemptWrite = $request->is('api/exam/finish') || $request->is('api/exam/upload-recording');

        if (
            $attempt
            && in_array($attempt->status, ProctoringEventCatalog::completedAttemptStatuses(), true)
            && !$request->isMethod('get')
            && !$allowCompletedAttemptWrite
        ) {
            return response()->json([
                'message' => 'Anda sudah menyelesaikan ujian ini.',
                'code' => 'EXAM_ALREADY_FINISHED'
            ], 403);
        }

        return $next($request);
    }
}
