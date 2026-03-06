<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ParticipantController extends Controller
{
    public function index(Request $request)
    {
        try {
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash = $request->query('trash') === 'true';

            $query = $trash ? User::onlyTrashed() : User::query();
            $query->where('role', 'user')->with(['latestExamAttempt']);

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($status !== 'all') {
                if ($status === 'idle') {
                    $query->whereDoesntHave('examAttempts');
                } elseif ($status === 'violation') {
                    $query->whereHas('examAttempts', function ($q) {
                        $q->whereHas('proctoringLogs', function ($sq) {
                            $sq->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'full_recording_evidence']);
                        });
                    });
                } else {
                    $query->whereHas('examAttempts', function ($q) use ($status) {
                        $q->where('status', $status);
                    });
                }
            }

            $query->applySort($sortKey, $sortDir);

            $perPage = $request->query('per_page', 10);
            return $this->success($query->paginate($perPage)->toArray());
        } catch (\Exception $e) {
            return $this->error('Gagal memuat peserta', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            $participant = User::withTrashed()->where('role', 'user')->findOrFail($id);
            
            if (request()->query('force') === 'true') {
                $participant->forceDelete();
                return $this->success(null, 'Peserta dihapus permanen');
            }

            // Dependency Block
            $activeAttempt = $participant->examAttempts()->where('status', 'in_progress')->first();
            if ($activeAttempt) {
                return $this->error('Gagal menghapus! Peserta sedang mengerjakan ujian.', 422);
            }

            $participant->delete();
            return $this->success(null, 'Peserta dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus peserta', 500, $e);
        }
    }

    public function restore($id)
    {
        try {
            $participant = User::onlyTrashed()->where('role', 'user')->findOrFail($id);
            $participant->restore();
            return $this->success(null, 'Peserta berhasil dipulihkan');
        } catch (\Exception $e) {
            return $this->error('Gagal memulihkan peserta', 500, $e);
        }
    }
}
