<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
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
            $nextMaint = array_key_exists('is_maintenance_mode', $input)
                ? (bool) filter_var($input['is_maintenance_mode'], FILTER_VALIDATE_BOOLEAN)
                : $prevMaint;

            // Safety invariant: maintenance and exam access must never be active together.
            // If maintenance is (or will be) enabled, force exam access to OFF even if the client only sends is_exam_active.
            if ($nextMaint) {
                $input['is_exam_active'] = false;
            }

            foreach ($input as $key => $value) {
                Setting::autoSetValue($key, $value);
            }

            $isMaint = Setting::getValue('is_maintenance_mode', false);
            $isExam = Setting::getValue('is_exam_active', true);

            // Double-enforce in DB to avoid inconsistent states from partial payloads.
            if ((bool) $isMaint && (bool) $isExam) {
                Setting::autoSetValue('is_exam_active', false);
                $isExam = false;
            }
            $countdown = (int) Setting::getValue('maintenance_countdown', 60);
            $windows = Setting::getValue('exam_time_windows', []);

            // Track maintenance start for countdown/grace period (no schema change required).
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
}
