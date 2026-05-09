<?php

namespace App\Http\Controllers\Admin;

use App\Events\EmailProgressUpdated;
use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Jobs\SendExamResultsJob;
use App\Support\ProctoringEventCatalog;
use App\Support\ResultDeliveryStatus;
use App\Support\ViolationPenaltySettings;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use Carbon\Carbon;
use App\Traits\LogsActivity;

class ExamResultController extends Controller
{
    use LogsActivity;

    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $sortKey = $request->query('sort_key', 'score');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash   = $request->query('trash') === 'true';
            $statusFilter = $request->query('status', 'all');
            $violationStatus = $request->query('violation_status', 'all');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            $excludedCountEvents = ProctoringEventCatalog::excludedFromViolationCount();
            $excludedListEvents = ProctoringEventCatalog::passiveListEvents();

            $query = ($trash ? ExamAttempt::onlyTrashed() : ExamAttempt::query())
                ->where('is_simulation', $simulation)
                ->whereIn('status', ProctoringEventCatalog::completedAttemptStatuses());

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
            }

            if ($statusFilter !== 'all' && in_array($statusFilter, ProctoringEventCatalog::completedAttemptStatuses(), true)) {
                $query->where('status', $statusFilter);
            }

             $query->with([
                 'user:id,name,email',
                 'proctoringLogs' => fn($q) => $q->whereNotIn('event_type', $excludedListEvents)->orderBy('created_at', 'desc')
             ])
                 ->select('*')
                ->selectRaw("
                    (SELECT COUNT(*) + 1
                     FROM exam_attempts ea
                     JOIN users u ON ea.user_id = u.id
                     WHERE ea.deleted_at IS NULL
                     AND u.deleted_at IS NULL
                     AND ea.is_simulation = ?
                     AND ea.status IN ('submitted', 'forced_submitted', 'cheated')
                     AND (ea.score > exam_attempts.score
                          OR (ea.score = exam_attempts.score
                              AND ea.submitted_at < exam_attempts.submitted_at))
                    ) as calculated_rank
                ", [$simulation])
                 ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                 ->withCount(['answers as answered_count' => fn($q) => $q->whereNotNull('option_id')])
                 ->withCount(['answers as flagged_count' => fn($q) => $q->where('is_flagged', true)])
                 ->withCount(['proctoringLogs as total_violations' => fn($q) => $q->whereNotIn('event_type', $excludedCountEvents)]);

            if ($search) {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            }

            $this->applyResultSorting($query, $sortKey, $sortDir);

            $results = $query->paginate($perPage);

            $results->getCollection()->transform(function ($item) {
                if ($item->started_at && $item->submitted_at) {
                    $totalSeconds = $item->started_at->diffInSeconds($item->submitted_at);
                    $m = floor($totalSeconds / 60);
                    $s = $totalSeconds % 60;

                    if ($m > 0 && $s > 0) $item->duration_formatted = "{$m}m {$s}d";
                    elseif ($m > 0) $item->duration_formatted = "{$m}m";
                    else $item->duration_formatted = "{$s}d";
                } else {
                    $item->duration_formatted = "0d";
                }
                $item->rank = $item->calculated_rank;
                $item->total_questions = is_array($item->question_order) ? count($item->question_order) : 60;
                $item->penalty_breakdown = ViolationPenaltySettings::breakdownForEvents(
                    $item->proctoringLogs->pluck('event_type'),
                    $item->violation_penalties_snapshot
                );
                return $item;
            });

            return $this->success($results->toArray());
        } catch (\Exception $e) {
            Log::error('Results Error: ' . $e->getMessage());
            return $this->error('Gagal memuat hasil ujian', 500, $e);
        }
    }

    public function export(Request $request)
    {
        try {
            $search  = $request->query('search');
            $trash   = false;
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');
            $statusFilter = $request->query('status', 'all');
            $violationStatus = $request->query('violation_status', 'all');
            $sortKey = $request->query('sort_key', 'score');
            $sortDir = $request->query('sort_dir', 'desc');

            $excludedCountEvents = ProctoringEventCatalog::excludedFromViolationCount();
            $query = ($trash ? ExamAttempt::onlyTrashed() : ExamAttempt::query())
                ->where('is_simulation', $simulation)
                ->whereIn('status', ProctoringEventCatalog::completedAttemptStatuses());

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
            }

            if ($statusFilter !== 'all' && in_array($statusFilter, ProctoringEventCatalog::completedAttemptStatuses(), true)) {
                $query->where('status', $statusFilter);
            }

            $query->with(['user:id,name,email', 'accessCode:id,code'])
                ->select('*')
                ->selectRaw("
                    (SELECT COUNT(*) + 1
                     FROM exam_attempts ea
                     JOIN users u ON ea.user_id = u.id
                     WHERE ea.deleted_at IS NULL
                     AND u.deleted_at IS NULL
                     AND ea.is_simulation = ?
                     AND ea.status IN ('submitted', 'forced_submitted', 'cheated')
                     AND (ea.score > exam_attempts.score
                          OR (ea.score = exam_attempts.score
                              AND ea.submitted_at < exam_attempts.submitted_at))
                    ) as calculated_rank
                ", [$simulation])
                ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                ->withCount(['answers as answered_count' => fn($q) => $q->whereNotNull('option_id')])
                ->withCount(['proctoringLogs as total_violations' => fn($q) => $q->whereNotIn('event_type', $excludedCountEvents)]);

            if ($search) {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            }

            $this->applyResultSorting($query, $sortKey, $sortDir);

            $attempts = $query->get();

            if ($attempts->isEmpty()) {
                return response()->json(['message' => 'Tidak ada data hasil ujian yang dapat diekspor.'], 404);
            }

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Laporan Hasil Ujian');

            $headers = [
                'Peringkat',
                'Nama Peserta',
                'Alamat Email',
                'Kode Akses',
                'Skor Akhir',
                'Benar / Total Soal',
                'Jawaban Terisi',
                'Durasi',
                'Jumlah Pelanggaran',
                'Status Ujian',
                'Status Kirim Hasil',
                'Waktu Selesai',
                'Terkirim Pada',
            ];
            $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];

            foreach ($headers as $i => $h) {
                $cell = $cols[$i] . '1';
                $sheet->setCellValue($cell, $h);
                $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
                $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('4472C4');
                $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $row = 2;
            foreach ($attempts as $at) {
                $startedAt = $at->started_at ? Carbon::parse($at->started_at) : null;
                $submittedAt = $at->submitted_at ? Carbon::parse($at->submitted_at) : null;
                $totalQuestions = is_array($at->question_order) ? count($at->question_order) : 60;
                $deliveryStatus = $this->resultDeliveryStatusLabel($at->result_delivery_status);
                $sentAt = $at->result_sent_at ? Carbon::parse($at->result_sent_at)->format('d/m/Y H:i') : '-';

                $sheet->setCellValue('A'.$row, $at->calculated_rank);
                $sheet->setCellValue('B'.$row, $at->user->name);
                $sheet->setCellValue('C'.$row, $at->user->email);
                $sheet->setCellValue('D'.$row, $at->accessCode?->code ?? '-');
                $sheet->setCellValue('E'.$row, $at->score);
                $sheet->getStyle('E'.$row)->getNumberFormat()->setFormatCode('#,##0');
                $sheet->setCellValue('F'.$row, "{$at->correct_count} / {$totalQuestions}");
                $sheet->setCellValue('G'.$row, $at->answered_count);
                $sheet->setCellValue('H'.$row, $this->formatAttemptDuration($startedAt, $submittedAt));
                $sheet->setCellValue('I'.$row, $at->total_violations);
                $sheet->getStyle('I'.$row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->setCellValue('J'.$row, $this->attemptStatusLabel($at->status));
                $sheet->setCellValue('K'.$row, $deliveryStatus);
                $sheet->setCellValue('L'.$row, $submittedAt ? $submittedAt->format('d/m/Y H:i') : '-');
                $sheet->setCellValue('M'.$row, $sentAt);
                $row++;
            }

            foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
            $sheet->freezePane('A2'); $sheet->setAutoFilter('A1:M1');

            $writer = new Xlsx($spreadsheet);
            $fileName = 'Hasil_Ujian_Peserta_' . date('d-m-Y_H-i') . '.xlsx';

            return response()->streamDownload(function() use ($writer) { $writer->save('php://output'); }, $fileName, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);
        } catch (\Exception $e) {
            Log::error('Export Results Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal export data hasil ujian'], 500);
        }
    }

    private function formatAttemptDuration(?Carbon $startedAt, ?Carbon $submittedAt): string
    {
        if (!$startedAt || !$submittedAt) {
            return '-';
        }

        $totalSec = $startedAt->diffInSeconds($submittedAt);
        $m = floor($totalSec / 60);
        $s = $totalSec % 60;

        if ($m > 0 && $s > 0) {
            return "{$m}m {$s}d";
        }

        if ($m > 0) {
            return "{$m}m";
        }

        return "{$s}d";
    }

    private function applyResultSorting($query, string $sortKey, string $sortDir): void
    {
        $query->applySort($sortKey, $sortDir, [
            'newest' => fn($q) => $q->orderBy('submitted_at', 'desc')->orderBy('id', 'desc'),
            'oldest' => fn($q) => $q->orderBy('submitted_at', 'asc')->orderBy('id', 'asc'),
            'name' => fn($q, $dir) => $q->orderBy(
                \App\Models\User::select('name')
                    ->whereColumn('users.id', 'exam_attempts.user_id')
                    ->limit(1),
                $dir
            ),
            'duration' => fn($q, $dir) => $q->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $dir),
            'score' => fn($q, $dir) => $q->orderBy('score', $dir)->orderBy('submitted_at', 'asc'),
            'violations' => fn($q, $dir) => $q->orderBy('total_violations', $dir),
        ]);
    }

    private function attemptStatusLabel(?string $status): string
    {
        return match ($status) {
            'submitted' => 'Selesai Tepat Waktu',
            'forced_submitted' => 'Selesai (Waktu Habis)',
            'cheated' => 'Diskualifikasi (Kecurangan)',
            default => $status ?? '-',
        };
    }

    private function resultDeliveryStatusLabel(?string $status): string
    {
        return match ($status) {
            ResultDeliveryStatus::SENT => 'Terkirim',
            ResultDeliveryStatus::QUEUED => 'Dalam Antrean',
            ResultDeliveryStatus::FAILED => 'Gagal Terkirim',
            ResultDeliveryStatus::PENDING, null => 'Belum Dikirim',
            default => $status,
        };
    }

    public function reset($id)
    {
        try {
            $at = ExamAttempt::withTrashed()->findOrFail($id);
            if (request()->query('force') === 'true') {
                DB::transaction(function () use ($at) {
                    $at->answers()->delete();
                    $at->proctoringLogs()->delete();
                    $at->forceDelete();
                });
                return $this->success(null, 'Hasil ujian dihapus permanen');
            }
            $at->delete();
            (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();
            return $this->success(null, 'Hasil ujian berhasil dipindahkan ke tempat sampah');
        } catch (\Exception $e) { return $this->error('Gagal mereset hasil', 500, $e); }
    }

    public function restore($id)
    {
        try {
            $at = ExamAttempt::onlyTrashed()->findOrFail($id);
            $at->restore();
            (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();
            return $this->success(null, 'Hasil ujian berhasil dipulihkan');
        } catch (\Exception $e) { return $this->error('Gagal memulihkan hasil', 500, $e); }
    }

    public function cleanup(Request $request)
    {
        $type = $request->input('type');

        try {
            return match ($type) {
                'restore_all' => $this->restoreAllResults(),
                'all_trash' => $this->purgeTrashedResults(),
                'submitted' => $this->trashResultsByStatus(['submitted']),
                'forced_submitted' => $this->trashResultsByStatus(['forced_submitted']),
                'cheated' => $this->trashResultsByStatus(['cheated']),
                'all' => $this->trashResultsByStatus(ProctoringEventCatalog::completedAttemptStatuses()),
                default => $this->error('Kriteria pembersihan hasil ujian tidak valid.', 422),
            };
        } catch (\Exception $e) {
            return $this->error('Gagal memproses pembersihan hasil ujian', 500, $e);
        }
    }

    private function trashResultsByStatus(array $statuses)
    {
        $query = ExamAttempt::query()
            ->whereIn('status', $statuses)
            ->whereNull('deleted_at');

        $count = (clone $query)->count();

        if ($count === 0) {
            return $this->success(['processed_count' => 0], 'Tidak ada data hasil ujian yang sesuai untuk dipindahkan ke tempat sampah.');
        }

        $query->delete();
        (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();

        return $this->success(['processed_count' => $count], "{$count} data hasil ujian dipindahkan ke tempat sampah.");
    }

    private function purgeTrashedResults()
    {
        $trashedAttempts = ExamAttempt::onlyTrashed()->get();
        $count = $trashedAttempts->count();

        if ($count === 0) {
            return $this->success(['processed_count' => 0], 'Tempat sampah hasil ujian sudah kosong.');
        }

        ExamAttempt::withoutActivityLogs(function () use ($trashedAttempts) {
            DB::transaction(function () use ($trashedAttempts) {
                $trashedAttempts->each(function (ExamAttempt $attempt) {
                    $attempt->answers()->delete();
                    $attempt->proctoringLogs()->delete();
                    $attempt->forceDelete();
                });
            });
        });

        $this->logActivity('DELETE', 'ExamResults', [
            'summary' => "Menghapus permanen {$count} hasil ujian dari tempat sampah.",
            'count' => $count,
        ]);

        (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();

        return $this->success(['processed_count' => $count], "{$count} data hasil ujian dihapus permanen dari tempat sampah.");
    }

    private function restoreAllResults()
    {
        $trashedAttempts = ExamAttempt::onlyTrashed()->get();
        $count = $trashedAttempts->count();

        if ($count === 0) {
            return $this->success(['restored_count' => 0], 'Tidak ada data hasil ujian di tempat sampah untuk dipulihkan.');
        }

        ExamAttempt::withoutActivityLogs(fn() => $trashedAttempts->each->restore());

        $this->logActivity('RESTORE', 'ExamResults', [
            'summary' => "Memulihkan {$count} hasil ujian dari tempat sampah.",
            'count' => $count,
        ]);

        (new \App\Http\Controllers\Admin\DashboardController())->broadcastStats();

        return $this->success(['restored_count' => $count], "{$count} data hasil ujian berhasil dipulihkan.");
    }

    public function sendBatchResults(Request $request)
    {
        $mode = $request->string('mode')->toString() ?: 'remaining';

        if (!in_array($mode, ['remaining', 'all'], true)) {
            return $this->error('Mode pengiriman tidak valid.', 422);
        }

        if ($mode === 'all' && $request->user()?->role !== 'super_admin') {
            return $this->error('Hanya super admin yang dapat mengirim ulang semua hasil.', 403);
        }

        $lockKey = 'dispatch_exam_result_email_batch';
        $lockAcquired = Cache::add($lockKey, now()->timestamp, now()->addMinutes(15));

        if (!$lockAcquired) {
            return $this->error('Antrean pengiriman hasil baru saja dibuat. Tunggu beberapa saat sebelum mencoba lagi.', 429);
        }

        $deliverableQuery = ExamAttempt::whereIn('status', ProctoringEventCatalog::completedAttemptStatuses())
            ->whereHas('user', fn($q) => $q->where('role', 'user'))
            ->when($mode !== 'all', function ($query) {
                $query->where(function ($subQuery) {
                    $subQuery->whereNull('result_delivery_status')
                        ->orWhereIn('result_delivery_status', ResultDeliveryStatus::retryable());
                });
            });
        $deliverableCount = (clone $deliverableQuery)->count();

        if ($deliverableCount === 0) {
            Cache::forget($lockKey);
            return $this->success([
                'dispatched' => false,
                'queued_count' => 0,
                'mode' => $mode,
            ], $mode === 'all'
                ? 'Belum ada email hasil ujian selesai yang dapat dikirim ulang.'
                : 'Semua email hasil ujian yang tersedia sudah pernah dikirim.');
        }

        try {
            broadcast(new EmailProgressUpdated([
                'total' => $deliverableCount,
                'current' => 0,
                'processed' => 0,
                'sent' => 0,
                'failed' => 0,
                'is_finished' => false,
                'stage' => 'preparing',
                'message' => $mode === 'all'
                    ? "Menyiapkan kirim ulang email hasil ujian untuk {$deliverableCount} peserta..."
                    : "Menyiapkan email hasil ujian untuk {$deliverableCount} peserta...",
                'type' => 'result',
                'mode' => $mode,
            ]));
        } catch (\Throwable $e) {
            Log::warning('Exam result controller progress broadcast failed', [
                'message' => $e->getMessage(),
            ]);
        }

        SendExamResultsJob::dispatch($lockKey, $mode);
        $this->logActivity(
            'SEND',
            'ExamResults',
            [
                'summary' => $mode === 'all'
                    ? "Menjadwalkan kirim ulang seluruh email hasil ujian untuk {$deliverableCount} peserta."
                    : "Menjadwalkan pengiriman email hasil ujian tersisa untuk {$deliverableCount} peserta.",
                'mode' => $mode,
                'count' => $deliverableCount,
            ]
        );

        return $this->success([
            'dispatched' => true,
            'queued_count' => $deliverableCount,
            'mode' => $mode,
        ], $mode === 'all'
            ? 'Persiapan kirim ulang email hasil ujian dimulai.'
            : 'Persiapan pengiriman email hasil ujian dimulai.');
    }
}
