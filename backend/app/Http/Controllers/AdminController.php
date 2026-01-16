<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\Category;
use App\Models\AccessCode;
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
}