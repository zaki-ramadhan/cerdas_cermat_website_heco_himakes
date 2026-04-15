<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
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

            // Keep evidence logs visible in admin (video/photo), but ignore periodic/return markers.
            // For Excel report, export only "real violations" (exclude warnings & evidence-only markers).
            $excludedEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start', 'full_recording_evidence', 'low_light'];

            $query = ProctoringLog::with(['attempt.user:id,name,email'])
                ->whereHas('attempt', function ($q) use ($simulation, $accessCodeId, $status) {
                    $q->where('is_simulation', $simulation);
                    if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                        $q->where('access_code_id', $accessCodeId);
                    }

                    if ($status === 'in_progress') {
                        $q->where('status', 'in_progress');
                    } elseif ($status === 'finished') {
                        $q->whereIn('status', ['submitted', 'forced_submitted']);
                    } elseif ($status === 'cheated') {
                        $q->where('status', 'cheated');
                    }
                })
                ->whereNotIn('event_type', $excludedEvents);

            if ($search) {
                $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            }

            $logs = $query->orderBy('created_at', 'desc')->get();

            if ($logs->isEmpty()) {
                return response()->json(['message' => 'Tidak ada data log pelanggaran untuk diekspor.'], 404);
            }

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Laporan Pelanggaran');

            $headers = ['Nama Peserta', 'Alamat Email', 'Jenis Pelanggaran', 'Tingkat Bahaya', 'Keterangan Sistem', 'Waktu Kejadian', 'Link Bukti Visual'];
            $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

            foreach ($headers as $i => $h) {
                $cell = $cols[$i] . '1';
                $sheet->setCellValue($cell, $h);
                $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
                $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('C00000');
                $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $eventMapping = [
                'tab_switch' => 'Membuka Tab Baru/Aplikasi Lain',
                'fullscreen_exit' => 'Keluar Mode Layar Penuh',
                'window_blur' => 'Kehilangan Fokus Jendela',
                'absent_timeout' => 'Terlalu Lama Meninggalkan Halaman (Fatal)',
                'low_light' => 'Peringatan: Pencahayaan Kurang',
            ];

            $severityMapping = [ 'low' => 'Rendah', 'medium' => 'Sedang', 'high' => 'Tinggi / Bahaya', 'fatal' => 'FATAL / DISKUALIFIKASI', 'warning' => 'Peringatan' ];

            $row = 2;
            foreach ($logs as $log) {
                $details = is_array($log->details) ? ($log->details['message'] ?? json_encode($log->details)) : $log->details;
                $sheet->setCellValue('A'.$row, $log->attempt->user->name);
                $sheet->setCellValue('B'.$row, $log->attempt->user->email);
                $sheet->setCellValue('C'.$row, $eventMapping[$log->event_type] ?? $log->event_type);
                $sheet->setCellValue('D'.$row, $severityMapping[$log->severity] ?? $log->severity);
                $sheet->setCellValue('E'.$row, $details);
                $sheet->setCellValue('F'.$row, Carbon::parse($log->created_at)->format('d/m/Y H:i:s'));

                if ($log->media_path) {
                    $url = config('app.url') . Storage::url($log->media_path);
                    $label = ($log->media_type === 'video') ? 'KLIK UNTUK LIHAT VIDEO' : 'KLIK UNTUK LIHAT FOTO';
                    $sheet->setCellValue('G'.$row, $label);
                    $sheet->getCell('G'.$row)->getHyperlink()->setUrl($url);
                    $sheet->getStyle('G'.$row)->getFont()->getColor()->setARGB(\PhpOffice\PhpSpreadsheet\Style\Color::COLOR_BLUE);
                    $sheet->getStyle('G'.$row)->getFont()->setUnderline(true);
                } else { $sheet->setCellValue('G'.$row, '-'); }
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

    public function index(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 20);
            $search = $request->query('search');
            // status here means attempt status (consistent with UI filter), not event_type.
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $simulation = $request->query('simulation') === 'true';
            $accessCodeId = $request->query('access_code_id', 'all');

            // Keep evidence logs visible in admin (video/photo), but ignore periodic/return markers.
            $excludedEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start'];

            $query = ProctoringLog::with(['attempt.user:id,name,email', 'media'])
                ->whereHas('attempt', function ($q) use ($simulation, $accessCodeId, $status, $excludedEvents) {
                    $q->where('is_simulation', $simulation);
                    if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                        $q->where('access_code_id', $accessCodeId);
                    }

                    if ($status !== 'all') {
                        if ($status === 'in_progress') $q->where('status', 'in_progress');
                        elseif ($status === 'finished') $q->whereIn('status', ['submitted', 'forced_submitted']);
                        elseif ($status === 'cheated') $q->where('status', 'cheated');
                        elseif ($status === 'violation') $q->whereHas('proctoringLogs', fn($p) => $p->whereNotIn('event_type', $excludedEvents));
                    }
                });

            $query->whereNotIn('event_type', $excludedEvents);

            if ($search) {
                $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }

            // Support *_asc / *_desc keys used by the toolbar.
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
                // Whitelist to avoid accidental SQL errors from unexpected sort keys.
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

            $excludedEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'window_blur_start'];
            $excludedForCount = array_merge($excludedEvents, ['full_recording_evidence', 'low_light']);

            $query = ExamAttempt::where('is_simulation', $simulation)->whereHas('proctoringLogs', function ($q) use ($excludedEvents) {
                $q->whereNotIn('event_type', $excludedEvents);
            })
                ->with([
                    'user:id,name,email',
                    'proctoringLogs' => fn($q) => $q->orderBy('created_at', 'desc')
                ])
                ->withCount([
                    'proctoringLogs as violations_count' => fn($q) =>
                    $q->whereNotIn('event_type', $excludedForCount)
                ]);

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                $query->where('access_code_id', $accessCodeId);
            }

            if ($status !== 'all') {
                if ($status === 'in_progress') $query->where('status', 'in_progress');
                elseif ($status === 'finished') $query->whereIn('status', ['submitted', 'forced_submitted']);
                elseif ($status === 'cheated') $query->where('status', 'cheated');
            }

            if ($search) { $query->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")); }

            // Support *_asc / *_desc keys used by the toolbar.
            if (str_ends_with($sortKey, '_asc')) { $sortKey = str_replace('_asc', '', $sortKey); $sortDir = 'asc'; }
            if (str_ends_with($sortKey, '_desc')) { $sortKey = str_replace('_desc', '', $sortKey); $sortDir = 'desc'; }

            if ($sortKey === 'newest') { $sortKey = 'updated_at'; $sortDir = 'desc'; }
            if ($sortKey === 'oldest') { $sortKey = 'updated_at'; $sortDir = 'asc'; }

            if ($sortKey === 'violations') { $sortKey = 'violations_count'; }

            if ($sortKey === 'name') {
                $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->orderBy('users.name', $sortDir)->select('exam_attempts.*');
            } else {
                $query->orderBy($sortKey, $sortDir);
            }

            $paginated = $query->paginate($perPage);

            $paginated->getCollection()->transform(function ($attempt) {
                $latest = $attempt->proctoringLogs->first();
                $attempt->is_timeout_dq = $latest && $latest->event_type === 'absent_timeout';
                $attempt->latest_violation_event = $latest ? $latest->event_type : null;
                return $attempt;
            });

            return response()->json($paginated);
        } catch (\Exception $e) {
            Log::error('Proctoring Summary Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat ringkasan pelanggaran'], 500);
        }
    }
}
