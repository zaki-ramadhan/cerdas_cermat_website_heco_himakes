<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Support\ProctoringEventCatalog;
use App\Support\ProctoringMediaStorage;
use Illuminate\Http\Request;

use Barryvdh\DomPDF\Facade\Pdf;

class ExamResultController extends Controller
{
    public function downloadResult(Request $request)
    {
        try {
            $attempt = ExamAttempt::with('user')
                ->where('user_id', $request->user()->id)
                ->whereIn('status', ProctoringEventCatalog::completedAttemptStatuses())
                ->orderByDesc('submitted_at')
                ->orderByDesc('id')
                ->first();

            if (!$attempt) {
                return response()->json(['message' => 'Data hasil ujian belum tersedia untuk akun ini.'], 404);
            }

            $formalLogs = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->whereNotIn('event_type', ProctoringEventCatalog::excludedFromViolationCount())
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->get();

            $media = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->whereNotNull('media_path')
                ->whereNotIn('event_type', array_merge(
                    ProctoringEventCatalog::passiveListEvents(),
                    ProctoringEventCatalog::warningOnlyEvents()
                ))
                ->latest()
                ->take(5)
                ->get()
                ->map(fn ($log) => [
                    'inline_base64' => $log->media_type === 'video' ? null : $this->encodeViolationMedia($log->media_path),
                    'type' => $log->event_type,
                    'media_type' => $log->media_type,
                    'time' => ($log->timestamp ?? $log->created_at)?->format('H:i:s'),
                ])
                ->filter(fn ($item) => $item['media_type'] === 'video' || !empty($item['inline_base64']));

            $friendlyLabels = ProctoringEventCatalog::friendlyLabels();
            $violationDetails = $formalLogs
                ->pluck('event_type')
                ->unique()
                ->map(fn ($type) => $friendlyLabels[$type] ?? str_replace('_', ' ', $type))
                ->implode(', ');

            $pdf = Pdf::loadView('reports.exam_result', [
                'name' => $attempt->user?->name ?? 'Peserta',
                'score' => $attempt->score ?? 0,
                'user_id' => $attempt->user_id,
                'date' => ($attempt->submitted_at ?? now())->translatedFormat('d F Y'),
                'status' => $attempt->status,
                'violation_details' => $violationDetails ?: null,
                'violation_media' => $media,
            ])->setPaper('a4', 'portrait');

            $safeName = preg_replace('/[^A-Za-z0-9_\-]/', '_', (string) ($attempt->user?->name ?? 'Peserta'));

            return $pdf->download("Laporan_Hasil_Ujian_{$safeName}.pdf");
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal mengunduh laporan: ' . $e->getMessage()], 500);
        }
    }

    private function encodeViolationMedia(?string $path): ?string
    {
        $contents = ProctoringMediaStorage::read($path);

        return $contents ? base64_encode($contents) : null;
    }
}
