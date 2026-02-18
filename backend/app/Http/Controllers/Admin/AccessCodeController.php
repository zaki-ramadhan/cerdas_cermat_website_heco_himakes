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

        $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
        switch ($sortKey) {
            case 'oldest':
                $query->orderBy('created_at', 'asc');
                break;
            case 'az':
                $query->orderBy('code', 'asc');
                break;
            case 'za':
                $query->orderBy('code', 'desc');
                break;
            case 'usage_desc':
                $query->orderBy('usage_count', 'desc');
                break;
            case 'usage_asc':
                $query->orderBy('usage_count', 'asc');
                break;
            case 'duration_desc':
                $query->orderBy('duration', 'desc');
                break;
            case 'duration_asc':
                $query->orderBy('duration', 'asc');
                break;
            default:
                $query->orderBy('created_at', $sortDir);
                break;
        }

        $query->orderBy('id', 'asc');

        $perPage = $request->query('per_page', 10);
        $results = $query->paginate($perPage);

        return AccessCodeResource::collection($results);
    }

    public function store(Request $request)
    {
        $request->validate([
            'code' => 'required|string|unique:access_codes,code',
            'usage_limit' => 'required|integer|min:0',
            'expires_at' => 'nullable|date',
            'description' => 'nullable|string'
        ]);

        $code = AccessCode::create($request->all());
        return response()->json($code, 201);
    }

    public function update(Request $request, $id)
    {
        $code = AccessCode::findOrFail($id);
        $request->validate([
            'code' => 'required|string|unique:access_codes,code,' . $id,
            'usage_limit' => 'required|integer|min:0',
            'expires_at' => 'nullable|date',
            'description' => 'nullable|string'
        ]);

        $code->update($request->all());
        return response()->json($code);
    }

    public function destroy($id)
    {
        AccessCode::destroy($id);
        return response()->json(['message' => 'Kode akses berhasil dihapus']);
    }

    public function toggle($id)
    {
        $code = AccessCode::findOrFail($id);
        // Jika mengaktifkan, nonaktifkan yang lain jika sistem hanya mengizinkan satu kode aktif (opsional, sesuaikan logika legacy)
        // Di AdminController line 506: if (!$c->is_active) AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
        if (!$code->is_active) {
            AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
        }
        $code->is_active = !$code->is_active;
        $code->save();
        return response()->json($code);
    }

    public function send(Request $request)
    {
        try {
            $request->validate([
                'id' => 'required|exists:access_codes,id',
                'user_ids' => 'required|array'
            ]);

            $code = AccessCode::findOrFail($request->input('id'));
            $userIds = $request->input('user_ids', []);

            SendAccessCodeJob::dispatch($code, (array)$userIds);

            return response()->json(['message' => 'Proses pengiriman kode akses dimulai.']);
        } catch (\Exception $e) {
            Log::error('SendAccessCode Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal mengirim kode akses'], 500);
        }
    }
}
