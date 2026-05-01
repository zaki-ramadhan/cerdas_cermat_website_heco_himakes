<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Support\ProctoringEventCatalog;
use App\Support\ProctoringMediaStorage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use Carbon\Carbon;

class ProctoringController extends Controller
{
    public function export(Request $request)
    {
        try {
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            $excludedEvents = array_values(array_unique(array_merge(
                ProctoringEventCatalog::passiveListEvents(),
                ProctoringEventCatalog::evidenceOnlyEvents(),
            )));

            $query = ProctoringLog::with(['attempt.user:id,name,email', 'attempt.accessCode:id,code', 'media'])
                ->whereHas('attempt', function ($q) use ($simulation, $accessCodeId, $status) {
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

            $baseLogs = $query->orderBy('created_at', 'asc')->get();

            if ($baseLogs->isEmpty()) {
                return response()->json(['message' => 'Tidak ada data log pelanggaran untuk diekspor.'], 404);
            }

            $evidenceLogs = ProctoringLog::with('media')
                ->whereIn('exam_attempt_id', $baseLogs->pluck('exam_attempt_id')->unique()->values())
                ->whereIn('event_type', ProctoringEventCatalog::evidenceOnlyEvents())
                ->orderBy('created_at', 'asc')
                ->get();

            $logs = $this->buildExportRows($baseLogs, $evidenceLogs)->sortByDesc(fn($item) => $item['log']->created_at)->values();

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Laporan Pelanggaran');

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
                $details = is_array($log->details) ? ($log->details['message'] ?? json_encode($log->details)) : $log->details;
                $sheet->setCellValue('A'.$row, $log->attempt->user->name);
                $sheet->setCellValue('B'.$row, $log->attempt->user->email);
                $sheet->setCellValue('C'.$row, $log->attempt->accessCode?->code ?? '-');
                $sheet->setCellValue('D'.$row, $this->attemptStatusLabel($log->attempt->status));
                $sheet->setCellValue('E'.$row, $this->violationEventLabel($log->event_type));
                $sheet->setCellValue('F'.$row, $this->severityLabel($log->severity));
                $sheet->setCellValue('G'.$row, $details);
                $sheet->setCellValue('H'.$row, Carbon::parse($log->created_at)->format('d/m/Y H:i:s'));
                $sheet->setCellValue('I'.$row, $this->mediaTypeSummary($entry['media']));
                $this->fillMediaLinks($sheet, 'J'.$row, $entry['media']['image']);
                $this->fillMediaLinks($sheet, 'K'.$row, $entry['media']['video']);
                $sheet->getStyle("G{$row}:K{$row}")->getAlignment()->setWrapText(true);
                $row++;
            }

            foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
            $sheet->freezePane('A2'); $sheet->setAutoFilter('A1:G1');

            $writer = new Xlsx($spreadsheet);
            $fileName = 'Log_Pelanggaran_Peserta_' . date('d-m-Y_H-i') . '.xlsx';

            return response()->streamDownload(function() use ($writer) { $writer->save('php://output'); }, $fileName, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);
        } catch (\Exception $e) {
            Log::error('Export Violations Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal export data pelanggaran'], 500);
        }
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
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            $excludedEvents = ProctoringEventCatalog::passiveListEvents();

            $query = ProctoringLog::with(['attempt.user:id,name,email', 'media'])
                ->whereHas('attempt', function ($q) use ($simulation, $accessCodeId, $status, $excludedEvents) {
                    $q->where('is_simulation', $simulation);
                    if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                        $q->where('access_code_id', $accessCodeId);
                    }

                    if ($status !== 'all') {
                        if ($status === 'in_progress') $q->where('status', 'in_progress');
                        elseif ($status === 'finished') $q->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses());
                        elseif ($status === 'cheated') $q->where('status', 'cheated');
                        elseif ($status === 'violation') $q->whereHas('proctoringLogs', fn($p) => $p->whereNotIn('event_type', $excludedEvents));
                    }
                });

            $query->whereNotIn('event_type', $excludedEvents);

            if ($search) {
                $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            if (str_ends_with($sortKey, '_asc')) { $sortKey = str_replace('_asc', '', $sortKey); $sortDir = 'asc'; }
            if (str_ends_with($sortKey, '_desc')) { $sortKey = str_replace('_desc', '', $sortKey); $sortDir = 'desc'; }

            if ($sortKey === 'newest') { $sortKey = 'created_at'; $sortDir = 'desc'; }
            if ($sortKey === 'oldest') { $sortKey = 'created_at'; $sortDir = 'asc'; }

            if ($sortKey === 'name') {
                $query->join('exam_attempts', 'proctoring_logs.exam_attempt_id', '=', 'exam_attempts.id')
                    ->join('users', 'exam_attempts.user_id', '=', 'users.id')
                    ->orderBy('users.name', $sortDir)
                    ->orderBy('proctoring_logs.created_at', 'desc')
                    ->select('proctoring_logs.*');
            } else {
                $allowed = ['created_at', 'updated_at', 'duration', 'severity', 'event_type'];
                if (!in_array($sortKey, $allowed, true)) {
                    $sortKey = 'created_at';
                    $sortDir = 'desc';
                }
                $query->orderBy($sortKey, $sortDir)->orderBy('proctoring_logs.id', 'desc');
            }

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
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'updated_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            $formalViolationExcludedEvents = ProctoringEventCatalog::excludedFromViolationCount();

            $query = ExamAttempt::query()
                ->select('exam_attempts.*')
                ->where('is_simulation', $simulation)
                ->whereHas('proctoringLogs', function ($q) use ($formalViolationExcludedEvents) {
                    $q->whereNotIn('event_type', $formalViolationExcludedEvents);
                })
                ->with([
                    'user:id,name,email',
                ])
                ->withCount([
                    'proctoringLogs as violations_count' => fn($q) =>
                    $q->whereNotIn('event_type', $formalViolationExcludedEvents)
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
                ]);

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
            }

            if ($status !== 'all') {
                if ($status === 'in_progress') $query->where('status', 'in_progress');
                elseif ($status === 'finished') $query->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses());
                elseif ($status === 'cheated') $query->where('status', 'cheated');
            }

            if ($search) { $query->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")); }

            if (str_ends_with($sortKey, '_asc')) { $sortKey = str_replace('_asc', '', $sortKey); $sortDir = 'asc'; }
            if (str_ends_with($sortKey, '_desc')) { $sortKey = str_replace('_desc', '', $sortKey); $sortDir = 'desc'; }

            if ($sortKey === 'newest') { $sortKey = 'updated_at'; $sortDir = 'desc'; }
            if ($sortKey === 'oldest') { $sortKey = 'updated_at'; $sortDir = 'asc'; }

            if ($sortKey === 'violations') { $sortKey = 'violations_count'; }

            if ($sortKey === 'name') {
                $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->orderBy('users.name', $sortDir);
            } else {
                $query->orderBy($sortKey, $sortDir);
            }

            $paginated = $query->paginate($perPage);

            $paginated->getCollection()->transform(function ($attempt) {
                $attempt->is_timeout_dq = $attempt->latest_violation_event === 'absent_timeout';
                return $attempt;
            });

            return response()->json($paginated);
        } catch (\Exception $e) {
            Log::error('Proctoring Summary Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat ringkasan pelanggaran'], 500);
        }
    }
}
