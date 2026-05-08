<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

use Illuminate\Support\Facades\DB;
use App\Traits\LogsActivity;

class AuditLogController extends Controller
{
    use LogsActivity;

    private function normalizeActionKey(?string $action): ?string
    {
        if (!$action) return null;
        $a = strtoupper(trim($action));

        $aliases = [
            'CREATED' => ['CREATED', 'CREATE', 'MENAMBAH', 'TAMBAH', 'ADDED', 'ADD', 'CREATED_AT'],
            'UPDATED' => ['UPDATED', 'UPDATE', 'MENGUBAH', 'UBAH', 'EDIT', 'MENGEDIT', 'MODIFY', 'MODIFIED'],
            'DELETED' => ['DELETED', 'DELETE', 'MENGHAPUS', 'HAPUS', 'TRASHED', 'REMOVED'],
            'RESTORED' => ['RESTORED', 'RESTORE', 'MEMULIHKAN', 'PULIHKAN'],
            'FORCE_DELETED' => ['FORCE_DELETED', 'FORCEDELETE', 'FORCEDELETED', 'MENGHAPUS PERMANEN', 'HAPUS PERMANEN'],
            'LOGIN' => ['LOGIN', 'MASUK', 'SIGNIN'],
            'LOGOUT' => ['LOGOUT', 'KELUAR', 'SIGNOUT'],
            'RESET' => ['RESET', 'ATUR ULANG', 'RESETTING'],
            'SEND' => ['SEND', 'KIRIM', 'SENT'],
            'EXPORT' => ['EXPORT', 'EKSPOR'],
        ];

        foreach ($aliases as $key => $vals) {
            if (in_array($a, $vals, true)) return $key;
        }

        if (str_contains($a, 'FORCE') && str_contains($a, 'DELETE')) return 'FORCE_DELETED';
        if (str_contains($a, 'DELETE') || str_contains($a, 'HAPUS')) return 'DELETED';
        if (str_contains($a, 'UPDATE') || str_contains($a, 'UBAH') || str_contains($a, 'EDIT')) return 'UPDATED';
        if (str_contains($a, 'CREATE') || str_contains($a, 'TAMBAH')) return 'CREATED';
        if (str_contains($a, 'RESTORE') || str_contains($a, 'PULIH')) return 'RESTORED';
        if (str_contains($a, 'LOGIN') || str_contains($a, 'MASUK')) return 'LOGIN';
        if (str_contains($a, 'LOGOUT') || str_contains($a, 'KELUAR')) return 'LOGOUT';
        if (str_contains($a, 'EXPORT') || str_contains($a, 'EKSPOR')) return 'EXPORT';
        if (str_contains($a, 'SEND') || str_contains($a, 'KIRIM')) return 'SEND';

        return $a;
    }

    private function normalizeTargetKey(?string $target): ?string
    {
        if (!$target) return null;
        $t = trim($target);

        $map = [
            'User' => ['User', 'Admin', 'Pengguna/Peserta', 'Pengguna', 'Peserta'],
            'Participant' => ['Participant', 'Peserta'],
            'Question' => ['Question', 'Soal'],
            'Category' => ['Category', 'Kategori'],
            'AccessCode' => ['AccessCode', 'Kode Akses', 'Access Codes', 'Access-Code'],
            'Setting' => ['Setting', 'Settings', 'Pengaturan'],
            'Option' => ['Option', 'Opsi Jawaban', 'Pilihan Jawaban'],
            'ExamAttempt' => ['ExamAttempt', 'Sesi Ujian', 'Ujian'],
            'ProctoringLog' => ['ProctoringLog', 'Log', 'Log Proctoring'],
            'ExamResults' => ['ExamResults', 'Nilai', 'Hasil Ujian'],
            'AuditLog' => ['AuditLog', 'Log Audit'],
        ];

        foreach ($map as $key => $aliases) {
            foreach ($aliases as $alias) {
                if (strcasecmp($t, $alias) === 0) return $key;
            }
        }

        return $t;
    }

    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 20);
            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $action = $request->query('action');
            $target = $request->query('target');
            $role = $request->query('role');
            $logId = $request->query('log_id');

            $query = ActivityLog::adminActors()->with('user:id,name,role,deleted_at');

            if (filled($logId) && ctype_digit((string) $logId)) {
                $query->where('activity_logs.id', (int) $logId);
            }

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('details', 'like', "%{$search}%")
                        ->orWhere('action', 'like', "%{$search}%")
                        ->orWhere('target', 'like', "%{$search}%")
                        ->orWhereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));
                });
            }
            if ($role && $role !== 'all') {
                $query->whereHas('user', fn($u) => $u->withTrashed()->where('role', $role));
            }
            if ($action && $action !== 'all') {
                $requested = $this->normalizeActionKey($action);
                $known = [
                    'CREATED' => ['Menambah', 'Tambah', 'CREATED', 'created', 'CREATE'],
                    'UPDATED' => ['Mengubah', 'Ubah', 'UPDATED', 'updated', 'UPDATE'],
                    'DELETED' => ['Menghapus', 'Hapus', 'DELETED', 'deleted', 'DELETE'],
                    'RESTORED' => ['Memulihkan', 'Pulihkan', 'RESTORED', 'restored', 'RESTORE'],
                    'FORCE_DELETED' => ['Menghapus Permanen', 'Hapus Permanen', 'FORCE_DELETED', 'forceDeleted', 'forcedeleted', 'FORCEDELETE'],
                    'LOGIN' => ['LOGIN', 'Masuk'],
                    'LOGOUT' => ['LOGOUT', 'Keluar'],
                    'RESET' => ['RESET', 'Atur Ulang'],
                    'SEND' => ['SEND', 'Kirim'],
                    'EXPORT' => ['EXPORT', 'Ekspor'],
                ];
                $query->whereIn('action', $known[$requested] ?? [$action]);
            }
            if ($target && $target !== 'all') {
                $requested = $this->normalizeTargetKey($target);
                $known = [
                    'User' => ['User', 'Admin', 'Pengguna/Peserta', 'Pengguna', 'Peserta'],
                    'Participant' => ['Participant', 'Peserta', 'Pengguna/Peserta'],
                    'Question' => ['Question', 'Soal'],
                    'Category' => ['Category', 'Kategori'],
                    'AccessCode' => ['AccessCode', 'Kode Akses'],
                    'Setting' => ['Setting', 'Settings', 'Pengaturan'],
                    'Option' => ['Option', 'Opsi Jawaban', 'Pilihan Jawaban'],
                    'ExamAttempt' => ['ExamAttempt', 'Sesi Ujian', 'Ujian'],
                    'ProctoringLog' => ['ProctoringLog', 'Log', 'Log Proctoring'],
                    'ExamResults' => ['ExamResults', 'Nilai', 'Hasil Ujian'],
                    'AuditLog' => ['AuditLog', 'Log Audit'],
                ];
                $query->whereIn('target', $known[$requested] ?? [$target]);
            }

            $query->applySort($sortKey, $sortDir, [
                'name' => fn($q, $dir) => $q->join('users', 'activity_logs.user_id', '=', 'users.id')
                    ->orderBy('users.name', $dir)
                    ->orderBy('activity_logs.created_at', 'desc')
                    ->select('activity_logs.*'),
                'created_at_asc' => fn($q, $dir) => $q->orderBy('created_at', 'asc'),
            ]);

            $query->orderBy('id', 'desc');

            $paginated = $query->paginate($perPage);
            $paginated->getCollection()->transform(function ($item) {
                $item->action_key = $this->normalizeActionKey($item->action);
                $item->target_key = $this->normalizeTargetKey($item->target);
                return $item;
            });

            return response()->json($paginated);
        } catch (\Exception $e) {
            Log::error('Audit Logs Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat log audit'], 500);
        }
    }

    public function destroy(Request $request)
    {
        $request->validate(['older_than_days' => 'required|integer|min:0']);

        try {
            $days = $request->older_than_days;

            return DB::transaction(function () use ($days) {
                $query = ActivityLog::adminActors();
                $windowLabel = 'semua data log audit';

                if ($days > 0) {
                    $windowStart = now()->subDays($days);
                    $windowLabel = "log audit dalam {$days} hari terakhir";

                    $query->whereBetween('created_at', [$windowStart, now()]);
                }

                $count = $query->delete();

                $this->logActivity('Menghapus', 'Log Audit', "Membersihkan {$count} {$windowLabel}.");

                return response()->json([
                    'message' => $days > 0
                        ? "Berhasil menghapus {$count} data log dalam {$days} hari terakhir."
                        : "Berhasil menghapus {$count} data log.",
                    'count' => $count
                ]);
            });
        } catch (\Exception $e) {
            Log::error('Cleanup Logs Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal membersihkan log'], 500);
        }
    }
}
