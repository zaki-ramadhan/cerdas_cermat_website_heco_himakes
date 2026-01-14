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
        ]);
    }

    public function getParticipants()
    {
        $participants = User::where('role', 'user')
            ->with(['examAttempt' => function($q) {
                $q->latest();
            }])
            ->get();
        
        return response()->json($participants);
    }

    public function getCategories()
    {
        return response()->json(Category::all());
    }

    public function storeCategory(Request $request)
    {
        $request->validate(['name' => 'required|string']);
        $category = Category::create($request->all());
        return response()->json($category, 201);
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

    public function generateAccessCodes(Request $request)
    {
        $request->validate([
            'count' => 'required|integer|min:1|max:100',
            'expires_at' => 'nullable|date',
        ]);

        $codes = [];
        for ($i = 0; $i < $request->count; $i++) {
            $codes[] = AccessCode::create([
                'code' => strtoupper(Str::random(8)),
                'expires_at' => $request->expires_at,
            ]);
        }

        return response()->json($codes, 201);
    }

    public function getAccessCodes()
    {
        return response()->json(AccessCode::with('user')->get());
    }
}