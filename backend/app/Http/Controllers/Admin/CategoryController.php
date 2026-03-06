<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        try {
            if ($request->query('simple')) {
                return $this->success(Category::select('id', 'name')->orderBy('name')->get());
            }

            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash = $request->query('trash') === 'true';

            $query = $trash ? Category::onlyTrashed() : Category::query();
            $query->withStats();

            if ($search) {
                $query->where('name', 'like', "%{$search}%");
            }

            $query->applySort($sortKey, $sortDir);
            $query->orderBy('categories.id', 'asc');

            $perPage = $request->query('per_page', 10);
            return $this->success($query->paginate($perPage)->toArray());
        } catch (\Exception $e) {
            return $this->error('Gagal memuat kategori', 500, $e);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'nullable|string'
            ]);

            $category = Category::create($validated);
            return $this->success($category, 'Kategori berhasil disimpan', 201);
        } catch (\Exception $e) {
            return $this->error('Gagal menyimpan kategori', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'nullable|string'
            ]);

            $category = Category::findOrFail($id);
            $category->update($validated);
            return $this->success($category, 'Kategori berhasil diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui kategori', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $category = Category::withTrashed()->findOrFail($id);
            
            if (request()->query('force') === 'true') {
                $category->forceDelete();
                return $this->success(null, 'Kategori dihapus permanen');
            }

            if ($category->questions()->exists()) {
                return $this->error('Gagal menghapus! Kategori ini masih memiliki pertanyaan aktif.', 422);
            }

            $category->delete();
            return $this->success(null, 'Kategori dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kategori', 500, $e);
        }
    }

    public function restore($id)
    {
        try {
            $category = Category::onlyTrashed()->findOrFail($id);
            $category->restore();
            return $this->success(null, 'Kategori berhasil dipulihkan');
        } catch (\Exception $e) {
            return $this->error('Gagal memulihkan kategori', 500, $e);
        }
    }
}
