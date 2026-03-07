<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class QuestionController extends Controller
{
    public function index(Request $request)
    {
        try {
            $search = $request->query('search');
            $categoryId = $request->query('category_id', 'all');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash = $request->query('trash') === 'true';

            $query = $trash ? Question::onlyTrashed() : Question::query();
            $query->with(['category:id,name', 'options']);

            if ($search) {
                $query->where('question_text', 'like', "%{$search}%");
            }

            if ($categoryId && $categoryId !== 'all') {
                $query->where('category_id', $categoryId);
            }

            $query->applySort($sortKey, $sortDir);

            $perPage = $request->query('per_page', 10);
            return $this->success($query->paginate($perPage)->toArray());
        } catch (\Exception $e) {
            Log::error('Fetch Questions Error: ' . $e->getMessage());
            return $this->error('Gagal memuat pertanyaan', 500);
        }
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
            'points' => 'required|integer|min:0',
            'options' => 'required|array|min:2',
            'options.*.option_text' => 'required|string',
            'options.*.is_correct' => 'required',
        ]);

        try {
            $question = DB::transaction(function () use ($validated) {
                $question = Question::create([
                    'category_id' => $validated['category_id'],
                    'question_text' => $validated['question_text'],
                    'points' => $validated['points'],
                ]);

                $question->syncOptions($validated['options']);
                return $question->load('options');
            });

            return $this->success($question, 'Pertanyaan berhasil disimpan', 201);
        } catch (\Exception $e) {
            Log::error('Store Question Error: ' . $e->getMessage());
            return $this->error('Gagal menyimpan pertanyaan. Pastikan format data benar.', 500);
        }
    }

    public function show($id)
    {
        try {
            $question = Question::withTrashed()->with('options')->findOrFail($id);
            return $this->success($question);
        } catch (\Exception $e) {
            return $this->error('Pertanyaan tidak ditemukan', 404);
        }
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
            'points' => 'required|integer|min:0',
            'options' => 'required|array|min:2',
            'options.*.option_text' => 'required|string',
            'options.*.is_correct' => 'required',
        ]);

        try {
            $question = Question::findOrFail($id);

            DB::transaction(function () use ($question, $validated) {
                $question->update([
                    'category_id' => $validated['category_id'],
                    'question_text' => $validated['question_text'],
                    'points' => $validated['points'],
                ]);

                $question->syncOptions($validated['options']);
            });

            return $this->success($question->load('options'), 'Pertanyaan berhasil diperbarui');
        } catch (\Exception $e) {
            Log::error('Update Question Error: ' . $e->getMessage());
            return $this->error('Gagal memperbarui pertanyaan.', 500);
        }
    }

    public function destroy($id)
    {
        try {
            $question = Question::withTrashed()->findOrFail($id);
            
            if (request()->query('force') === 'true') {
                $question->options()->delete();
                $question->forceDelete();
                return $this->success(null, 'Pertanyaan dihapus permanen');
            }

            $question->delete();
            return $this->success(null, 'Pertanyaan dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            Log::error('Delete Question Error: ' . $e->getMessage());
            return $this->error('Gagal menghapus pertanyaan', 500);
        }
    }

    public function restore($id)
    {
        try {
            $question = Question::onlyTrashed()->findOrFail($id);
            $question->restore();
            return $this->success(null, 'Pertanyaan berhasil dipulihkan');
        } catch (\Exception $e) {
            Log::error('Restore Question Error: ' . $e->getMessage());
            return $this->error('Gagal memulihkan pertanyaan', 500);
        }
    }
}
