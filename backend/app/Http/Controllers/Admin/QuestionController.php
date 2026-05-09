<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Traits\HandlesTrash;
use App\Traits\LogsActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestionController extends Controller
{
    use HandlesTrash, LogsActivity;

    protected $model = Question::class;

    protected function checkUniqueConflict($item)
    {
        if ($item->category()->onlyTrashed()->exists()) {
            return "Gagal memulihkan! Kategori '{$item->category->name}' soal ini masih berada di tempat sampah. Pulihkan kategori terlebih dahulu.";
        }
        return false;
    }

    protected function beforeForceDelete($item)
    {
        $item->options()->delete();
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $categoryId = $request->query('category_id', 'all');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $trash = $request->query('trash') === 'true';

        $query = Question::with(['category', 'options']);
        if ($trash) $query->onlyTrashed();
        if ($search) $query->where('question_text', 'like', "%{$search}%");
        if ($categoryId && $categoryId !== 'all') $query->where('category_id', $categoryId);

        $query->applySort($sortKey, $sortDir, [
            'name_asc' => fn($q) => $q->orderBy('question_text', 'asc'),
            'name_desc' => fn($q) => $q->orderBy('question_text', 'desc'),
            'cat_az' => fn($q) => $q->join('categories', 'questions.category_id', '=', 'categories.id')->orderBy('categories.name', 'asc')->select('questions.*'),
            'cat_za' => fn($q) => $q->join('categories', 'questions.category_id', '=', 'categories.id')->orderBy('categories.name', 'desc')->select('questions.*'),
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);

        return response()->json($query->paginate($request->query('per_page', 10)));
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'question_text' => 'required',
                'options' => 'required|array|size:5',
                'options.*.option_text' => 'required',
                'options.*.is_correct' => 'required|boolean',
            ]);

            return DB::transaction(function () use ($request, $validated) {
                $question = Question::create([
                    'category_id' => $request->input('category_id'),
                    'question_text' => $request->input('question_text'),
                    'points' => 1,
                ]);
                foreach ($validated['options'] as $option) {
                    $question->options()->create($option);
                }
                return $this->success($question->load('options'), 'Pertanyaan berhasil dibuat', 201);
            });
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal membuat pertanyaan', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $question = Question::findOrFail($id);
            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'question_text' => 'required',
                'options' => 'required|array|size:5',
                'options.*.option_text' => 'required',
                'options.*.is_correct' => 'required|boolean',
            ]);

            return DB::transaction(function () use ($request, $question, $validated) {
                $question->update([
                    'category_id' => $request->input('category_id'),
                    'question_text' => $request->input('question_text'),
                    'points' => 1,
                ]);
                $question->options()->delete();
                foreach ($validated['options'] as $option) {
                    $question->options()->create($option);
                }
                return $this->success($question->load('options'), 'Pertanyaan berhasil diperbarui');
            });
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui pertanyaan', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $question = Question::withTrashed()->findOrFail($id);
            if (request()->query('force') === 'true') {
                DB::transaction(function () use ($question) {
                    $question->options()->delete();
                    $question->forceDelete();
                });
                return $this->success(null, 'Pertanyaan dihapus permanen');
            }
            $question->delete();
            return $this->success(null, 'Pertanyaan dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus pertanyaan', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request, function ($type) {
            if ($type === 'all') {
                $query = Question::query()->whereNull('deleted_at');
                $count = (clone $query)->count();
                $query->delete();

                if ($count > 0) {
                    $this->logActivity('DELETE', 'Question', [
                        'summary' => "Memindahkan {$count} soal aktif ke tempat sampah.",
                        'count' => $count,
                    ]);
                }

                return $this->success(['processed_count' => $count], 'Seluruh pertanyaan aktif dipindahkan ke sampah');
            }
            return $this->error('Kriteria tidak valid', 422);
        });
    }
}
