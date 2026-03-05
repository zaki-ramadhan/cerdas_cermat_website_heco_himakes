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
            return $this->success(Setting::all()->pluck('value', 'key'));
        } catch (\Exception $e) {
            return $this->error('Gagal memuat pengaturan', 500, $e);
        }
    }

    public function update(Request $request)
    {
        try {
            foreach ($request->all() as $key => $value) {
                Setting::autoSetValue($key, $value);
            }

            // Real-time lock for participants
            if ($request->hasAny(['is_maintenance_mode', 'is_exam_active'])) {
                broadcast(new \App\Events\SystemMaintenanceToggled([
                    'is_maintenance' => (bool) Setting::getValue('is_maintenance_mode', false),
                    'is_exam_active' => (bool) Setting::getValue('is_exam_active', true)
                ]));
            }

            return $this->success(null, 'Pengaturan berhasil diperbarui');
        } catch (\Exception $e) {
            return $this->error('Gagal memperbarui pengaturan', 500, $e);
        }
    }
}
