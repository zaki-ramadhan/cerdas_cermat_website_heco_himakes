<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ExamResultController extends Controller
{
    public function downloadResult(Request $request)
    {
        $attempt = $request->user()->examAttempts()
            ->whereIn('status', ['submitted', 'forced_submitted'])
            ->latest()
            ->first();

        if (!$attempt) {
            return response()->json(['message' => 'Hasil ujian tidak ditemukan.'], 404);
        }

        return response()->json(['message' => 'Fitur download sedang disiapkan.']);
    }
}
