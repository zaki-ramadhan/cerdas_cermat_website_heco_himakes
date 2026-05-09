<?php

namespace App\Traits;

use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

trait HandlesTrash
{
    protected function performWithoutActivityLogs(callable $callback)
    {
        $modelClass = $this->model ?? null;

        if ($modelClass && method_exists($modelClass, 'withoutActivityLogs')) {
            return $modelClass::withoutActivityLogs($callback);
        }

        return $callback();
    }

    protected function bulkActivityTargetLabel(): string
    {
        return match (class_basename($this->model)) {
            'User' => method_exists($this, 'bulkActivityUserTargetLabel')
                ? $this->bulkActivityUserTargetLabel()
                : 'data pengguna',
            'Question' => 'soal',
            'Category' => 'kategori',
            'AccessCode' => 'kode akses',
            'ExamAttempt' => 'data ujian',
            default => strtolower(class_basename($this->model)),
        };
    }

    protected function createBulkActivityLog(string $action, string $target, string $summary): void
    {
        if (!Auth::check() || !in_array(Auth::user()?->role, ['admin', 'super_admin'], true)) {
            return;
        }

        ActivityLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'target' => $target,
            'details' => json_encode(['summary' => $summary]),
            'ip_address' => request()->ip(),
        ]);
    }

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
                    $count = $trash->count();

                    if ($count === 0) {
                        return $this->success(['processed_count' => 0], 'Tempat sampah sudah kosong');
                    }

                    $this->performWithoutActivityLogs(function () use ($trash) {
                        foreach ($trash as $item) {
                            if (method_exists($this, 'beforeForceDelete')) {
                                $this->beforeForceDelete($item);
                            }
                            $item->forceDelete();
                        }
                    });

                    $this->createBulkActivityLog(
                        'DELETE',
                        class_basename($this->model),
                        "Menghapus permanen {$count} {$this->bulkActivityTargetLabel()} dari tempat sampah."
                    );

                    return $this->success(null, 'Tempat sampah berhasil dikosongkan');

                case 'restore_all':
                    $trash = $this->model::onlyTrashed()->get();
                    $successCount = 0;
                    $failCount = 0;

                    $this->performWithoutActivityLogs(function () use ($trash, &$successCount, &$failCount) {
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
                    });

                    if ($successCount > 0 || $failCount > 0) {
                        $summary = "Memulihkan {$successCount} {$this->bulkActivityTargetLabel()} dari tempat sampah.";
                        if ($failCount > 0) {
                            $summary .= " {$failCount} data gagal karena konflik.";
                        }

                        $this->createBulkActivityLog(
                            'RESTORE',
                            class_basename($this->model),
                            $summary
                        );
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
