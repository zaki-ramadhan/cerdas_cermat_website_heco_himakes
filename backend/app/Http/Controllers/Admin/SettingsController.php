<?php

namespace App\Http\Controllers\Admin;

use App\Jobs\SendMaintenanceModeNotification;
use App\Jobs\SendParticipantNoticeBatchJob;
use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\ParticipantNoticeBuilder;
use Carbon\Carbon;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function index()
    {
        try {
            $settings = Setting::all();
            $data = [];
            foreach ($settings as $setting) {
                $data[$setting->key] = Setting::getValue($setting->key);
            }
            return $this->success($data);
        } catch (\Exception $e) {
            return $this->error('Gagal memuat pengaturan', 500, $e);
        }
    }

    public function update(Request $request)
    {
        try {
            $allowedKeys = ['is_maintenance_mode', 'is_exam_active', 'maintenance_duration', 'maintenance_countdown', 'exam_time_windows'];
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

            foreach ($input as $key => $value) {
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

            broadcast(new \App\Events\SystemMaintenanceToggled($data));

            return $this->success([
                'is_maintenance_mode' => (bool) $isMaint,
                'is_exam_active' => (bool) $isExam,
                'maintenance_duration' => $data['maintenance_duration'],
                'maintenance_countdown' => $countdown,
                'exam_time_windows' => is_array($windows) ? $windows : [],
                'maintenance_started_at' => $startedAt,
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
