<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Support\ViolationPenaltySettings;
use App\Support\ProctoringEventCatalog;
use App\Support\ProctoringMediaStorage;
use App\Traits\LogsActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use Carbon\Carbon;

class ProctoringController extends Controller
{
    use LogsActivity;

    public function export(Request $request)
    {
        try {
            return $request->query('view_mode', 'summary') === 'logs'
                ? $this->exportLogView($request)
                : $this->exportSummaryView($request);
        } catch (\Exception $e) {
            Log::error('Export Violations Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal export data pelanggaran'], 500);
        }
    }

    private function exportLogView(Request $request)
    {
        $query = $this->buildLogsQuery($request, true);
        $this->applyLogSorting($query, $request->query('sort_key', 'created_at'), $request->query('sort_dir', 'desc'));

        $baseLogs = $query->get();

        if ($baseLogs->isEmpty()) {
            return response()->json(['message' => 'Tidak ada data log pelanggaran untuk diekspor.'], 404);
        }

        $evidenceLogs = ProctoringLog::with('media')
            ->whereIn('exam_attempt_id', $baseLogs->pluck('exam_attempt_id')->unique()->values())
            ->whereIn('event_type', ProctoringEventCatalog::evidenceOnlyEvents())
            ->orderBy('created_at', 'asc')
            ->get();

        $logs = $this->buildExportRows($baseLogs, $evidenceLogs)->values();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Detail Pelanggaran');

        $headers = [
            'Nama Peserta',
            'Alamat Email',
            'Kode Akses',
            'Status Sesi',
            'Jenis Pelanggaran',
            'Tingkat Bahaya',
            'Keterangan Sistem',
            'Waktu Kejadian',
            'Jenis Media Bukti',
            'Link Foto Bukti',
            'Link Video Bukti',
        ];
        $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];

        foreach ($headers as $i => $h) {
            $cell = $cols[$i] . '1';
            $sheet->setCellValue($cell, $h);
            $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
            $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('C00000');
            $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        }

        $row = 2;
        foreach ($logs as $entry) {
            $log = $entry['log'];
            $sheet->setCellValue('A'.$row, $log->attempt->user->name);
            $sheet->setCellValue('B'.$row, $log->attempt->user->email);
            $sheet->setCellValue('C'.$row, $log->attempt->accessCode?->code ?? '-');
            $sheet->setCellValue('D'.$row, $this->attemptStatusLabel($log->attempt->status));
            $sheet->setCellValue('E'.$row, $this->violationEventLabel($log->event_type));
            $sheet->setCellValue('F'.$row, $this->severityLabel($log->severity));
            $sheet->setCellValue('G'.$row, $this->stringifyLogDetails($log->details));
            $sheet->setCellValue('H'.$row, Carbon::parse($log->created_at)->format('d/m/Y H:i:s'));
            $sheet->setCellValue('I'.$row, $this->mediaTypeSummary($entry['media']));
            $this->fillMediaLinks($sheet, 'J'.$row, $entry['media']['image']);
            $this->fillMediaLinks($sheet, 'K'.$row, $entry['media']['video']);
            $sheet->getStyle("G{$row}:K{$row}")->getAlignment()->setWrapText(true);
            $row++;
        }

        foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
        $sheet->freezePane('A2');
        $sheet->setAutoFilter('A1:K1');

        $writer = new Xlsx($spreadsheet);
        $fileName = 'Log_Pelanggaran_Peserta_' . date('d-m-Y_H-i') . '.xlsx';

        return response()->streamDownload(function() use ($writer) { $writer->save('php://output'); }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    private function exportSummaryView(Request $request)
    {
        $query = $this->buildSummaryQuery($request);
        $this->applySummarySorting($query, $request->query('sort_key', 'updated_at'), $request->query('sort_dir', 'desc'));

        $attempts = $query->get()->map(function ($attempt) {
            $attempt->penalty_breakdown = ViolationPenaltySettings::breakdownForEvents(
                $attempt->proctoringLogs->pluck('event_type'),
                $attempt->violation_penalties_snapshot
            );
            return $attempt;
        });

        if ($attempts->isEmpty()) {
            return response()->json(['message' => 'Tidak ada data ringkasan pelanggaran untuk diekspor.'], 404);
        }

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Ringkasan Pelanggaran');

        $headers = [
            'Nama Peserta',
            'Alamat Email',
            'Kode Akses',
            'Status Sesi',
            'Jumlah Pelanggaran',
            'Pelanggaran Terakhir',
            'Waktu Pelanggaran Terakhir',
            'Nilai Akhir',
            'Nilai Mentah',
            'Total Penalti',
            'Rincian Penalti',
        ];
        $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];

        foreach ($headers as $i => $h) {
            $cell = $cols[$i] . '1';
            $sheet->setCellValue($cell, $h);
            $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
            $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('C00000');
            $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        }

        $row = 2;
        foreach ($attempts as $attempt) {
            $sheet->setCellValue('A'.$row, $attempt->user?->name ?? '-');
            $sheet->setCellValue('B'.$row, $attempt->user?->email ?? '-');
            $sheet->setCellValue('C'.$row, $attempt->accessCode?->code ?? '-');
            $sheet->setCellValue('D'.$row, $this->attemptStatusLabel($attempt->status));
            $sheet->setCellValue('E'.$row, (int) $attempt->violations_count);
            $sheet->setCellValue('F'.$row, $this->violationEventLabel($attempt->latest_violation_event));
            $lastViolationAt = $attempt->latest_displayed_violation_at ?? $attempt->last_violation_at;
            $sheet->setCellValue('G'.$row, $lastViolationAt ? Carbon::parse($lastViolationAt)->format('d/m/Y H:i:s') : '-');
            $sheet->setCellValue('H'.$row, (float) ($attempt->score ?? 0));
            $sheet->setCellValue('I'.$row, (float) ($attempt->raw_score ?? 0));
            $sheet->setCellValue('J'.$row, (float) ($attempt->penalty_points ?? 0));
            $sheet->setCellValue('K'.$row, $this->formatPenaltyBreakdown($attempt->penalty_breakdown));
            $sheet->getStyle("K{$row}")->getAlignment()->setWrapText(true);
            $row++;
        }

        foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
        $sheet->freezePane('A2');
        $sheet->setAutoFilter('A1:K1');

        $writer = new Xlsx($spreadsheet);
        $fileName = 'Ringkasan_Pelanggaran_Peserta_' . date('d-m-Y_H-i') . '.xlsx';

        return response()->streamDownload(function() use ($writer) { $writer->save('php://output'); }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    private function buildLogsQuery(Request $request, bool $excludeEvidenceOnly = false)
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $simulation = $request->query('simulation') === 'true';
        $accessCodeId = $request->query('access_code_id', 'all');
        $trash = $request->query('trash') === 'true';
        $excludedEvents = $excludeEvidenceOnly
            ? array_values(array_unique(array_merge(
                ProctoringEventCatalog::passiveListEvents(),
                ProctoringEventCatalog::evidenceOnlyEvents(),
            )))
            : ProctoringEventCatalog::passiveListEvents();

        $query = ProctoringLog::with([
                'attempt' => fn($q) => $trash ? $q->withTrashed() : $q,
                'attempt.user:id,name,email',
                'attempt.accessCode:id,code',
                'media',
            ])
            ->whereHas('attempt', function ($q) use ($simulation, $accessCodeId, $status, $trash) {
                if ($trash) {
                    $q->onlyTrashed();
                }

                $q->where('is_simulation', $simulation);

                if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                    $q->where('access_code_id', $accessCodeId);
                }

                if ($status === 'in_progress') {
                    $q->where('status', 'in_progress');
                } elseif ($status === 'finished') {
                    $q->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses());
                } elseif ($status === 'cheated') {
                    $q->where('status', 'cheated');
                }
            })
            ->whereNotIn('event_type', $excludedEvents);

        if ($search) {
            $query->whereHas('attempt.user', fn($u) => $u
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%"));
        }

        return $query;
    }

    private function applyLogSorting($query, string $sortKey, string $sortDir): void
    {
        if (str_ends_with($sortKey, '_asc')) {
            $sortKey = str_replace('_asc', '', $sortKey);
            $sortDir = 'asc';
        }

        if (str_ends_with($sortKey, '_desc')) {
            $sortKey = str_replace('_desc', '', $sortKey);
            $sortDir = 'desc';
        }

        if ($sortKey === 'newest') {
            $sortKey = 'created_at';
            $sortDir = 'desc';
        }

        if ($sortKey === 'oldest') {
            $sortKey = 'created_at';
            $sortDir = 'asc';
        }

        if ($sortKey === 'name') {
            $query->join('exam_attempts', 'proctoring_logs.exam_attempt_id', '=', 'exam_attempts.id')
                ->join('users', 'exam_attempts.user_id', '=', 'users.id')
                ->orderBy('users.name', $sortDir)
                ->orderBy('proctoring_logs.created_at', 'desc')
                ->select('proctoring_logs.*');
            return;
        }

        $allowed = ['created_at', 'updated_at', 'duration', 'severity', 'event_type'];
        if (!in_array($sortKey, $allowed, true)) {
            $sortKey = 'created_at';
            $sortDir = 'desc';
        }

        $query->orderBy($sortKey, $sortDir)->orderBy('proctoring_logs.id', 'desc');
    }

    private function buildSummaryQuery(Request $request)
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $simulation = $request->query('simulation') === 'true';
        $accessCodeId = $request->query('access_code_id', 'all');
        $trash = $request->query('trash') === 'true';
        $formalViolationExcludedEvents = ProctoringEventCatalog::excludedFromViolationCount();
        $detailExcludedEvents = ProctoringEventCatalog::passiveListEvents();

        $query = ($trash ? ExamAttempt::onlyTrashed() : ExamAttempt::query())
            ->select('exam_attempts.*')
            ->where('is_simulation', $simulation)
            ->whereHas('proctoringLogs', function ($q) use ($formalViolationExcludedEvents) {
                $q->whereNotIn('event_type', $formalViolationExcludedEvents);
            })
            ->with([
                'user:id,name,email',
                'accessCode:id,code',
                'proctoringLogs' => fn($q) => $q
                    ->select('id', 'exam_attempt_id', 'event_type', 'severity', 'details', 'created_at', 'media_path', 'media_type')
                    ->whereNotIn('event_type', $detailExcludedEvents)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id'),
            ])
            ->withCount([
                'proctoringLogs as violations_count' => fn($q) =>
                    $q->whereNotIn('event_type', $formalViolationExcludedEvents),
                'answers as correct_answers_count' => fn($q) =>
                    $q->where('is_correct', true),
                'answers as answered_count' => fn($q) =>
                    $q->whereNotNull('option_id'),
                'answers as flagged_count' => fn($q) =>
                    $q->where('is_flagged', true),
            ])
            ->addSelect([
                'latest_violation_event' => ProctoringLog::query()
                    ->select('event_type')
                    ->whereColumn('exam_attempt_id', 'exam_attempts.id')
                    ->whereNotIn('event_type', $formalViolationExcludedEvents)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->limit(1),
                'last_violation_at' => ProctoringLog::query()
                    ->select('created_at')
                    ->whereColumn('exam_attempt_id', 'exam_attempts.id')
                    ->whereNotIn('event_type', $formalViolationExcludedEvents)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->limit(1),
                'latest_displayed_violation_at' => ProctoringLog::query()
                    ->select('created_at')
                    ->whereColumn('exam_attempt_id', 'exam_attempts.id')
                    ->whereNotIn('event_type', $detailExcludedEvents)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->limit(1),
            ]);

        if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
            $query->where('access_code_id', $accessCodeId);
        }

        if ($status === 'in_progress') {
            $query->where('status', 'in_progress');
        } elseif ($status === 'finished') {
            $query->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses());
        } elseif ($status === 'cheated') {
            $query->where('status', 'cheated');
        }

        if ($search) {
            $query->whereHas('user', fn($u) => $u
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%"));
        }

        return $query;
    }

    private function applySummarySorting($query, string $sortKey, string $sortDir): void
    {
        if (str_ends_with($sortKey, '_asc')) {
            $sortKey = str_replace('_asc', '', $sortKey);
            $sortDir = 'asc';
        }

        if (str_ends_with($sortKey, '_desc')) {
            $sortKey = str_replace('_desc', '', $sortKey);
            $sortDir = 'desc';
        }

        if ($sortKey === 'newest') {
            $sortKey = 'updated_at';
            $sortDir = 'desc';
        }

        if ($sortKey === 'oldest') {
            $sortKey = 'updated_at';
            $sortDir = 'asc';
        }

        if ($sortKey === 'violations') {
            $sortKey = 'violations_count';
        }

        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')
                ->orderBy('users.name', $sortDir)
                ->select('exam_attempts.*');
            return;
        }

        $allowed = ['updated_at', 'created_at', 'violations_count', 'last_violation_at', 'score', 'raw_score', 'penalty_points'];
        if (!in_array($sortKey, $allowed, true)) {
            $sortKey = 'updated_at';
            $sortDir = 'desc';
        }

        $query->orderBy($sortKey, $sortDir)->orderByDesc('exam_attempts.id');
    }

    private function buildExportRows($baseLogs, $evidenceLogs): \Illuminate\Support\Collection
    {
        $rows = [];

        foreach ($baseLogs as $log) {
            $rows[] = [
                'log' => $log,
                'media' => $this->collectMediaUrls($log),
            ];
        }

        foreach ($evidenceLogs as $evidenceLog) {
            $reason = data_get($evidenceLog->details, 'reason');
            if (!$reason) {
                continue;
            }

            for ($index = count($rows) - 1; $index >= 0; $index--) {
                $candidate = $rows[$index]['log'];

                if (
                    $candidate->exam_attempt_id === $evidenceLog->exam_attempt_id &&
                    $candidate->event_type === $reason &&
                    $candidate->created_at <= $evidenceLog->created_at
                ) {
                    $evidenceMedia = $this->collectMediaUrls($evidenceLog);
                    $rows[$index]['media']['image'] = array_values(array_unique(array_merge($rows[$index]['media']['image'], $evidenceMedia['image'])));
                    $rows[$index]['media']['video'] = array_values(array_unique(array_merge($rows[$index]['media']['video'], $evidenceMedia['video'])));
                    break;
                }
            }
        }

        return collect($rows);
    }

    private function collectMediaUrls(ProctoringLog $log): array
    {
        $media = [
            'image' => [],
            'video' => [],
        ];

        if ($log->relationLoaded('media') && $log->media->isNotEmpty()) {
            foreach ($log->media as $item) {
                if (!$item->media_url) {
                    continue;
                }

                $type = $item->media_type === 'video' ? 'video' : 'image';
                $media[$type][] = ProctoringMediaStorage::url($item->media_url);
            }
        } elseif ($log->media_path) {
            $type = $log->media_type === 'video' ? 'video' : 'image';
            $media[$type][] = ProctoringMediaStorage::url($log->media_path);
        }

        $media['image'] = array_values(array_filter(array_unique($media['image'])));
        $media['video'] = array_values(array_filter(array_unique($media['video'])));

        return $media;
    }

    private function mediaTypeSummary(array $media): string
    {
        $types = [];

        if (!empty($media['image'])) {
            $types[] = 'Foto';
        }

        if (!empty($media['video'])) {
            $types[] = 'Video';
        }

        return $types ? implode(', ', $types) : '-';
    }

    private function fillMediaLinks($sheet, string $cell, array $urls): void
    {
        if (empty($urls)) {
            $sheet->setCellValue($cell, '-');
            return;
        }

        $sheet->setCellValue($cell, implode(PHP_EOL, $urls));

        if (count($urls) === 1) {
            $sheet->getCell($cell)->getHyperlink()->setUrl($urls[0]);
            $sheet->getStyle($cell)->getFont()->getColor()->setARGB(\PhpOffice\PhpSpreadsheet\Style\Color::COLOR_BLUE);
            $sheet->getStyle($cell)->getFont()->setUnderline(true);
        }
    }

    private function stringifyLogDetails($details): string
    {
        if (is_array($details)) {
            return (string) ($details['message'] ?? json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        }

        return is_string($details) && $details !== '' ? $details : '-';
    }

    private function formatPenaltyBreakdown($breakdown): string
    {
        $items = collect($breakdown)
            ->filter(fn($entry) => !empty($entry['event_type']))
            ->map(function ($entry) {
                $label = $entry['label'] ?? $this->violationEventLabel($entry['event_type'] ?? null);
                $count = (int) ($entry['count'] ?? 0);
                $penaltyEach = (float) ($entry['penalty_each'] ?? 0);
                $totalPenalty = (float) ($entry['total_penalty'] ?? 0);

                return "{$label} ({$count}x @ {$penaltyEach} = {$totalPenalty})";
            })
            ->values();

        return $items->isNotEmpty() ? $items->implode(PHP_EOL) : '-';
    }

    private function violationEventLabel(?string $eventType): string
    {
        return ProctoringEventCatalog::friendlyLabels()[$eventType] ?? ($eventType ?? '-');
    }

    private function severityLabel(?string $severity): string
    {
        return match ($severity) {
            'low' => 'Rendah',
            'medium' => 'Sedang',
            'high' => 'Tinggi / Bahaya',
            'fatal' => 'FATAL / DISKUALIFIKASI',
            'warning' => 'Peringatan',
            default => $severity ?? '-',
        };
    }

    private function attemptStatusLabel(?string $status): string
    {
        return match ($status) {
            'in_progress' => 'Sedang Mengerjakan',
            'submitted' => 'Selesai',
            'forced_submitted' => 'Selesai (Otomatis)',
            'cheated' => 'Diskualifikasi',
            default => $status ?? '-',
        };
    }

    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 20);
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $query = $this->buildLogsQuery($request);
            $this->applyLogSorting($query, $sortKey, $sortDir);

            return response()->json($query->paginate($perPage));
        } catch (\Exception $e) {
            Log::error('Proctoring Logs Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat log proctoring'], 500);
        }
    }

    public function summary(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $sortKey = $request->query('sort_key', 'updated_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $query = $this->buildSummaryQuery($request);
            $this->applySummarySorting($query, $sortKey, $sortDir);

            $paginated = $query->paginate($perPage);

            $paginated->getCollection()->transform(function ($attempt) {
                $attempt->is_timeout_dq = $attempt->latest_violation_event === 'absent_timeout';
                $attempt->total_questions = is_array($attempt->question_order) ? count($attempt->question_order) : 60;
                $attempt->penalty_breakdown = ViolationPenaltySettings::breakdownForEvents(
                    $attempt->proctoringLogs->pluck('event_type'),
                    $attempt->violation_penalties_snapshot
                );
                return $attempt;
            });

            return response()->json($paginated);
        } catch (\Exception $e) {
            Log::error('Proctoring Summary Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat ringkasan pelanggaran'], 500);
        }
    }

    public function destroy(Request $request, $id)
    {
        try {
            $attempt = ExamAttempt::withTrashed()->findOrFail($id);

            if ($request->query('force') === 'true') {
                DB::transaction(function () use ($attempt) {
                    $attempt->answers()->delete();
                    $attempt->proctoringLogs()->delete();
                    $attempt->forceDelete();
                });

                (new DashboardController())->broadcastStats();

                return response()->json(['message' => 'Data pelanggaran berhasil dihapus permanen.']);
            }

            $attempt->delete();
            (new DashboardController())->broadcastStats();

            return response()->json(['message' => 'Data pelanggaran berhasil dipindahkan ke tempat sampah.']);
        } catch (\Exception $e) {
            Log::error('Destroy Proctoring Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menghapus data pelanggaran'], 500);
        }
    }

    public function restore($id)
    {
        try {
            $attempt = ExamAttempt::onlyTrashed()->findOrFail($id);
            $attempt->restore();

            (new DashboardController())->broadcastStats();

            return response()->json(['message' => 'Data pelanggaran berhasil dipulihkan.']);
        } catch (\Exception $e) {
            Log::error('Restore Proctoring Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memulihkan data pelanggaran'], 500);
        }
    }

    public function cleanup(Request $request)
    {
        $type = $request->input('type');

        try {
            return match ($type) {
                'restore_all' => $this->restoreAllViolationAttempts(),
                'all_trash' => $this->purgeTrashedViolationAttempts(),
                'finished' => $this->trashViolationAttemptsByStatus(ProctoringEventCatalog::finishedAttemptStatuses()),
                'cheated' => $this->trashViolationAttemptsByStatus(['cheated']),
                'all' => $this->trashViolationAttemptsByStatus(ProctoringEventCatalog::completedAttemptStatuses()),
                default => response()->json(['message' => 'Kriteria pembersihan pelanggaran tidak valid.'], 422),
            };
        } catch (\Exception $e) {
            Log::error('Cleanup Proctoring Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memproses pembersihan pelanggaran'], 500);
        }
    }

    private function baseViolationAttemptQuery(bool $onlyTrashed = false)
    {
        $query = $onlyTrashed ? ExamAttempt::onlyTrashed() : ExamAttempt::query();

        return $query->whereHas('proctoringLogs', function ($q) {
            $q->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount());
        });
    }

    private function trashViolationAttemptsByStatus(array $statuses)
    {
        $query = $this->baseViolationAttemptQuery()
            ->whereIn('status', $statuses)
            ->whereNull('deleted_at');

        $count = (clone $query)->count();

        if ($count === 0) {
            return response()->json([
                'message' => 'Tidak ada data pelanggaran yang sesuai untuk dipindahkan ke tempat sampah.',
                'data' => ['processed_count' => 0],
            ]);
        }

        $query->delete();
        (new DashboardController())->broadcastStats();

        return response()->json([
            'message' => "{$count} data pelanggaran dipindahkan ke tempat sampah.",
            'data' => ['processed_count' => $count],
        ]);
    }

    private function purgeTrashedViolationAttempts()
    {
        $attempts = $this->baseViolationAttemptQuery(true)->get();
        $count = $attempts->count();

        if ($count === 0) {
            return response()->json([
                'message' => 'Tempat sampah data pelanggaran sudah kosong.',
                'data' => ['processed_count' => 0],
            ]);
        }

        ExamAttempt::withoutActivityLogs(function () use ($attempts) {
            DB::transaction(function () use ($attempts) {
                $attempts->each(function (ExamAttempt $attempt) {
                    $attempt->answers()->delete();
                    $attempt->proctoringLogs()->delete();
                    $attempt->forceDelete();
                });
            });
        });

        $this->logActivity('DELETE', 'Proctoring', [
            'summary' => "Menghapus permanen {$count} data pelanggaran dari tempat sampah.",
            'count' => $count,
        ]);

        (new DashboardController())->broadcastStats();

        return response()->json([
            'message' => "{$count} data pelanggaran dihapus permanen dari tempat sampah.",
            'data' => ['processed_count' => $count],
        ]);
    }

    private function restoreAllViolationAttempts()
    {
        $attempts = $this->baseViolationAttemptQuery(true)->get();
        $count = $attempts->count();

        if ($count === 0) {
            return response()->json([
                'message' => 'Tidak ada data pelanggaran di tempat sampah untuk dipulihkan.',
                'data' => ['restored_count' => 0],
            ]);
        }

        ExamAttempt::withoutActivityLogs(fn() => $attempts->each->restore());

        $this->logActivity('RESTORE', 'Proctoring', [
            'summary' => "Memulihkan {$count} data pelanggaran dari tempat sampah.",
            'count' => $count,
        ]);

        (new DashboardController())->broadcastStats();

        return response()->json([
            'message' => "{$count} data pelanggaran berhasil dipulihkan.",
            'data' => ['restored_count' => $count],
        ]);
    }
}
