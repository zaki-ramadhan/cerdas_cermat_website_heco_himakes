<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Jobs\SendExamResultsJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use Carbon\Carbon;

class ExamResultController extends Controller
{
    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $sortKey = $request->query('sort_key', 'score');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash   = $request->query('trash') === 'true';
            $violationStatus = $request->query('violation_status', 'all');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            // Excluded for "violation count" (does not mean hidden from detail logs).
            $excludedCountEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light'];
            // Excluded for "detail logs list" (we still want to show evidence logs).
            $excludedListEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start'];

            $query = $trash ? ExamAttempt::onlyTrashed() : ExamAttempt::where('is_simulation', $simulation)->whereIn('status', ['submitted', 'forced_submitted', 'cheated']);

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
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
                 ->withCount(['proctoringLogs as total_violations' => function ($q) {
                     $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light']);
                 }]);

            if ($search) {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', $excludedCountEvents));
            }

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
            // Reports should only include active (non-trashed) data.
            $trash   = false;
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');
            $violationStatus = $request->query('violation_status', 'all');

            $query = $trash ? ExamAttempt::onlyTrashed() : ExamAttempt::where('is_simulation', $simulation)->whereIn('status', ['submitted', 'forced_submitted', 'cheated']);

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
            }
            
            $query->with(['user:id,name,email'])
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
                ->withCount(['proctoringLogs as violations_count' => function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light']);
                }]);

            if ($search) {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if ($violationStatus === 'has_violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light']));
            } elseif ($violationStatus === 'no_violation') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light']));
            }

            $attempts = $query->orderBy('score', 'desc')->orderBy('submitted_at', 'asc')->get();

            if ($attempts->isEmpty()) {
                return response()->json(['message' => 'Tidak ada data hasil ujian yang dapat diekspor.'], 404);
            }

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Laporan Hasil Ujian');

            // Keep report lean: align with table's essential columns.
            $headers = ['Peringkat', 'Nama Peserta', 'Alamat Email', 'Skor Akhir', 'Durasi', 'Jumlah Pelanggaran', 'Status', 'Waktu Selesai'];
            $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
            
            foreach ($headers as $i => $h) {
                $cell = $cols[$i] . '1';
                $sheet->setCellValue($cell, $h);
                $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
                $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('4472C4');
                $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $statusMapping = [ 'submitted' => 'Selesai Tepat Waktu', 'forced_submitted' => 'Selesai (Waktu Habis)', 'cheated' => 'Diskualifikasi (Kecurangan)', ];

            $row = 2;
            foreach ($attempts as $at) {
                $startedAt = $at->started_at ? Carbon::parse($at->started_at) : null;
                $submittedAt = $at->submitted_at ? Carbon::parse($at->submitted_at) : null;
                $durationStr = '-';
                if ($startedAt && $submittedAt) {
                    $totalSec = $startedAt->diffInSeconds($submittedAt);
                    $m = floor($totalSec / 60);
                    $s = $totalSec % 60;
                    if ($m > 0 && $s > 0) $durationStr = "{$m}m {$s}d";
                    elseif ($m > 0) $durationStr = "{$m}m";
                    else $durationStr = "{$s}d";
                }

                $sheet->setCellValue('A'.$row, $at->calculated_rank);
                $sheet->setCellValue('B'.$row, $at->user->name);
                $sheet->setCellValue('C'.$row, $at->user->email);
                $sheet->setCellValue('D'.$row, $at->score);
                $sheet->getStyle('D'.$row)->getNumberFormat()->setFormatCode('#,##0');
                $sheet->setCellValue('E'.$row, $durationStr);
                $sheet->setCellValue('F'.$row, $at->violations_count);
                $sheet->getStyle('F'.$row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->setCellValue('G'.$row, $statusMapping[$at->status] ?? $at->status);
                $sheet->setCellValue('H'.$row, $submittedAt ? $submittedAt->format('d/m/Y H:i') : '-');
                $row++;
            }

            foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
            $sheet->freezePane('A2'); $sheet->setAutoFilter('A1:H1');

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

    public function sendBatchResults()
    {
        SendExamResultsJob::dispatch();
        return $this->success(null, 'Proses pengiriman hasil ujian dimulai.');
    }
}
