<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccessCode;
use Illuminate\Http\Request;

class AccessCodeController extends Controller
{
    public function index(Request $request)
    {
        try {
            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash = $request->query('trash') === 'true';

            $query = $trash ? AccessCode::onlyTrashed() : AccessCode::query();

            if ($search) {
                $query->where('code', 'like', "%{$search}%")
                      ->orWhere('description', 'like', "%{$search}%");
            }

            $query->applySort($sortKey, $sortDir);

            $perPage = $request->query('per_page', 10);
            return $this->success($query->paginate($perPage)->toArray());
        } catch (\Exception $e) {
            return $this->error('Gagal memuat kode akses', 500, $e);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'code' => 'required|string|unique:access_codes,code',
                'usage_limit' => 'required|integer|min:0',
                'duration' => 'required|integer|min:1',
                'start_at' => 'nullable|date',
                'expires_at' => 'nullable|date|after_or_equal:start_at',
                'description' => 'nullable|string'
            ]);

            $accessCode = AccessCode::create($validated);
            return $this->success($accessCode, 'Kode akses berhasil dibuat', 201);
        } catch (\Exception $e) {
            return $this->error('Gagal membuat kode akses', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $validated = $request->validate([
                'code' => 'required|string|unique:access_codes,code,' . $id,
                'usage_limit' => 'required|integer|min:0',
                'duration' => 'required|integer|min:1',
                'start_at' => 'nullable|date',
                'expires_at' => 'nullable|date|after_or_equal:start_at',
                'description' => 'nullable|string'
            ]);

            $accessCode = AccessCode::findOrFail($id);
            $accessCode->update($validated);
            return $this->success($accessCode, 'Kode akses berhasil diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui kode akses', 500, $e);
        }
    }

    public function toggle($id)
    {
        try {
            $accessCode = AccessCode::findOrFail($id);
            $accessCode->update(['is_active' => !$accessCode->is_active]);
            
            return $this->success($accessCode, 'Status kode akses berhasil diubah');
        } catch (\Exception $e) {
            return $this->error('Gagal mengubah status', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $accessCode = AccessCode::withTrashed()->findOrFail($id);
            
            if (request()->query('force') === 'true') {
                $accessCode->forceDelete();
                return $this->success(null, 'Kode akses dihapus permanen');
            }

            $accessCode->delete();
            return $this->success(null, 'Kode akses dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kode akses', 500, $e);
        }
    }

    public function restore($id)
    {
        try {
            $accessCode = AccessCode::onlyTrashed()->findOrFail($id);
            $accessCode->restore();
            return $this->success(null, 'Kode akses berhasil dipulihkan');
        } catch (\Exception $e) {
            return $this->error('Gagal memulihkan kode akses', 500, $e);
        }
    }
}
