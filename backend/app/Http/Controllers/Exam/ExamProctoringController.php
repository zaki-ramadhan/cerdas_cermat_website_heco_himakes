<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use App\Models\ProctoringLog;
use App\Models\ProctoringMedia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class ExamProctoringController extends Controller
{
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
        if (!$attempt) return response()->json(['message' => 'Sesi tidak aktif.'], 403);

        // Bypass logic for simulation
        if ($attempt->is_simulation) {
            return response()->json(['message' => 'Terekam (Simulasi - Log Tidak Disimpan).']);
        }

        if ($request->hasFile('media') && $this->checkUploadRateLimit($attempt->id)) {
            return response()->json(['message' => 'Terlalu banyak permintaan.'], 429);
        }

        $mediaPath = null;
        if ($request->hasFile('media')) {
            $file = $request->file('media');
            $folder = $request->media_type === 'video' ? 'proctoring/videos' : 'proctoring/snapshots';
            
            if ($request->media_type !== 'video' && extension_loaded('gd')) {
                // WATERMARK LOGIC FOR IMAGES
                $image = imagecreatefromstring(file_get_contents($file));
                if ($image) {
                    $width = imagesx($image);
                    $height = imagesy($image);
                    
                    // Semi-transparent background for text
                    $bg = imagecolorallocatealpha($image, 0, 0, 0, 60);
                    imagefilledrectangle($image, 0, $height - 40, $width, $height, $bg);
                    
                    // Text color (white)
                    $white = imagecolorallocate($image, 255, 255, 255);
                    $text = strtoupper($request->event_type) . " | " . $request->user()->name . " | " . $request->ip() . " | " . now()->format('Y-m-d H:i:s');
                    
                    // Add text (using built-in font for compatibility)
                    imagestring($image, 3, 10, $height - 25, $text, $white);
                    
                    // Save back to temporary path to be stored by Laravel
                    $tempPath = tempnam(sys_get_temp_dir(), 'proct_');
                    imagejpeg($image, $tempPath, 85);
                    $mediaPath = \Illuminate\Support\Facades\Storage::disk('public')->putFile($folder, new \Illuminate\Http\File($tempPath));
                    imagedestroy($image);
                    unlink($tempPath);
                } else {
                    $mediaPath = $file->store($folder, 'public');
                }
            } else {
                $mediaPath = $file->store($folder, 'public');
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

        $excludedEvents = ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'full_recording_evidence'];
        if (!in_array($request->event_type, $excludedEvents)) {
            $attempt->update(['has_violation' => true]);

            $violationData = [
                'id' => $log->id,
                'user_name' => $attempt->user->name,
                'event_type' => $request->event_type,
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

        if (!in_array($request->event_type, $excludedEvents)) {
            $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->whereNotIn('event_type', $excludedEvents)
                ->count();

            if ($violationCount >= 3) {
                $attempt->update(['status' => 'cheated', 'submitted_at' => now()]);
                return response()->json(['message' => 'Diskualifikasi.', 'disqualified' => true], 403);
            }
        }

        return response()->json(['message' => 'Terekam.']);
    }

    public function uploadRecording(Request $request)
    {
        $request->validate(['video' => 'required|file|mimes:webm,mp4|max:256000']);
        $attempt = $request->user()->currentExamAttempt;
        if (!$attempt) return response()->json(['message' => 'Sesi tidak aktif.'], 403);

        // Bypass logic for simulation
        if ($attempt->is_simulation) {
            return response()->json(['message' => 'Terekam (Simulasi - Log Tidak Disimpan).']);
        }

        $path = $request->file('video')->store('proctoring/recordings', 'public');
        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => 'full_recording_evidence',
            'severity' => 'high',
            'details' => ['message' => 'Rekaman bukti pelanggaran.'],
            'media_path' => $path,
            'media_type' => 'video',
            'timestamp' => now(),
        ]);

        ProctoringMedia::create(['proctoring_log_id' => $log->id, 'media_url' => $path, 'media_type' => 'video']);
        return response()->json(['message' => 'Rekaman diunggah.']);
    }

    private function checkUploadRateLimit($attemptId)
    {
        $cacheKey = 'log_upload_' . $attemptId;
        if (Cache::has($cacheKey)) return true;
        Cache::put($cacheKey, true, 10);
        return false;
    }
}
