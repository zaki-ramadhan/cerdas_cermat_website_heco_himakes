<?php

namespace App\Traits;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

trait HandlesTrash
{
    /**
     * Logika pemulihan data dengan proteksi duplikasi nilai unik.
     */
    public function restore($id)
    {
        try {
            $model = $this->model::onlyTrashed()->findOrFail($id);

            if (method_exists($this, 'checkUniqueConflict')) {
                $conflict = $this->checkUniqueConflict($model);
                if ($conflict) {
                    return $this->error($conflict, 422);
                }
            }

            $model->restore();
            if (method_exists($this, 'afterRestore')) {
                $this->afterRestore($model);
            }
            return $this->success(null, class_basename($this->model) . ' berhasil dipulihkan');
        } catch (\Exception $e) {
            Log::error("Restore Error: " . $e->getMessage());
            return $this->error('Gagal memulihkan data', 500, $e);
        }
    }

    /**
     * Logika pembersihan standar.
     */
    public function performCleanup(Request $request, $extraCases = null)
    {
        try {
            $type = $request->input('type');

            switch ($type) {
                case 'all_trash':
                    $trash = $this->model::onlyTrashed()->get();
                    foreach ($trash as $item) {
                        if (method_exists($this, 'beforeForceDelete')) {
                            $this->beforeForceDelete($item);
                        }
                        $item->forceDelete();
                    }
                    return $this->success(null, 'Tempat sampah berhasil dikosongkan');

                case 'restore_all':
                    $trash = $this->model::onlyTrashed()->get();
                    $successCount = 0;
                    $failCount = 0;

                    foreach ($trash as $item) {
                        $conflict = method_exists($this, 'checkUniqueConflict') ? $this->checkUniqueConflict($item) : false;
                        if (!$conflict) {
                            $item->restore();
                            if (method_exists($this, 'afterRestore')) {
                                $this->afterRestore($item);
                            }
                            $successCount++;
                        } else {
                            $failCount++;
                        }
                    }

                    $message = "Berhasil memulihkan {$successCount} data.";
                    if ($failCount > 0) $message .= " {$failCount} data gagal karena duplikasi nilai unik.";

                    return $this->success(null, $message);

                default:
                    if ($extraCases && is_callable($extraCases)) {
                        return $extraCases($type);
                    }
                    return $this->error('Kriteria pembersihan tidak valid', 422);
            }
        } catch (\Exception $e) {
            return $this->error('Gagal memproses pembersihan data', 500, $e);
        }
    }
}
