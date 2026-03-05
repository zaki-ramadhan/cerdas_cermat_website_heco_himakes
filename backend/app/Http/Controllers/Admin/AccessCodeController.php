<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AccessCodeResource;
use App\Models\AccessCode;
use App\Jobs\SendAccessCodeJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AccessCodeController extends Controller
{
    public function index(Request $request)
    {
        try {
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $query = AccessCode::query();

            if ($search) {
                $query->where('code', 'like', "%{$search}%");
            }

            if ($status !== 'all') {
                $now = now();
                if ($status === 'active') {
                    $query->where('is_active', 1)
                        ->where(function ($q) use ($now) {
                            $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
                        })
                        ->where(function ($q) {
                            $q->where('usage_limit', 0)->orWhereRaw('usage_count < usage_limit');
                        });
                } elseif ($status === 'inactive') {
                    $query->where('is_active', 0);
                } elseif ($status === 'expired') {
                    $query->whereNotNull('expires_at')->where('expires_at', '<=', $now);
                } elseif ($status === 'full') {
                    $query->where('usage_limit', '>', 0)->whereRaw('usage_count >= usage_limit');
                }
            }

            $query->applySort($sortKey, $sortDir, [
                'az' => fn($q, $dir) => $q->orderBy('code', 'asc'),
                'za' => fn($q, $dir) => $q->orderBy('code', 'desc'),
                'usage_desc' => fn($q, $dir) => $q->orderBy('usage_count', 'desc'),
                'usage_asc' => fn($q, $dir) => $q->orderBy('usage_count', 'asc'),
                'duration_desc' => fn($q, $dir) => $q->orderBy('duration', 'desc'),
                'duration_asc' => fn($q, $dir) => $q->orderBy('duration', 'asc'),
            ]);

            $query->orderBy('id', 'asc');

            $perPage = $request->query('per_page', 10);
            $results = $query->paginate($perPage);

            $resourceCollection = AccessCodeResource::collection($results);
            
            $responseData = $results->toArray();
            $responseData['data'] = $resourceCollection->toArray($request);

            return $this->success($responseData);
        } catch (\Exception $e) {
            return $this->error('Gagal memuat kode akses', 500, $e);
        }
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'code' => 'required|string|unique:access_codes,code',
                'usage_limit' => 'required|integer|min:0',
                'expires_at' => 'nullable|date',
                'description' => 'nullable|string'
            ]);

            $code = AccessCode::create($request->all());
            return $this->success(new AccessCodeResource($code), 'Kode akses berhasil disimpan', 201);
        } catch (\Exception $e) {
            return $this->error('Gagal menyimpan kode akses', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $code = AccessCode::findOrFail($id);
            $request->validate([
                'code' => 'required|string|unique:access_codes,code,' . $id,
                'usage_limit' => 'required|integer|min:0',
                'expires_at' => 'nullable|date',
                'description' => 'nullable|string'
            ]);

            $code->update($request->all());
            return $this->success(new AccessCodeResource($code), 'Kode akses berhasil diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui kode akses', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            AccessCode::destroy($id);
            return $this->success(null, 'Kode akses berhasil dihapus');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kode akses', 500, $e);
        }
    }

    public function toggle($id)
    {
        try {
            $code = AccessCode::findOrFail($id);
            
            if (!$code->is_active) {
                if (!$code->isUsable()) {
                    $reason = $code->status_label === 'expired' ? 'masa berlaku sudah habis' : 'kuota penggunaan sudah penuh';
                    return $this->error("Gagal mengaktifkan. Kode ini tidak dapat digunakan karena {$reason}.", 422);
                }
                
                AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
            }

            $code->is_active = !$code->is_active;
            $code->save();
            
            return $this->success(new AccessCodeResource($code), 'Status kode akses berhasil diubah');
        } catch (\Exception $e) {
            return $this->error('Gagal mengubah status kode akses', 500, $e);
        }
    }

    public function send(Request $request)
    {
        try {
            $request->validate([
                'id' => 'required|exists:access_codes,id',
                'user_ids' => 'nullable|array'
            ]);

            $code = AccessCode::findOrFail($request->input('id'));
            $userIds = $request->input('user_ids', []);

            SendAccessCodeJob::dispatch($code, (array)$userIds);

            return $this->success(null, 'Proses pengiriman kode akses dimulai.');
        } catch (\Exception $e) {
            return $this->error('Gagal mengirim kode akses', 500, $e);
        }
    }
}
