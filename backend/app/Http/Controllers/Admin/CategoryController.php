<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Support\Facades\DB;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    use HandlesTrash;

    protected $model = Category::class;

    protected function checkUniqueConflict($item)
    {
        if (Category::where('name', $item->name)->whereNull('deleted_at')->exists()) {
            return "Gagal memulihkan! Kategori dengan nama '{$item->name}' sudah ada di daftar aktif.";
        }
        return false;
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $trash = $request->query('trash') === 'true';

        $query = Category::withStats()->with(['questions']);
        if ($trash) $query->onlyTrashed();
        if ($search) $query->where('name', 'like', "%{$search}%");

        $query->applySort($sortKey, $sortDir, [
            'score' => fn($q, $dir) => $q->orderBy('avg_score', $dir),
            'name_asc' => fn($q) => $q->orderBy('name', 'asc'),
            'name_desc' => fn($q) => $q->orderBy('name', 'desc'),
            'count_asc' => fn($q) => $q->orderBy('questions_count', 'asc'),
            'count_desc' => fn($q) => $q->orderBy('questions_count', 'desc'),
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);

        return response()->json($query->paginate($request->query('per_page', 10)));
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255|unique:categories,name',
                'description' => 'nullable|string'
            ]);
            $category = Category::create($validated);
            return $this->success($category, 'Kategori berhasil dibuat', 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal membuat kategori', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $category = Category::findOrFail($id);
            $validated = $request->validate([
                'name' => 'required|string|max:255|unique:categories,name,' . $id,
                'description' => 'nullable|string'
            ]);
            $category->update($validated);
            return $this->success($category, 'Kategori berhasil diperbarui');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui kategori', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $category = Category::withTrashed()->findOrFail($id);

            DB::transaction(function () use ($category) {
                if (request()->query('force') === 'true') {
                    $this->purgeCategoryQuestions($category);
                    $category->forceDelete();
                    return;
                }

                $category->questions()
                    ->whereNull('deleted_at')
                    ->delete();

                $category->delete();
            });

            if (request()->query('force') === 'true') {
                return $this->success(null, 'Kategori dan seluruh soal di dalamnya dihapus permanen');
            }

            return $this->success(null, 'Kategori dan seluruh soal di dalamnya dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kategori', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request);
    }

    protected function afterRestore($item)
    {
        $item->questions()->onlyTrashed()->restore();
    }

    protected function beforeForceDelete($item)
    {
        $this->purgeCategoryQuestions($item);
    }

    private function purgeCategoryQuestions(Category $category): void
    {
        $category->questions()
            ->withTrashed()
            ->get()
            ->each(function ($question) {
                $question->options()->delete();
                $question->forceDelete();
            });
    }
}
