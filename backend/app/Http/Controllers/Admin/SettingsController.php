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
            return response()->json(['message' => 'Pengaturan berhasil diperbarui']);
        } catch (\Exception $e) {
            Log::error('Update Settings Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memperbarui pengaturan'], 500);
        }
    }
}
