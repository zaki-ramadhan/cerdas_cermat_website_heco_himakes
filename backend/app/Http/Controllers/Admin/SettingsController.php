<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SettingsController extends Controller
{
    public function index()
    {
        try {
            return response()->json(Setting::all()->pluck('value', 'key'));
        } catch (\Exception $e) {
            Log::error('Get Settings Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat pengaturan'], 500);
        }
    }

    public function update(Request $request)
    {
        try {
            foreach ($request->all() as $key => $value) {
                Setting::setValue($key, $value);
            }

            // Real-time lock for participants
            if ($request->has('is_maintenance_mode') || $request->has('is_exam_active')) {
                $isMaintenance = (bool) Setting::getValue('is_maintenance_mode', false);
                $isExamActive = (bool) Setting::getValue('is_exam_active', true);
                
                broadcast(new \App\Events\SystemMaintenanceToggled([
                    'is_maintenance' => $isMaintenance,
                    'is_exam_active' => $isExamActive
                ]));
            }

            return response()->json(['message' => 'Pengaturan berhasil diperbarui']);
        } catch (\Exception $e) {
            Log::error('Update Settings Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memperbarui pengaturan'], 500);
        }
    }
}
