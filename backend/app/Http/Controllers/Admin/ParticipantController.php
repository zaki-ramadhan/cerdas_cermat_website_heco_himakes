<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ExamAttempt;
use App\Jobs\NotifyAndDeleteParticipantJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

use App\Http\Resources\Admin\ParticipantResource;

class ParticipantController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $status  = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');

            $query = User::where('role', 'user');

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($status !== 'all') {
                if ($status === 'idle') {
                    $query->whereDoesntHave('examAttempts');
                } elseif ($status === 'verified') {
                    $query->whereNotNull('email_verified_at');
                } elseif ($status === 'unverified') {
                    $query->whereNull('email_verified_at');
                } elseif ($status === 'online') {
                    $query->whereHas('examAttempts', function ($q) {
                        $q->where('status', 'in_progress')
                          ->where('last_heartbeat_at', '>=', now()->subSeconds(30));
                    });
                } elseif ($status === 'offline') {
                    $query->where(function($q) {
                        $q->whereDoesntHave('examAttempts', function($sq) {
                            $sq->where('status', 'in_progress')
                              ->where('last_heartbeat_at', '>=', now()->subSeconds(30));
                        });
                    });
                } elseif ($status === 'violation') {
                    $query->whereHas('examAttempts', function ($q) {
                        $q->where('has_violation', true);
                    });
                } else {
                    $query->whereHas('examAttempts', function ($q) use ($status) {
                        $q->where('status', $status);
                    });
                }
            }

            $query->with(['latestExamAttempt' => function ($q) {
                $q->select('exam_attempts.id', 'exam_attempts.user_id', 'exam_attempts.status', 'exam_attempts.score', 'exam_attempts.started_at', 'exam_attempts.submitted_at', 'exam_attempts.access_code_id')
                    ->with('accessCode:id,code');
            }]);

            if ($status === 'violation' || $status === 'all') {
                $query->withCount(['examAttempts as violations_count' => function ($q) {
                    $q->where('has_violation', true);
                }]);
            }

            $query->applySort($sortKey, $sortKey === 'score_asc' ? 'asc' : 'desc', [
                'score_desc' => fn($q, $dir) => $q->addSelect(['latest_score' => ExamAttempt::select('score')->whereColumn('exam_attempts.user_id', 'users.id')->latest('id')->limit(1)])->orderBy('latest_score', 'desc'),
                'score_asc' => fn($q, $dir) => $q->addSelect(['latest_score' => ExamAttempt::select('score')->whereColumn('exam_attempts.user_id', 'users.id')->latest('id')->limit(1)])->orderBy('latest_score', 'asc'),
                'updated_at' => 'updated_at',
            ]);

            $query->orderBy('id', 'asc');

            $participants = $query->paginate($perPage);

            // Kita transform data paginator menggunakan Resource secara manual agar struktur tetap FLAT (sesuai ekspektasi frontend)
            $resourceCollection = ParticipantResource::collection($participants);
            
            $responseData = $participants->toArray();
            $responseData['data'] = $resourceCollection->toArray($request);

            return $this->success($responseData);
        } catch (\Exception $e) {
            return $this->error('Gagal memuat data peserta', 500, $e);
        }
    }

    public function destroy($id)
    {
        try {
            User::where('role', 'user')->findOrFail($id)->delete();
            return $this->success(null, 'Peserta berhasil dihapus');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus peserta', 500, $e);
        }
    }

    public function deleteWithEmail(Request $request, $id)
    {
        try {
            $adminId = $request->user()?->id;
            $reason = $request->input('reason');
            $forceDelete = (bool) $request->input('force_delete', false);

            $user = User::where('role', 'user')->findOrFail($id);
            NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);

            return $this->success(null, 'Penghapusan dijadwalkan. Email akan dikirim sebelum akun dihapus.');
        } catch (\Exception $e) {
            return $this->error('Gagal menjadwalkan penghapusan peserta.', 500, $e);
        }
    }

    public function bulkDeleteWithEmail(Request $request)
    {
        try {
            $adminId = $request->user()?->id;
            $reason = $request->input('reason');
            $forceDelete = (bool) $request->input('force_delete', false);
            $ids = $request->input('ids', []);

            if (!is_array($ids) || count($ids) === 0) {
                return $this->error('Tidak ada peserta yang dipilih.', 422);
            }

            $users = User::where('role', 'user')->whereIn('id', $ids)->get();
            $scheduled = 0;

            foreach ($users as $user) {
                NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);
                $scheduled++;
            }

            return $this->success(['scheduled' => $scheduled], "Penghapusan dijadwalkan untuk {$scheduled} peserta.");
        } catch (\Exception $e) {
            return $this->error('Gagal menjadwalkan penghapusan massal.', 500, $e);
        }
    }

    public function export()
    {
        $fileName = 'Data_Peserta_HECO_' . date('Y-m-d_H-i-s') . '.csv';
        $participants = User::where('role', 'user')
            ->with(['latestExamAttempt'])
            ->withCount(['examAttempts as violations_count' => function ($q) {
                $q->where('has_violation', true);
            }])
            ->get();

        $headers = [
            "Content-type"        => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=$fileName",
            "Pragma"              => "no-cache",
            "Cache-Control"       => "must-revalidate, post-check=0, pre-check=0",
            "Expires"             => "0"
        ];

        $columns = ['ID', 'Nama', 'Email', 'Status Akun', 'Waktu Daftar', 'Status Ujian', 'Skor Terakhir', 'Total Pelanggaran'];

        $callback = function() use($participants, $columns) {
            if (ob_get_level() > 0) ob_end_clean();
            $file = fopen('php://output', 'w');
            
            // Add BOM to fix UTF-8 in Excel
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));
            
            fputcsv($file, $columns);

            foreach ($participants as $user) {
                $attempt = $user->latestExamAttempt;
                $row = [
                    $user->id,
                    $user->name,
                    $user->email,
                    $user->email_verified_at ? 'Terverifikasi' : 'Belum Verifikasi',
                    $user->created_at->format('Y-m-d H:i:s'),
                    $attempt ? strtoupper($attempt->status) : 'BELUM UJIAN',
                    $attempt ? ($attempt->score ?? 0) : '-',
                    $user->violations_count ?? 0,
                ];

                fputcsv($file, $row);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
