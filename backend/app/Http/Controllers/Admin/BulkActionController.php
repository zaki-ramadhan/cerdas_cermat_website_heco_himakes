<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Question;
use App\Models\Category;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class BulkActionController extends Controller
{
    use \App\Traits\LogsActivity;

    public function bulkAction(Request $request)
    {
        try {
            $ids = $request->ids;
            $target = $request->target;
            $type = $request->type ?? 'delete';

            if (!is_array($ids) || empty($ids)) {
                return response()->json(['message' => 'Tidak ada data terpilih'], 422);
            }

            if ($target === 'participants' || $target === 'proctoring-summary') {
                $logTarget = 'User';
                if ($type === 'reset') {
                    DB::transaction(function () use ($ids) {
                        $attempts = ExamAttempt::whereIn('id', $ids)->get();
                        foreach ($attempts as $at) {
                            $at->answers()->delete();
                            $at->proctoringLogs()->delete();
                            $at->delete();
                        }
                    });
                    $this->logActivity('BULK_RESET', $logTarget, "Mereset data untuk " . count($ids) . " peserta.");
                } else {
                    User::whereIn('id', $ids)->where('role', 'user')->delete();
                    $this->logActivity('BULK_DELETE', $logTarget, "Menghapus massal " . count($ids) . " peserta.");
                }
            } elseif ($target === 'questions') {
                Question::whereIn('id', $ids)->delete();
                $this->logActivity('BULK_DELETE', 'Question', "Menghapus massal " . count($ids) . " soal.");
            } elseif ($target === 'categories') {
                Category::whereIn('id', $ids)->delete();
                $this->logActivity('BULK_DELETE', 'Category', "Menghapus massal " . count($ids) . " kategori.");
            } elseif ($target === 'violations') {
                ProctoringLog::whereIn('id', $ids)->delete();
                $this->logActivity('BULK_DELETE', 'ProctoringLog', "Menghapus massal " . count($ids) . " log pelanggaran.");
            }

            return response()->json(['message' => 'Aksi masal berhasil dijalankan']);
        } catch (\Exception $e) {
            Log::error('BulkAction Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menjalankan aksi masal'], 500);
        }
    }

    public function getAllIds(Request $request)
    {
        try {
            $target = $request->query('target');
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $categoryId = $request->query('category_id', 'all');

            $query = match ($target) {
                'participants' => User::where('role', 'user'),
                'questions'    => Question::query(),
                'categories'   => Category::query(),
                'results'      => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted']),
                'violations'   => ProctoringLog::query(),
                'proctoring-summary' => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'full_recording_evidence'])),
                default        => null
            };

            if (!$query) return response()->json([], 400);

            if ($target === 'participants') {
                if ($search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                    });
                }
                if ($status !== 'all') {
                    if ($status === 'idle') {
                        $query->whereDoesntHave('examAttempts');
                    } elseif ($status === 'violation') {
                        $query->whereHas('examAttempts', function ($q) {
                            $q->whereHas('proctoringLogs', function ($sq) {
                                $sq->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return', 'full_recording_evidence']);
                            });
                        });
                    } else {
                        $query->whereHas('examAttempts', function ($q) use ($status) {
                            $q->where('status', $status);
                        });
                    }
                }
            }

            if ($target === 'questions') {
                if ($search) $query->where('question_text', 'like', "%{$search}%");
                if ($categoryId && $categoryId !== 'all') $query->where('category_id', $categoryId);
            }

            if ($target === 'categories') {
                if ($search) $query->where('name', 'like', "%{$search}%");
            }

            if ($target === 'results') {
                if ($search) $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%"));
            }

            if ($target === 'violations') {
                if ($search) $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%"));
                if ($status !== 'all') $query->where('event_type', $status);
            }

            if ($target === 'proctoring-summary') {
                if ($search) $query->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            }

            return response()->json($query->pluck('id'));
        } catch (\Exception $e) {
            Log::error('GetAllIds Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }
}
