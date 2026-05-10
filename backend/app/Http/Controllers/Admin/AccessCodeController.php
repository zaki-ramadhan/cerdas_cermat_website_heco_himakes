<?php

namespace App\Http\Controllers\Admin;

use App\Events\EmailProgressUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AccessCodeResource;
use App\Models\AccessCode;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;
use App\Models\User;
use App\Jobs\SendAccessCodeJob;
use Illuminate\Support\Facades\Cache;
use App\Traits\LogsActivity;

class AccessCodeController extends Controller
{
    use HandlesTrash, LogsActivity;

    protected $model = AccessCode::class;

    protected function checkUniqueConflict($item)
    {
        if (AccessCode::where('code', $item->code)->whereNull('deleted_at')->exists()) {
            return "Gagal memulihkan! Kode akses '{$item->code}' sudah ada di daftar aktif.";
        }
        return false;
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $trash = $request->query('trash') === 'true';

        $query = AccessCode::query();
        if ($trash) $query->onlyTrashed();
        if ($search) $query->where('code', 'like', "%{$search}%");

        if ($status !== 'all') {
            $now = now();
            switch ($status) {
                case 'active': $query->where('is_active', true)->where(fn($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $now))->where(fn($q) => $q->where('usage_limit', 0)->orWhereColumn('usage_count', '<', 'usage_limit')); break;
                case 'inactive': $query->where('is_active', false); break;
                case 'expired': $query->whereNotNull('expires_at')->where('expires_at', '<=', $now); break;
                case 'full': $query->where('usage_limit', '>', 0)->whereColumn('usage_count', '>=', 'usage_limit'); break;
            }
        }

        $query->applySort($sortKey, $sortDir, [
            'code_az' => fn($q) => $q->orderBy('code', 'asc'),
            'code_za' => fn($q) => $q->orderBy('code', 'desc'),
            'usage_asc' => fn($q) => $q->orderBy('usage_count', 'asc'),
            'usage_desc' => fn($q) => $q->orderBy('usage_count', 'desc'),
            'duration_asc' => fn($q) => $q->orderBy('duration', 'asc'),
            'duration_desc' => fn($q) => $q->orderBy('duration', 'desc'),
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);

        $paginator = $query->paginate($request->query('per_page', 10));

        return response()->json([
            'data' => AccessCodeResource::collection($paginator->getCollection()),
            'total' => $paginator->total(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'code' => 'required|string|max:20|unique:access_codes,code',
                'usage_limit' => 'required|integer|min:0',
                'duration' => 'required|integer|min:1',
                'start_at' => 'nullable|date',
                'expires_at' => 'nullable|date',
                'is_active' => 'boolean'
            ]);
            $code = AccessCode::create($validated);
            return $this->success($code, 'Kode akses berhasil dibuat', 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal membuat kode akses', 500, $e);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $code = AccessCode::findOrFail($id);
            $validated = $request->validate([
                'code' => 'required|string|max:20|unique:access_codes,code,' . $id,
                'usage_limit' => 'required|integer|min:0',
                'duration' => 'required|integer|min:1',
                'start_at' => 'nullable|date',
                'expires_at' => 'nullable|date',
                'is_active' => 'boolean'
            ]);
            $code->update($validated);
            return $this->success($code, 'Kode akses berhasil diperbarui');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui kode akses', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $code = AccessCode::withTrashed()->findOrFail($id);
            if (request()->query('force') === 'true') {
                $code->forceDelete();
                return $this->success(null, 'Kode akses dihapus permanen');
            }
            $code->delete();
            return $this->success(null, 'Kode akses dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus kode akses', 500, $e);
        }
    }

    public function toggleActive($id)
    {
        try {
            $code = AccessCode::findOrFail($id);
            $code->update(['is_active' => !$code->is_active]);
            return $this->success($code, 'Status kode akses diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal mengubah status', 500, $e);
        }
    }

    // Route alias: /access-codes/toggle/{id}
    public function toggle($id)
    {
        return $this->toggleActive($id);
    }

    public function send(Request $request)
    {
        try {
            $validated = $request->validate([
                'id' => 'required|integer|exists:access_codes,id',
                'user_ids' => 'nullable|array',
                'user_ids.*' => 'integer',
            ]);

            $accessCode = AccessCode::findOrFail($validated['id']);
            if (!$accessCode->isValid()) {
                return $this->error('Kode akses tidak aktif / sudah kedaluwarsa / kuota penuh.', 422);
            }

            $userIds = $validated['user_ids'] ?? [];
            if (empty($userIds)) {
                // Default behavior: send to participants that are not currently in an active exam session.
                $userIds = User::where('role', 'user')
                    ->whereDoesntHave('examAttempts', function ($query) {
                        $query->where('status', 'in_progress');
                    })
                    ->pluck('id')
                    ->toArray();
            } else {
                $userIds = User::where('role', 'user')->whereIn('id', $userIds)->pluck('id')->toArray();
            }

            if (empty($userIds)) {
                return $this->error('Tidak ada peserta yang memenuhi kriteria pengiriman.', 404);
            }

            $lockKey = "dispatch_access_code_email_batch:{$accessCode->id}";
            $lockAcquired = Cache::add($lockKey, now()->timestamp, now()->addMinutes(10));

            if (!$lockAcquired) {
                return $this->error('Antrean pengiriman untuk kode akses ini baru saja dibuat. Tunggu beberapa saat sebelum mencoba lagi.', 429);
            }

            try {
                broadcast(new EmailProgressUpdated([
                    'total' => count($userIds),
                    'current' => 0,
                    'processed' => 0,
                    'sent' => 0,
                    'failed' => 0,
                    'is_finished' => false,
                    'stage' => 'preparing',
                    'message' => 'Menyiapkan email kode akses untuk ' . count($userIds) . ' peserta...',
                    'type' => 'access_code',
                ]));
            } catch (\Throwable $e) {
                \Log::warning('Access code controller progress broadcast failed', [
                    'message' => $e->getMessage(),
                    'access_code_id' => $accessCode->id,
                ]);
            }

            SendAccessCodeJob::dispatch($accessCode, $userIds, $lockKey);
            $this->logActivity(
                'SEND',
                'AccessCode',
                "Menjadwalkan pengiriman kode akses {$accessCode->code} ke " . count($userIds) . " peserta."
            );
            return $this->success([ 'total' => count($userIds) ], 'Persiapan pengiriman email kode akses dimulai.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memulai pengiriman kode akses', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request, function ($type) {
            switch ($type) {
                case 'expired':
                    $query = AccessCode::whereNotNull('expires_at')->where('expires_at', '<=', now())->whereNull('deleted_at');
                    $count = (clone $query)->count();
                    $query->delete();
                    if ($count > 0) {
                        $this->logActivity('DELETE', 'AccessCode', [
                            'summary' => "Memindahkan {$count} kode akses kedaluwarsa ke tempat sampah.",
                            'count' => $count,
                        ]);
                    }
                    return $this->success(['processed_count' => $count], 'Kode akses kedaluwarsa dibersihkan');
                case 'fully_used':
                    $query = AccessCode::where('usage_limit', '>', 0)->whereColumn('usage_count', '>=', 'usage_limit')->whereNull('deleted_at');
                    $count = (clone $query)->count();
                    $query->delete();
                    if ($count > 0) {
                        $this->logActivity('DELETE', 'AccessCode', [
                            'summary' => "Memindahkan {$count} kode akses habis kuota ke tempat sampah.",
                            'count' => $count,
                        ]);
                    }
                    return $this->success(['processed_count' => $count], 'Kode akses habis kuota dibersihkan');
                default: return $this->error('Kriteria tidak valid', 422);
            }
        });
    }
}
