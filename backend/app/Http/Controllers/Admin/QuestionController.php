<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class QuestionController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search = $request->query('search');
            $categoryId = $request->query('category_id', 'all');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $q = Question::query()
                ->select('id', 'category_id', 'question_text', 'points', 'created_at')
                ->with(['category:id,name', 'options']);

            if ($search) $q->where('question_text', 'like', "%{$search}%");
            if ($categoryId && $categoryId !== 'all') $q->where('category_id', $categoryId);

            $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
            
            // Normalize frontend sort keys
            if ($sortKey === 'newest') { $sortKey = 'created_at'; $sortDir = 'desc'; }
            if ($sortKey === 'oldest') { $sortKey = 'created_at'; $sortDir = 'asc'; }

            switch ($sortKey) {
                case 'created_at':
                    $q->orderBy('created_at', $sortDir)->orderBy('id', 'asc');
                    break;
                case 'points':
                case 'points_desc':
                case 'points_asc':
                    $q->orderBy('points', $sortDir)->orderBy('id', 'asc');
                    break;
                case 'az':
                case 'name_asc':
                    $q->orderBy('question_text', 'asc')->orderBy('id', 'asc');
                    break;
                case 'za':
                case 'name_desc':
                    $q->orderBy('question_text', 'desc')->orderBy('id', 'asc');
                    break;
                case 'cat_az':
                    $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                        ->orderBy('categories.name', 'asc')
                        ->orderBy('questions.created_at', 'desc')
                        ->select('questions.*');
                    break;
                case 'cat_za':
                    $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                        ->orderBy('categories.name', 'desc')
                        ->orderBy('questions.created_at', 'desc')
                        ->select('questions.*');
                    break;
                default:
                    $q->orderBy('created_at', 'desc')->orderBy('id', 'asc');
                    break;
            }

            return response()->json($q->paginate($perPage));
        } catch (\Exception $e) {
            Log::error('Questions Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat soal'], 500);
        }
    }

    public function show($id)
    {
        try {
            $question = Question::with(['category:id,name', 'options'])->findOrFail($id);
            return response()->json($question);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Soal tidak ditemukan'], 404);
        }
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'category_id' => 'required|exists:categories,id',
                'question_text' => 'required|string',
                'points' => 'required|numeric|min:0',
                'options' => 'required|array|min:2',
                'options.*.option_text' => 'required|string',
                'options.*.is_correct' => 'required|boolean',
            ]);

            $question = Question::create($request->only('category_id', 'question_text', 'points'));
            foreach ($request->options as $opt) {
                $question->options()->create($opt);
            }
            return response()->json($question->load('options'), 201);
        } catch (\Exception $e) {
            Log::error('Store Question Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menyimpan soal'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $question = Question::findOrFail($id);
            $question->update($request->only('category_id', 'question_text', 'points'));

            $question->options()->delete();
            foreach ($request->options as $opt) {
                $question->options()->create($opt);
            }
            return response()->json($question->load('options'));
        } catch (\Exception $e) {
            Log::error('Update Question Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memperbarui soal'], 500);
        }
    }

    public function destroy($id)
    {
        try {
            Question::destroy($id);
            return response()->json(['message' => 'Soal berhasil dihapus']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal menghapus soal'], 500);
        }
    }
}
