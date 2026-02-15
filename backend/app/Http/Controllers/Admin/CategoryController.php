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
                $categories = Cache::remember('categories_simple_list', 300, function () {
                    return Category::select('id', 'name')->orderBy('name')->get();
                });
                return response()->json($categories);
            }

            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = Category::query()
                ->leftJoin('questions', 'categories.id', '=', 'questions.category_id')
                ->leftJoin('exam_answers', 'questions.id', '=', 'exam_answers.question_id')
                ->leftJoin('exam_attempts', 'exam_answers.exam_attempt_id', '=', 'exam_attempts.id')
                ->select(
                    'categories.*'
                )
                ->selectRaw('COUNT(DISTINCT questions.id) as questions_count')
                ->selectRaw('COUNT(CASE WHEN exam_attempts.status IN ("submitted", "forced_submitted") THEN exam_answers.id END) as total_answers')
                ->selectRaw('SUM(CASE WHEN exam_answers.is_correct = 1 AND exam_attempts.status IN ("submitted", "forced_submitted") THEN 1 ELSE 0 END) as correct_answers')
                ->selectRaw("CASE WHEN COUNT(CASE WHEN exam_attempts.status IN ('submitted', 'forced_submitted') THEN exam_answers.id END) = 0 THEN 0 ELSE ROUND(SUM(CASE WHEN exam_answers.is_correct = 1 AND exam_attempts.status IN ('submitted', 'forced_submitted') THEN 1 ELSE 0 END) / COUNT(CASE WHEN exam_attempts.status IN ('submitted', 'forced_submitted') THEN exam_answers.id END) * 100, 1) END as avg_score")
                ->groupBy('categories.id');

            if ($search) {
                $query->where('categories.name', 'like', "%{$search}%");
            }

            $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
            match ($sortKey) {
                'oldest' => $query->orderBy('categories.created_at', 'asc'),
                'az' => $query->orderBy('categories.name', 'asc'),
                'za' => $query->orderBy('categories.name', 'desc'),
                'questions_count' => $query->orderByRaw('questions_count ' . $sortDir),
                'avg_score' => $query->orderByRaw('avg_score ' . $sortDir),
                default => $query->orderBy('categories.created_at', $sortDir),
            };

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
