<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\ProctoringLog;
use App\Models\ProctoringMedia;
use App\Services\ExamService;
use App\Support\ProctoringEventCatalog;
use App\Support\ProctoringMediaStorage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Http\File;
use Carbon\Carbon;

class ExamProctoringController extends Controller
{
    public function __construct(private readonly ExamService $examService)
    {
    }

    public function logEvent(Request $request)
    {
        $request->validate([
            'event_type' => 'required|string',
            'severity' => 'required|string',
            'details' => 'nullable|string',
            'duration' => 'nullable|integer',
            'media' => 'nullable|file|mimes:jpeg,jpg,png,webm,mp4|max:10240',
            'media_type' => 'nullable|string|in:image,video',
        ]);

        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt || $attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Sesi sudah berakhir, log tidak diterima.'], 403);
        }

        if (in_array($request->event_type, ['tab_switch', 'window_blur', 'fullscreen_exit'])) {
            $last = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->where('event_type', $request->event_type)
                ->latest('id')
                ->first();
            if ($last && $last->created_at && $last->created_at->diffInMilliseconds(now()) < 2000) {
                return response()->json(['message' => 'Duplikat diabaikan.']);
            }
        }

        if ($request->hasFile('media') && $this->checkUploadRateLimit($attempt->id)) {
            return response()->json(['message' => 'Terlalu banyak permintaan.'], 429);
        }

        $mediaPath = null;
        if ($request->hasFile('media')) {
            $file = $request->file('media');
            $folder = $request->media_type === 'video' ? 'proctoring/videos' : 'proctoring/snapshots';

            if ($request->media_type !== 'video' && extension_loaded('gd')) {
                $image = imagecreatefromstring(file_get_contents($file));
                if ($image) {
                    $width = imagesx($image);
                    $height = imagesy($image);
                    $bg = imagecolorallocatealpha($image, 0, 0, 0, 60);
                    imagefilledrectangle($image, 0, $height - 40, $width, $height, $bg);
                    $white = imagecolorallocate($image, 255, 255, 255);

                    $translations = ProctoringEventCatalog::uppercaseLabels();
                    $violationName = $translations[$request->event_type] ?? strtoupper(str_replace('_', ' ', $request->event_type));

                    $deviceTime = Carbon::now('Asia/Jakarta')->format('H:i:s');
                    $serverTime = now()->format('Y-m-d H:i:s');
                    $text = "{$violationName} | {$request->user()->name} | IP: {$request->ip()} | DEV_TIME: {$deviceTime} | SERVER_TIME: {$serverTime}";
                    imagestring($image, 2, 10, $height - 25, $text, $white);
                    $tempPath = tempnam(sys_get_temp_dir(), 'proct_');
                    imagejpeg($image, $tempPath, 85);
                    $mediaPath = ProctoringMediaStorage::disk()->putFile($folder, new File($tempPath));
                    imagedestroy($image);
                    unlink($tempPath);
                } else {
                    $mediaPath = $file->store($folder, ProctoringMediaStorage::diskName());
                }
            } else {
                $mediaPath = $file->store($folder, ProctoringMediaStorage::diskName());
            }
        }

        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => $request->event_type,
            'severity' => $request->severity,
            'details' => json_decode($request->details, true) ?? $request->details,
            'duration' => $request->duration ?? 0,
            'media_path' => $mediaPath,
            'media_type' => $request->media_type,
            'timestamp' => now(),
        ]);

        $excludedForViolationFlag = ProctoringEventCatalog::excludedFromViolationFlag();
        $excludedForDqCount = ProctoringEventCatalog::excludedFromViolationCount();

        if (!in_array($request->event_type, $excludedForViolationFlag)) {
            $attempt->update(['has_violation' => true]);

            $translations = ProctoringEventCatalog::friendlyLabels();
            $friendlyType = $translations[$request->event_type] ?? str_replace('_', ' ', $request->event_type);

            $violationData = [
                'id' => $log->id,
                'user_name' => $attempt->user->name,
                'event_type' => $friendlyType,
                'severity' => $request->severity,
                'timestamp' => $log->timestamp->toISOString()
            ];
            broadcast(new \App\Events\ViolationLogged($violationData));
        }

        if ($mediaPath) {
            ProctoringMedia::create([
                'proctoring_log_id' => $log->id,
                'media_url' => $mediaPath,
                'media_type' => $request->media_type ?? 'image',
            ]);
        }

        if (!in_array($request->event_type, $excludedForDqCount) || $request->event_type === 'absent_timeout') {
            $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->whereNotIn('event_type', $excludedForDqCount)
                ->count();

            if ($violationCount >= 3 || $request->event_type === 'absent_timeout') {
                $attempt->update([
                    'status' => 'cheated',
                    'submitted_at' => now(),
                    ...$this->examService->pendingResultDeliveryState(),
                ]);
                return response()->json(['message' => 'Diskualifikasi.', 'disqualified' => true], 403);
            }
        }

        return response()->json(['message' => 'Terekam.']);
    }

    public function uploadRecording(Request $request)
    {
        $request->validate([
            'video' => 'required|file|mimes:webm,mp4|max:256000',
            'reason' => 'required|string|max:100',
        ]);

        $attempt = $request->user()->currentExamAttempt;

        if (!$attempt) {
            return response()->json(['message' => 'Sesi tidak aktif atau sudah dihapus.'], 404);
        }

        $rateLimit = $this->ensureRecordingUploadAllowed($attempt->id);
        if ($rateLimit !== null) {
            return response()->json([
                'message' => 'Upload video bukti masih cooldown. Silakan tunggu sebelum mengunggah lagi.',
                'retry_after_seconds' => $rateLimit,
            ], 429);
        }

        $path = $request->file('video')->store('proctoring/recordings', ProctoringMediaStorage::diskName());
        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => 'full_recording_evidence',
            'severity' => 'high',
            'details' => [
                'message' => 'Video bukti pelanggaran.',
                'reason' => $request->input('reason'),
            ],
            'media_path' => $path,
            'media_type' => 'video',
            'timestamp' => now(),
        ]);

        ProctoringMedia::create(['proctoring_log_id' => $log->id, 'media_url' => $path, 'media_type' => 'video']);
        return response()->json(['message' => 'Rekaman diunggah.']);
    }

    private function ensureRecordingUploadAllowed(int $attemptId): ?int
    {
        $limiterKey = 'proctoring-recording-upload:' . $attemptId;

        if (RateLimiter::tooManyAttempts($limiterKey, 1)) {
            return RateLimiter::availableIn($limiterKey);
        }

        RateLimiter::hit($limiterKey, 90);

        return null;
    }

    private function checkUploadRateLimit($attemptId)
    {
        $cacheKey = 'log_upload_' . $attemptId;
        if (Cache::has($cacheKey)) return true;
        Cache::put($cacheKey, true, 2);
        return false;
    }
}
