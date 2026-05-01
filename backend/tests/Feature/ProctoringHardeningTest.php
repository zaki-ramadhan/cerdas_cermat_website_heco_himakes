<?php

namespace Tests\Feature;

use App\Models\AccessCode;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Models\ProctoringMedia;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProctoringHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_summary_only_includes_formal_violations_and_uses_latest_formal_event(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $lowLightUser = User::factory()->create(['role' => 'user']);
        $violatorUser = User::factory()->create(['role' => 'user']);

        $accessCode = $this->createAccessCode();

        $lowLightAttempt = $this->createAttempt($lowLightUser, $accessCode);
        ProctoringLog::create([
            'exam_attempt_id' => $lowLightAttempt->id,
            'event_type' => 'low_light',
            'severity' => 'warning',
            'details' => ['message' => 'Pencahayaan kurang'],
            'duration' => 0,
            'timestamp' => now()->subMinute(),
        ]);

        $violatorAttempt = $this->createAttempt($violatorUser, $accessCode);
        $formalLog = ProctoringLog::create([
            'exam_attempt_id' => $violatorAttempt->id,
            'event_type' => 'tab_switch',
            'severity' => 'high',
            'details' => ['message' => 'Pindah tab'],
            'duration' => 3,
            'timestamp' => now()->subSeconds(30),
        ]);

        ProctoringLog::create([
            'exam_attempt_id' => $violatorAttempt->id,
            'event_type' => 'full_recording_evidence',
            'severity' => 'high',
            'details' => ['message' => 'Video bukti', 'reason' => 'tab_switch'],
            'duration' => 0,
            'timestamp' => now(),
            'media_path' => 'proctoring/recordings/demo.webm',
            'media_type' => 'video',
        ]);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/proctoring-summary');

        $response->assertOk();
        $response->assertJsonCount(1, 'data');
        $response->assertJsonPath('data.0.id', $violatorAttempt->id);
        $response->assertJsonPath('data.0.violations_count', 1);
        $response->assertJsonPath('data.0.latest_violation_event', 'tab_switch');
        $response->assertJsonPath('data.0.is_timeout_dq', false);
        $response->assertJsonPath('data.0.last_violation_at', $formalLog->fresh()->created_at->toJSON());
    }

    public function test_upload_recording_is_rate_limited_server_side(): void
    {
        Storage::fake('public');
        config(['filesystems.proctoring_disk' => 'public']);

        $user = User::factory()->create(['role' => 'user']);
        $accessCode = $this->createAccessCode();
        $this->createAttempt($user, $accessCode);

        Sanctum::actingAs($user);

        $firstResponse = $this->postJson('/api/exam/upload-recording', [
            'video' => UploadedFile::fake()->create('evidence-1.webm', 512, 'video/webm'),
            'reason' => 'tab_switch',
        ]);

        $secondResponse = $this->postJson('/api/exam/upload-recording', [
            'video' => UploadedFile::fake()->create('evidence-2.webm', 512, 'video/webm'),
            'reason' => 'tab_switch',
        ]);

        $firstResponse->assertOk();
        $secondResponse->assertStatus(429);
        $secondResponse->assertJsonPath('retry_after_seconds', 90);

        $this->assertDatabaseCount('proctoring_logs', 1);
        $this->assertDatabaseHas('proctoring_logs', [
            'event_type' => 'full_recording_evidence',
        ]);
    }

    public function test_prune_command_removes_file_and_clears_stale_media_path_from_log(): void
    {
        Storage::fake('public');
        config(['filesystems.proctoring_disk' => 'public']);

        $user = User::factory()->create(['role' => 'user']);
        $accessCode = $this->createAccessCode();
        $attempt = $this->createAttempt($user, $accessCode);

        Storage::disk('public')->put('proctoring/snapshots/old-proof.jpg', 'evidence');

        $log = ProctoringLog::create([
            'exam_attempt_id' => $attempt->id,
            'event_type' => 'tab_switch',
            'severity' => 'high',
            'details' => ['message' => 'Snapshot bukti'],
            'duration' => 0,
            'timestamp' => now()->subDays(40),
            'media_path' => 'proctoring/snapshots/old-proof.jpg',
            'media_type' => 'image',
        ]);

        $media = ProctoringMedia::create([
            'proctoring_log_id' => $log->id,
            'media_url' => 'proctoring/snapshots/old-proof.jpg',
            'media_type' => 'image',
        ]);

        $oldTimestamp = Carbon::now()->subDays(40);
        $media->forceFill([
            'created_at' => $oldTimestamp,
            'updated_at' => $oldTimestamp,
        ])->saveQuietly();

        Artisan::call('proctoring:prune', ['days' => 30]);

        Storage::disk('public')->assertMissing('proctoring/snapshots/old-proof.jpg');
        $this->assertDatabaseMissing('proctoring_media', ['id' => $media->id]);
        $this->assertDatabaseHas('proctoring_logs', [
            'id' => $log->id,
            'media_path' => null,
            'media_type' => null,
        ]);
    }

    private function createAccessCode(): AccessCode
    {
        return AccessCode::create([
            'code' => 'CODE-' . strtoupper(bin2hex(random_bytes(4))),
            'usage_limit' => 0,
            'usage_count' => 0,
            'duration' => 60,
            'start_at' => now()->subHour(),
            'expires_at' => now()->addHour(),
            'is_active' => true,
            'description' => 'Test code',
        ]);
    }

    private function createAttempt(User $user, AccessCode $accessCode): ExamAttempt
    {
        return ExamAttempt::create([
            'user_id' => $user->id,
            'access_code_id' => $accessCode->id,
            'session_token' => (string) \Illuminate\Support\Str::uuid(),
            'question_order' => [1, 2, 3],
            'started_at' => now()->subMinutes(10),
            'ends_at' => now()->addMinutes(50),
            'status' => 'in_progress',
            'device_type' => 'desktop',
            'score' => 0,
            'is_simulation' => false,
        ]);
    }
}
