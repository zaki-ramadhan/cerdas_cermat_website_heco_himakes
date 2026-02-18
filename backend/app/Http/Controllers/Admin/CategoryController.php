<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        try {
            if ($request->query('simple')) {
                return Cache::remember('categories_simple_list', 300, function () {
                    return Category::select('id', 'name')->orderBy('name')->get();
                });
            }

            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = Category::query()
                ->withCount('questions')
                ->addSelect([
                    'total_answers' => \App\Models\ExamAnswer::whereHas('question', function ($q) {
                        $q->whereColumn('category_id', 'categories.id');
                    })->whereHas('attempt', function ($q) {
                        $q->whereIn('status', ['submitted', 'forced_submitted']);
                    })->selectRaw('count(*)'),

                    'correct_answers' => \App\Models\ExamAnswer::whereHas('question', function ($q) {
                        $q->whereColumn('category_id', 'categories.id');
                    })->whereHas('attempt', function ($q) {
                        $q->whereIn('status', ['submitted', 'forced_submitted']);
                    })->where('is_correct', 1)->selectRaw('count(*)'),
                ]);

            if ($search) {
                $query->where('name', 'like', "%{$search}%");
            }

            $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
            
            // Note: Since we use subqueries for total_answers/correct_answers, 
            // the avg_score calculation is done in PHP or we can wrap it in a raw select.
            $query->selectRaw("
                CASE 
                    WHEN (
                        SELECT count(*) FROM exam_answers 
                        JOIN questions ON exam_answers.question_id = questions.id 
                        JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                        WHERE questions.category_id = categories.id 
                        AND exam_attempts.status IN ('submitted', 'forced_submitted')
                    ) = 0 THEN 0 
                    ELSE ROUND(
                        (SELECT count(*) FROM exam_answers 
                         JOIN questions ON exam_answers.question_id = questions.id 
                         JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                         WHERE questions.category_id = categories.id 
                         AND exam_attempts.status IN ('submitted', 'forced_submitted')
                         AND exam_answers.is_correct = 1) / 
                        (SELECT count(*) FROM exam_answers 
                         JOIN questions ON exam_answers.question_id = questions.id 
                         JOIN exam_attempts ON exam_answers.exam_attempt_id = exam_attempts.id
                         WHERE questions.category_id = categories.id 
                         AND exam_attempts.status IN ('submitted', 'forced_submitted')) * 100, 1
                    ) 
                END as avg_score
            ");

            match ($sortKey) {
                'oldest' => $query->orderBy('categories.created_at', 'asc'),
                'az', 'name_asc' => $query->orderBy('name', 'asc'),
                'za', 'name_desc' => $query->orderBy('name', 'desc'),
                'count_desc', 'questions_count' => $query->orderBy('questions_count', 'desc'),
                'count_asc' => $query->orderBy('questions_count', 'asc'),
                'score_desc', 'avg_score' => $query->orderByRaw('avg_score desc'),
                'score_asc' => $query->orderByRaw('avg_score asc'),
                default => $query->orderBy('created_at', $sortDir),
            };

            $query->orderBy('categories.id', 'asc');

            return response()->json($query->get());
        } catch (\Exception $e) {
            Log::error('Categories Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat kategori'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'nullable|string'
            ]);

            $category = Category::create($request->all());
            Cache::forget('categories_simple_list');
            return response()->json($category, 201);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal menyimpan kategori'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'nullable|string'
            ]);

            $category = Category::findOrFail($id);
            $category->update($request->all());
            Cache::forget('categories_simple_list');
            return response()->json($category);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal memperbarui kategori'], 500);
        }
    }

    public function destroy($id)
    {
        try {
            Category::destroy($id);
            Cache::forget('categories_simple_list');
            return response()->json(['message' => 'Kategori berhasil dihapus']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal menghapus kategori'], 500);
        }
    }
}
