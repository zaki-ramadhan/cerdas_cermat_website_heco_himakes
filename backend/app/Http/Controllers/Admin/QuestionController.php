<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Http\Request;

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

            $query = Question::query()
                ->select('id', 'category_id', 'question_text', 'points', 'created_at')
                ->with(['category:id,name', 'options']);

            if ($search) $query->where('question_text', 'like', "%{$search}%");
            if ($categoryId && $categoryId !== 'all') $query->where('category_id', $categoryId);

            $query->applySort($sortKey, $sortDir, [
                'cat_az' => fn($q, $dir) => $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                    ->orderBy('categories.name', 'asc')
                    ->orderBy('questions.created_at', 'desc')
                    ->select('questions.*'),
                'cat_za' => fn($q, $dir) => $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                    ->orderBy('categories.name', 'desc')
                    ->orderBy('questions.created_at', 'desc')
                    ->select('questions.*'),
            ]);

            return $this->success($query->paginate($perPage)->toArray());
        } catch (\Exception $e) {
            return $this->error('Gagal memuat soal', 500, $e);
        }
    }

    public function show($id)
    {
        try {
            $question = Question::with(['category:id,name', 'options'])->findOrFail($id);
            return $this->success($question);
        } catch (\Exception $e) {
            return $this->error('Soal tidak ditemukan', 404, $e);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'question_text' => 'required|string',
                'points' => 'required|numeric|min:0',
                'options' => 'required|array|min:2',
                'options.*.option_text' => 'required|string',
                'options.*.is_correct' => 'required|boolean',
            ]);

            $question = Question::create($request->only('category_id', 'question_text', 'points'));
            $question->options()->createMany($request->options);

            return $this->success($question->load('options'), 'Soal berhasil disimpan', 201);
        } catch (\Exception $e) {
            return $this->error('Gagal menyimpan soal', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $question = Question::findOrFail($id);
            $question->update($request->only('category_id', 'question_text', 'points'));

            $question->syncOptions($request->options);
            
            return $this->success($question->load('options'), 'Soal berhasil diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui soal', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            Question::destroy($id);
            return $this->success(null, 'Soal berhasil dihapus');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus soal', 500, $e);
        }
    }
}
