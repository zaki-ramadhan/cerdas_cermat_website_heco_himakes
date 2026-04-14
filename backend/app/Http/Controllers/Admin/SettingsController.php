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

            if (isset($input['is_maintenance_mode']) && filter_var($input['is_maintenance_mode'], FILTER_VALIDATE_BOOLEAN)) {
                $input['is_exam_active'] = false;
            }

            foreach ($input as $key => $value) {
                Setting::autoSetValue($key, $value);
            }

            $isMaint = Setting::getValue('is_maintenance_mode', false);
            $isExam = Setting::getValue('is_exam_active', true);

            $data = [
                'is_maintenance' => (bool) $isMaint,
                'is_exam_active' => (bool) $isExam,
                'maintenance_duration' => Setting::getValue('maintenance_duration', '15-30 Menit')
            ];

            broadcast(new \App\Events\SystemMaintenanceToggled($data));

            return $this->success([
                'is_maintenance_mode' => (bool) $isMaint,
                'is_exam_active' => (bool) $isExam,
                'maintenance_duration' => $data['maintenance_duration'],
                'maintenance_countdown' => (int) Setting::getValue('maintenance_countdown', 60)
            ], 'Pengaturan berhasil disimpan');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui pengaturan', 500, $e);
        }
    }
}
