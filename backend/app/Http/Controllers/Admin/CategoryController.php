<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        try {
            if ($request->query('simple')) {
                $categories = Cache::remember('categories_simple_list', 300, function () {
                    return Category::select('id', 'name')->orderBy('name')->get();
                });
                return $this->success($categories);
            }

            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = Category::query()->withStats();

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
            Category::destroy($id);
            return $this->success(null, 'Kategori berhasil dihapus');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kategori', 500, $e);
        }
    }
}
