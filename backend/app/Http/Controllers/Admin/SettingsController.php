<?php

namespace App\Http\Controllers\Admin;

use App\Jobs\SendMaintenanceModeNotification;
use App\Jobs\SendParticipantNoticeBatchJob;
use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\Setting;
use App\Support\ParticipantNoticeBuilder;
use App\Support\ViolationPenaltySettings;
use App\Services\ExamService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SettingsController extends Controller
{
    public function __construct(private readonly ExamService $examService)
    {
    }

    public function index()
    {
        try {
            $settings = Setting::all();
            $data = [];
            foreach ($settings as $setting) {
                $data[$setting->key] = Setting::getValue($setting->key);
            }
            $data['violation_penalties'] = ViolationPenaltySettings::stored();
            $data['violation_penalty_definitions'] = ViolationPenaltySettings::formDefinitions();
            return $this->success($data);
        } catch (\Exception $e) {
            return $this->error('Gagal memuat pengaturan', 500, $e);
        }
    }

    public function update(Request $request)
    {
        try {
            $allowedKeys = ['is_maintenance_mode', 'is_exam_active', 'maintenance_duration', 'maintenance_countdown', 'exam_time_windows', 'violation_penalties'];
            $input = $request->only($allowedKeys);
            $prevMaint = (bool) Setting::getValue('is_maintenance_mode', false);
            $prevStartedAt = Setting::getValue('maintenance_started_at', null);
            $prevWindows = Setting::getValue('exam_time_windows', []);
            $nextMaint = array_key_exists('is_maintenance_mode', $input)
                ? (bool) filter_var($input['is_maintenance_mode'], FILTER_VALIDATE_BOOLEAN)
                : $prevMaint;

            if ($nextMaint) {
                $input['is_exam_active'] = false;
            }

            if (array_key_exists('violation_penalties', $input)) {
                $normalizedPenalties = ViolationPenaltySettings::normalize($input['violation_penalties']);
                $storedPenalties = ViolationPenaltySettings::stored();

                if ($normalizedPenalties !== $storedPenalties && ExamAttempt::where('status', 'in_progress')->exists()) {
                    return $this->error('Penalti pelanggaran tidak dapat diubah saat masih ada sesi ujian aktif.', 422);
                }

                $input['violation_penalties'] = $normalizedPenalties;
            }

            $recalculatedAttempts = 0;

            foreach ($input as $key => $value) {
                if ($key === 'violation_penalties') {
                    ViolationPenaltySettings::set($value);
                    $recalculatedAttempts = $this->examService->recalculateCompletedAttemptScores($value);
                    continue;
                }

                Setting::autoSetValue($key, $value);
            }

            $isMaint = Setting::getValue('is_maintenance_mode', false);
            $isExam = Setting::getValue('is_exam_active', true);

            if ((bool) $isMaint && (bool) $isExam) {
                Setting::autoSetValue('is_exam_active', false);
                $isExam = false;
            }
            $countdown = (int) Setting::getValue('maintenance_countdown', 60);
            $windows = Setting::getValue('exam_time_windows', []);

            if (!$prevMaint && (bool) $isMaint) {
                Setting::autoSetValue('maintenance_started_at', now()->toISOString());
            }
            if ($prevMaint && !(bool) $isMaint) {
                Setting::autoSetValue('maintenance_started_at', null);
            }
            $startedAt = Setting::getValue('maintenance_started_at', null);

            $data = [
                'is_maintenance' => (bool) $isMaint,
                'is_exam_active' => (bool) $isExam,
                'maintenance_duration' => Setting::getValue('maintenance_duration', '15-30 Menit'),
                'maintenance_countdown' => $countdown,
                'maintenance_started_at' => $startedAt,
            ];

            if ($prevMaint !== (bool) $isMaint) {
                $notificationStartedAt = (bool) $isMaint ? $startedAt : $prevStartedAt;
                SendMaintenanceModeNotification::dispatch(
                    $this->buildMaintenanceMailData(
                        (bool) $isMaint,
                        $notificationStartedAt,
                        $data['maintenance_duration'],
                        $countdown
                    )
                );
            }

            $normalizedPrevWindows = $this->normalizeExamWindows($prevWindows);
            $normalizedNextWindows = $this->normalizeExamWindows($windows);

            if ($normalizedPrevWindows !== $normalizedNextWindows) {
                SendParticipantNoticeBatchJob::dispatch(
                    ParticipantNoticeBuilder::scheduleUpdated($normalizedNextWindows)
                );
            }

            try {
                broadcast(new \App\Events\SystemMaintenanceToggled($data));
            } catch (\Throwable $e) {
                Log::warning('System maintenance broadcast failed', [
                    'message' => $e->getMessage(),
                ]);
            }

            return $this->success([
                'is_maintenance_mode' => (bool) $isMaint,
                'is_exam_active' => (bool) $isExam,
                'maintenance_duration' => $data['maintenance_duration'],
                'maintenance_countdown' => $countdown,
                'exam_time_windows' => is_array($windows) ? $windows : [],
                'violation_penalties' => ViolationPenaltySettings::stored(),
                'violation_penalty_definitions' => ViolationPenaltySettings::formDefinitions(),
                'maintenance_started_at' => $startedAt,
                'recalculated_attempts' => $recalculatedAttempts,
            ], 'Pengaturan berhasil disimpan');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui pengaturan', 500, $e);
        }
    }

    private function buildMaintenanceMailData(bool $isMaintenance, ?string $startedAtRaw, string $maintenanceDuration, int $countdown): array
    {
        $startedAt = $startedAtRaw
            ? Carbon::parse($startedAtRaw)->timezone('Asia/Jakarta')
            : now('Asia/Jakarta');

        $endTime = $countdown > 0
            ? $startedAt->copy()->addSeconds($countdown)->translatedFormat('d F Y, H:i') . ' WIB'
            : 'Akan diinformasikan kembali setelah proses selesai';

        return [
            'is_maintenance' => $isMaintenance,
            'maintenance_duration' => $maintenanceDuration ?: 'Sesuai pembaruan panitia',
            'start_time' => $startedAt->translatedFormat('d F Y, H:i') . ' WIB',
            'end_time' => $endTime,
        ];
    }

    private function normalizeExamWindows($windows): array
    {
        if (!is_array($windows)) {
            return [];
        }

        return array_values(array_map(function ($window) {
            return [
                'label' => trim((string) ($window['label'] ?? '')),
                'start_at' => (string) ($window['start_at'] ?? ''),
                'end_at' => (string) ($window['end_at'] ?? ''),
            ];
        }, array_filter($windows, fn ($window) => is_array($window))));
    }
}
