<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 20);
            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $action = $request->query('action');
            $target = $request->query('target');

            $query = ActivityLog::with('user:id,name');

            if ($search) {
                $query->where('details', 'like', "%{$search}%");
            }
            if ($action && $action !== 'all') {
                $query->where('action', strtoupper($action));
            }
            if ($target && $target !== 'all') {
                $query->where('target', $target);
            }

            $query->applySort($sortKey, $sortDir, [
                'name' => fn($q, $dir) => $query->join('users', 'activity_logs.user_id', '=', 'users.id')
                    ->orderBy('users.name', $dir)
                    ->orderBy('activity_logs.created_at', 'desc')
                    ->select('activity_logs.*'),
                'created_at_asc' => fn($q, $dir) => $q->orderBy('created_at', 'asc'),
            ]);

            $query->orderBy('id', 'desc');

            return response()->json($query->paginate($perPage));
        } catch (\Exception $e) {
            Log::error('Audit Logs Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat log audit'], 500);
        }
    }
}
