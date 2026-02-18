<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ExamAttempt;
use App\Jobs\NotifyAndDeleteParticipantJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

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
                    // Peserta dianggap online jika sedang mengerjakan ujian dan mengirimkan heartbeat dalam 30 detik terakhir
                    $query->whereHas('examAttempts', function ($q) {
                        $q->where('status', 'in_progress')
                          ->where('last_heartbeat_at', '>=', now()->subSeconds(30));
                    });
                } elseif ($status === 'offline') {
                    // Peserta dianggap offline jika tidak punya sesi aktif yang mengirimkan heartbeat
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

            $sortDir = ($sortKey === 'oldest' || $sortKey === 'az' || $sortKey === 'name_asc' || $sortKey === 'score_asc') ? 'asc' : 'desc';

            if (in_array($sortKey, ['score_desc', 'score_asc'])) {
                $query->addSelect([
                    'latest_score' => ExamAttempt::select('score')
                        ->whereColumn('exam_attempts.user_id', 'users.id')
                        ->latest('id')
                        ->limit(1)
                ])->orderBy('latest_score', $sortDir)
                  ->orderBy('name', 'asc')
                  ->orderBy('id', 'asc');
            } else {
                $sortField = match ($sortKey) {
                    'az', 'za', 'name_asc', 'name_desc' => 'name',
                    'updated_at' => 'updated_at',
                    'oldest', 'newest' => 'created_at',
                    default => 'created_at',
                };
                $query->orderBy($sortField, $sortDir)
                      ->orderBy('id', 'asc');
            }

            $participants = $query->paginate($perPage);

            $participants->getCollection()->transform(function ($user) {
                $user->violations_count = $user->violations_count ?? 0;
                if (isset($user->latest_score)) {
                    $user->latest_score = $user->latest_score ?? 0;
                }
                return $user;
            });

            return response()->json($participants);
        } catch (\Exception $e) {
            Log::error('Participants Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat data peserta'], 500);
        }
    }

    public function destroy($id)
    {
        User::where('role', 'user')->findOrFail($id)->delete();
        return response()->json(['message' => 'Peserta berhasil dihapus']);
    }

    public function deleteWithEmail(Request $request, $id)
    {
        try {
            $adminId = $request->user()?->id;
            $reason = $request->input('reason');
            $forceDelete = (bool) $request->input('force_delete', false);

            $user = User::where('role', 'user')->findOrFail($id);
            NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);

            return response()->json([
                'message' => 'Penghapusan dijadwalkan. Email akan dikirim sebelum akun dihapus.',
            ]);
        } catch (\Exception $e) {
            Log::error('DeleteParticipantWithEmail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menjadwalkan penghapusan peserta.'], 500);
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
                return response()->json(['message' => 'Tidak ada peserta yang dipilih.'], 422);
            }

            $users = User::where('role', 'user')->whereIn('id', $ids)->get();
            $scheduled = 0;

            foreach ($users as $user) {
                NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);
                $scheduled++;
            }

            return response()->json([
                'message' => "Penghapusan dijadwalkan untuk {$scheduled} peserta.",
                'scheduled' => $scheduled,
            ]);
        } catch (\Exception $e) {
            Log::error('BulkDeleteParticipantsWithEmail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menjadwalkan penghapusan massal.'], 500);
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
            "Content-type"        => "text/csv",
            "Content-Disposition" => "attachment; filename=$fileName",
            "Pragma"              => "no-cache",
            "Cache-Control"       => "must-revalidate, post-check=0, pre-check=0",
            "Expires"             => "0"
        ];

        $columns = ['ID', 'Nama', 'Email', 'Status Akun', 'Waktu Daftar', 'Status Ujian', 'Skor Terakhir', 'Total Pelanggaran'];

        $callback = function() use($participants, $columns) {
            $file = fopen('php://output', 'w');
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
