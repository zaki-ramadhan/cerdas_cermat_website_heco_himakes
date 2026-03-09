<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\HandlesTrash;
use Illuminate\Http\Request;

class ParticipantController extends Controller
{
    use HandlesTrash;

    protected $model = User::class;

    protected function checkUniqueConflict($item)
    {
        if (User::where('email', $item->email)->whereNull('deleted_at')->exists()) {
            return "Gagal memulihkan! Email '{$item->email}' sudah digunakan oleh peserta aktif lain.";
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

        $query = User::where('role', 'user');
        if ($trash) $query->onlyTrashed();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all') {
            switch ($status) {
                case 'verified': $query->whereNotNull('email_verified_at'); break;
                case 'unverified': $query->whereNull('email_verified_at'); break;
                case 'idle': $query->whereDoesntHave('examAttempts'); break;
                case 'in_progress': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'in_progress')); break;
                case 'submitted': $query->whereHas('examAttempts', fn($q) => $q->whereIn('status', ['submitted', 'forced_submitted'])); break;
                case 'cheated': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'cheated')); break;
                case 'violation': $query->whereHas('examAttempts', fn($q) => $q->whereHas('proctoringLogs')); break;
            }
        }

        $query->applySort($sortKey, $sortDir, [
            'name_asc' => fn($q) => $q->orderBy('name', 'asc'),
            'name_desc' => fn($q) => $q->orderBy('name', 'desc'),
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);

        return response()->json($query->with(['latestExamAttempt'])->paginate($request->query('per_page', 10)));
    }

    public function destroy($id)
    {
        try {
            $participant = User::withTrashed()->where('role', 'user')->findOrFail($id);
            if (request()->query('force') === 'true') {
                $participant->forceDelete();
                return $this->success(null, 'Peserta dihapus permanen');
            }
            $activeAttempt = $participant->examAttempts()->where('status', 'in_progress')->first();
            if ($activeAttempt) return $this->error('Gagal menghapus! Peserta sedang mengerjakan ujian.', 422);

            $participant->tokens()->delete();

            $participant->delete();
            return $this->success(null, 'Peserta dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus peserta', 500, $e);
        }
    }

    public function deleteWithEmail($id)
    {
        try {
            $participant = User::where('role', 'user')->findOrFail($id);
            $participantId = $participant->id;
            $participantName = $participant->name;
            $participantEmail = $participant->email;
            $participant->delete();
            \App\Jobs\NotifyAndDeleteParticipantJob::dispatch($participantId, $participantName, $participantEmail, auth()->id());
            return $this->success(null, 'Peserta dipindahkan ke sampah. Email akan dikirim segera.');
        } catch (\Exception $e) {
            return $this->error('Gagal memproses penghapusan', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request, function ($type) {
            switch ($type) {
                case 'unverified': User::where('role', 'user')->whereNull('email_verified_at')->delete(); return $this->success(null, 'Peserta belum verifikasi berhasil dibersihkan');
                case 'no_login': User::where('role', 'user')->whereNull('last_seen_at')->delete(); return $this->success(null, 'Peserta belum login berhasil dibersihkan');
                default: return $this->error('Kriteria tidak valid', 422);
            }
        });
    }
}
