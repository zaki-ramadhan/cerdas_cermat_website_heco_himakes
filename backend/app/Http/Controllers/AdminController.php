<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\Category;
use App\Models\AccessCode;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    public function getDashboardStats()
    {
        return response()->json([
            'total_participants' => User::where('role', 'user')->count(),
            'active_exams' => ExamAttempt::where('status', 'in_progress')->count(),
            'completed_exams' => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
            'total_questions' => Question::count(),
            'violation_count' => ExamAttempt::whereHas('proctoringLogs')->distinct('user_id')->count('user_id'),
            'average_score' => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
        ]);
    }

    public function getParticipants()
    {
        $participants = User::where('role', 'user')
            ->with(['latestExamAttempt' => function($q) {
                $q->with('accessCode') // Include Access Code Relation
                  ->withCount('proctoringLogs')
                  ->with('proctoringLogs') // Include detailed logs
                  ->withCount(['answers as correct_answers_count' => function($query) {
                      $q = $query->where('is_correct', true);
                  }])
                  ->withCount('answers as total_answered_count');
            }])
            ->get();
        
        return response()->json($participants);
    }

    public function getCategories()
    {
        return response()->json(Category::withCount('questions')->get());
    }

    public function storeCategory(Request $request)
    {
        $request->validate(['name' => 'required|string']);
        $category = Category::create($request->all());
        return response()->json($category, 201);
    }

    public function updateCategory(Request $request, $id)
    {
        $request->validate(['name' => 'required|string']);
        $category = Category::findOrFail($id);
        $category->update($request->all());
        return response()->json($category);
    }

    public function getQuestions()
    {
        return response()->json(Question::with('category', 'options')->get());
    }

    public function storeQuestion(Request $request)
    {
        $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
            'options' => 'required|array|min:2',
            'options.*.option_text' => 'required|string',
            'options.*.is_correct' => 'required|boolean',
        ]);

        $question = Question::create($request->only('category_id', 'question_text', 'image_url', 'points'));

        foreach ($request->options as $optionData) {
            $question->options()->create($optionData);
        }

        return response()->json($question->load('options'), 201);
    }

    public function storeAccessCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string|unique:access_codes,code',
            'usage_limit' => 'required|integer|min:0', // 0 = unlimited
            'duration' => 'required|integer|min:1',
            'start_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:start_at',
        ]);

        $code = AccessCode::create($request->only([
            'code', 'usage_limit', 'duration', 'start_at', 'expires_at'
        ]));

        return response()->json($code, 201);
    }

    public function getAccessCodes()
    {
        return response()->json(AccessCode::orderBy('created_at', 'desc')->get());
    }

    public function deleteQuestion($id)
    {
        $question = Question::findOrFail($id);
        $question->delete();
        return response()->json(['message' => 'Question deleted successfully']);
    }

    public function updateQuestion(Request $request, $id)
    {
        $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
        ]);

        $question = Question::findOrFail($id);
        $question->update($request->only('category_id', 'question_text', 'points', 'image_url'));
        
        return response()->json($question);
    }

    public function deleteAccessCode($id)
    {
        $code = AccessCode::findOrFail($id);
        $code->delete();
        return response()->json(['message' => 'Access code deleted successfully']);
    }

    public function updateAccessCode(Request $request, $id)
    {
        $request->validate([
            'code' => 'required|string|unique:access_codes,code,' . $id,
            'usage_limit' => 'required|integer|min:0',
            'duration' => 'required|integer|min:1',
        ]);

        $code = AccessCode::findOrFail($id);
        $code->update($request->only(['code', 'usage_limit', 'duration', 'start_at', 'expires_at']));
        
        return response()->json($code);
    }

    public function resetAttempt($id)
    {
        $attempt = ExamAttempt::findOrFail($id);
        // Soft delete or completely reset
        $attempt->delete(); 
        return response()->json(['message' => 'Participant attempt has been reset']);
    }

    public function deleteCategory($id)
    {
        $category = Category::findOrFail($id);
        if ($category->questions()->count() > 0) {
            return response()->json(['message' => 'Cannot delete category that has questions'], 422);
        }
        $category->delete();
        return response()->json(['message' => 'Category deleted successfully']);
    }

    // --- SUPER ADMIN FEATURES ---

    public function getAdmins(Request $request)
    {
        // Security check: Only super_admin can access
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Get all users with role 'admin'
        $admins = User::where('role', 'admin')->orderBy('created_at', 'desc')->get();
        return response()->json($admins);
    }

    public function storeAdmin(Request $request)
    {
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
        ]);

        $admin = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
            'role' => 'admin', // Explicitly set role
            'email_verified_at' => now(), // Auto verify admin
        ]);

        return response()->json($admin, 201);
    }

    public function deleteAdmin(Request $request, $id)
    {
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $admin = User::findOrFail($id);

        if ($admin->role !== 'admin') {
            return response()->json(['message' => 'Cannot delete non-admin users via this endpoint'], 422);
        }

        $admin->delete();
        return response()->json(['message' => 'Admin deleted successfully']);
    }

    public function getProctoringLogs()
    {
        $logs = \App\Models\ProctoringLog::with(['attempt.user', 'media'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function($log) {
                // Ambil bukti pertama jika ada
                $media = $log->media->first();
                
                return [
                    'id' => $log->id,
                    'name' => $log->attempt->user->name ?? 'Unknown',
                    'email' => $log->attempt->user->email ?? '-',
                    'event_type' => $log->event_type,
                    'severity' => $log->severity,
                    'details' => $log->details,
                    'media_url' => $media ? asset('storage/' . $media->file_path) : null,
                    'media_type' => $media ? $media->media_type : null,
                    'created_at' => $log->created_at,
                ];
            });

        return response()->json($logs);
    }

    public function sendBatchResults()
    {
        // 1. Ambil data dengan hitungan benar/salah
        $attemptsBase = ExamAttempt::with(['user', 'answers'])
            ->whereIn('status', ['submitted', 'forced_submitted'])
            ->get();

        if ($attemptsBase->isEmpty()) {
            return response()->json(['message' => 'Belum ada data peserta yang selesai.'], 404);
        }

        // 2. Map data untuk kemudahan pengolahan
        $processedData = $attemptsBase->map(function($attempt) {
            $emailParts = explode('@', $attempt->user->email);
            $maskedEmail = substr($emailParts[0], 0, 2) . '***@' . $emailParts[1];
            
            // Kalkulasi Benar/Salah
            $correct = $attempt->answers->where('is_correct', true)->count();
            $totalAnswered = $attempt->answers->count();
            $wrong = $totalAnswered - $correct;

            // Kalkulasi Durasi (Dibulatkan 1 desimal)
            $duration = $attempt->started_at && $attempt->submitted_at 
                ? round($attempt->started_at->diffInSeconds($attempt->submitted_at) / 60, 1)
                : 0;

            $violationCount = \App\Models\ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->where('event_type', '!=', 'periodic_snapshot')
                ->count();

            return [
                'name' => $attempt->user->name,
                'email' => $attempt->user->email,
                'email_masked' => $maskedEmail,
                'score' => $attempt->score,
                'correct' => $correct,
                'wrong' => $wrong,
                'start' => $attempt->started_at->format('H:i:s'),
                'end' => $attempt->submitted_at->format('H:i:s'),
                'duration' => $duration,
                'violations' => $violationCount,
                'user_id' => $attempt->user->id,
                'date_cert' => $attempt->submitted_at->format('d F Y')
            ];
        });

        // 3. Sorting untuk dua tabel berbeda
        $allSortedAbjad = $processedData->sortBy('name')->values()->toArray();
        
        // Filter Top 10: Hanya yang lolos verifikasi (0 pelanggaran)
        $top10SortedScore = $processedData
            ->where('violations', 0)
            ->sortByDesc('score')
            ->take(10)
            ->values()
            ->toArray();

        // 4. Generate PDF Transparansi (Landscape)
        try {
            $transReportPdf = Pdf::loadView('reports.transparency_report', [
                'top_attempts' => $top10SortedScore,
                'all_attempts' => $allSortedAbjad
            ]);
            $transReportContent = $transReportPdf->output();
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal membuat laporan: ' . $e->getMessage()], 500);
        }

        // 5. Kirim Email
        $sentCount = 0;
        foreach ($processedData as $item) {
            try {
                // Generate Sertifikat Pribadi (DINONAKTIFKAN SEMENTARA)
                /*
                $certPdf = Pdf::loadView('reports.exam_result', [
                    'name' => $item['name'],
                    'score' => $item['score'],
                    'user_id' => $item['user_id'],
                    'date' => $item['date_cert']
                ]);
                $certContent = $certPdf->output();
                */
                $certContent = null; // Sertifikat dimatikan dulu

                \Illuminate\Support\Facades\Mail::to($item['email'])
                    ->send(new \App\Mail\ExamResultMail($item, $certContent, $transReportContent));
                
                $sentCount++;
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error("Gagal mengirim ke {$item['email']}: " . $e->getMessage());
            }
        }

        return response()->json([
            'message' => "Seluruh hasil ujian dan laporan transparansi telah berhasil dikirim ke peserta."
        ]);
    }

    private function generateCsvString($headers, $rows)
    {
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);
        foreach ($rows as $row) {
            fputcsv($handle, $row);
        }
        rewind($handle);
        $content = stream_get_contents($handle);
        fclose($handle);
        return $content;
    }
}