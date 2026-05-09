<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendParticipantNoticeJob;
use App\Models\User;
use App\Models\Question;
use App\Models\Category;
use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Models\AccessCode;
use App\Support\ParticipantNoticeBuilder;
use App\Support\ProctoringEventCatalog;
use App\Traits\LogsActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class BulkActionController extends Controller
{
    use LogsActivity;

    private function targetLabel(string $target): string
    {
        return match ($target) {
            'participants' => 'peserta',
            'admins' => 'admin',
            'questions' => 'soal',
            'categories' => 'kategori',
            'access-codes' => 'kode akses',
            'results' => 'hasil ujian',
            'violations', 'proctoring-summary' => 'data pelanggaran',
            default => 'data',
        };
    }

    private function writeBulkActivitySummary(string $type, string $target, int $successCount, int $failedCount = 0, bool $force = false): void
    {
        if ($successCount === 0 && $failedCount === 0) {
            return;
        }

        $targetLabel = $this->targetLabel($target);

        $summary = match ($type) {
            'restore' => "Memulihkan {$successCount} {$targetLabel} dari tempat sampah.",
            'reset' => "Mereset {$successCount} {$targetLabel}.",
            default => $force
                ? "Menghapus permanen {$successCount} {$targetLabel}."
                : "Memindahkan {$successCount} {$targetLabel} ke tempat sampah.",
        };

        if ($failedCount > 0) {
            $summary .= " {$failedCount} data gagal diproses.";
        }

        $this->logActivity(
            strtoupper($type),
            'BulkAction',
            [
                'summary' => $summary,
                'target' => $target,
                'count' => $successCount,
                'failed_count' => $failedCount,
                'force' => $force,
            ]
        );
    }

    private function purgeParticipant(User $participant, bool $force = false): void
    {
        $participant->tokens()->delete();

        if ($force) {
            $participant->examAttempts()->withTrashed()->forceDelete();
            $participant->forceDelete();
            return;
        }

        $participant->examAttempts()->delete();
        $participant->delete();
    }

    private function purgeCategoryQuestions(Category $category): void
    {
        $category->questions()
            ->withTrashed()
            ->get()
            ->each(function ($question) {
                $question->options()->delete();
                $question->forceDelete();
            });
    }

    private function purgeAttempt(ExamAttempt $attempt, bool $force = false): void
    {
        if ($force) {
            $attempt->answers()->delete();
            $attempt->proctoringLogs()->delete();
            $attempt->forceDelete();
            return;
        }

        $attempt->delete();
    }

    private function getRestoreConflict(string $target, $item): ?string
    {
        return match ($target) {
            'participants', 'admins' => User::where('email', $item->email)
                ->whereNull('deleted_at')
                ->where('id', '!=', $item->id)
                ->exists()
                    ? "Email '{$item->email}' sudah digunakan oleh akun aktif lain."
                    : null,
            'categories' => Category::where('name', $item->name)
                ->whereNull('deleted_at')
                ->where('id', '!=', $item->id)
                ->exists()
                    ? "Kategori '{$item->name}' sudah ada di daftar aktif."
                    : null,
            'access-codes' => AccessCode::where('code', $item->code)
                ->whereNull('deleted_at')
                ->where('id', '!=', $item->id)
                ->exists()
                    ? "Kode akses '{$item->code}' sudah ada di daftar aktif."
                    : null,
            'questions' => Category::onlyTrashed()->where('id', $item->category_id)->exists()
                    ? 'Kategori soal ini masih berada di tempat sampah.'
                    : null,
            default => null,
        };
    }

    private function getItemLabel($item): string
    {
        return (string) (
            $item->name
            ?? $item->code
            ?? $item->question_text
            ?? $item->email
            ?? ('#' . $item->id)
        );
    }

    public function bulkAction(Request $request)
    {
        try {
            $ids = $request->ids;
            $target = $request->target;
            $type = $request->type ?? 'delete';
            $force = $request->query('force') === 'true';

            if (!is_array($ids) || empty($ids)) {
                return $this->error('Tidak ada data terpilih', 422);
            }

            $query = match ($target) {
                'participants' => User::withTrashed()->where('role', 'user'),
                'admins'       => User::withTrashed()->where('role', 'admin'),
                'questions'    => Question::withTrashed(),
                'categories'   => Category::withTrashed(),
                'access-codes' => AccessCode::withTrashed(),
                'results'      => ExamAttempt::withTrashed(),
                'violations', 'proctoring-summary' => ExamAttempt::withTrashed(),
                default        => null
            };

            if (!$query) return $this->error('Target tidak valid', 400);

            $result = [
                'success' => 0,
                'failed' => 0,
                'failed_items' => [],
            ];

            User::withoutActivityLogs(function () use ($query, $ids, $type, $force, $target, &$result) {
                DB::transaction(function () use ($query, $ids, $type, $force, $target, &$result) {
                    $items = $query->whereIn('id', $ids)->get();

                    if ($type === 'restore') {
                        $items = $items->sortBy(fn ($item) => ($item->deleted_at?->timestamp ?? 0) . '-' . $item->id)->values();
                    }

                    foreach ($items as $item) {
                        if ($type === 'delete') {
                            if ($target === 'participants' && !$force && $item instanceof User) {
                                $this->purgeParticipant($item);
                                \App\Jobs\NotifyAndDeleteParticipantJob::dispatch(
                                    $item->id,
                                    $item->name,
                                    $item->email,
                                    auth()->id(),
                                    null,
                                    null,
                                    false
                                );
                                $result['success']++;
                                continue;
                            }

                            if ($target === 'categories' && !$force) {
                                $item->questions()->whereNull('deleted_at')->delete();
                            }

                            if ($force && $target === 'participants' && $item instanceof User) {
                                $this->purgeParticipant($item, true);
                                $result['success']++;
                                continue;
                            }

                            if ($target === 'categories' && $force && $item instanceof Category) {
                                $this->purgeCategoryQuestions($item);
                            }

                            if (in_array($target, ['results', 'violations', 'proctoring-summary'], true) && $item instanceof ExamAttempt) {
                                $this->purgeAttempt($item, $force);
                                $result['success']++;
                                continue;
                            }

                            $force ? $item->forceDelete() : $item->delete();
                            $result['success']++;
                        } elseif ($type === 'restore') {
                            $conflict = $this->getRestoreConflict($target, $item);

                            if ($conflict) {
                                $result['failed']++;
                                $result['failed_items'][] = [
                                    'id' => $item->id,
                                    'label' => $this->getItemLabel($item),
                                    'reason' => $conflict,
                                ];
                                continue;
                            }

                            try {
                                $item->restore();
                                if ($target === 'categories' && $item instanceof Category) {
                                    $item->questions()->onlyTrashed()->restore();
                                }
                                if ($target === 'participants' && $item instanceof User && $item->role === 'user' && !empty($item->email)) {
                                    SendParticipantNoticeJob::dispatch(
                                        $item->email,
                                        ParticipantNoticeBuilder::accountRestored($item)
                                    );
                                }
                                $result['success']++;
                            } catch (\Throwable $e) {
                                $result['failed']++;
                                $result['failed_items'][] = [
                                    'id' => $item->id,
                                    'label' => $this->getItemLabel($item),
                                    'reason' => 'Gagal dipulihkan karena bentrok data atau error database.',
                                ];
                            }
                        } elseif ($type === 'reset' && $item instanceof ExamAttempt) {
                            $item->answers()->delete();
                            $item->proctoringLogs()->delete();
                            $item->delete();
                            $result['success']++;
                        }
                    }
                });
            });

            $this->writeBulkActivitySummary($type, $target, $result['success'], $result['failed'], $force);

            if ($type === 'restore') {
                $message = "Berhasil memulihkan {$result['success']} data.";
                if ($result['failed'] > 0) {
                    $message .= " {$result['failed']} data gagal dipulihkan karena konflik atau bentrok nilai unik.";
                }

                return $this->success([
                    'restored_count' => $result['success'],
                    'failed_count' => $result['failed'],
                    'failed_items' => $result['failed_items'],
                ], $message);
            }

            return $this->success([
                'processed_count' => $result['success'],
            ], 'Aksi masal berhasil dijalankan');
        } catch (\Exception $e) {
            Log::error('BulkAction Error: ' . $e->getMessage());
            return $this->error('Gagal menjalankan aksi masal', 500);
        }
    }

    public function getAllIds(Request $request)
    {
        try {
            $target = $request->query('target');
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $categoryId = $request->query('category_id', 'all');
            $accessCodeId = $request->query('access_code_id', 'all');
            $trash = $request->query('trash') === 'true';

            $baseQuery = match ($target) {
                'participants' => User::where('role', 'user'),
                'admins'       => User::where('role', 'admin'),
                'questions'    => Question::query(),
                'categories'   => Category::query(),
                'results'      => ExamAttempt::whereIn('status', ProctoringEventCatalog::completedAttemptStatuses()),
                'violations', 'proctoring-summary' => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn(
                    'event_type',
                    ProctoringEventCatalog::excludedFromViolationCount()
                )),
                default        => null
            };

            if (!$baseQuery) return response()->json([], 400);

            $query = $trash && method_exists($baseQuery->getModel(), 'onlyTrashed')
                ? $baseQuery->onlyTrashed()
                : $baseQuery;

            if ($target === 'participants' || $target === 'admins') {
                if ($search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                    });
                }
            }

            if ($target === 'results') {
                if ($search) {
                    $query->whereHas('user', fn($q) => $q
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%"));
                }

                if ($status !== 'all' && in_array($status, ProctoringEventCatalog::completedAttemptStatuses(), true)) {
                    $query->where('status', $status);
                }

                $violationStatus = $request->query('violation_status', 'all');
                if ($violationStatus === 'has_violation') {
                    $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn(
                        'event_type',
                        ProctoringEventCatalog::excludedFromViolationCount()
                    ));
                } elseif ($violationStatus === 'no_violation') {
                    $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn(
                        'event_type',
                        ProctoringEventCatalog::excludedFromViolationCount()
                    ));
                }
            }

            if (in_array($target, ['violations', 'proctoring-summary'], true)) {
                if ($search) {
                    $query->whereHas('user', fn($q) => $q
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%"));
                }

                if ($status === 'in_progress') {
                    $query->where('status', 'in_progress');
                } elseif ($status === 'finished') {
                    $query->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses());
                } elseif (in_array($status, ['cheated', 'violation'], true)) {
                    $query->where('status', 'cheated');
                }
            }

            if ($target === 'questions') {
                if ($search) $query->where('question_text', 'like', "%{$search}%");
                if ($categoryId && $categoryId !== 'all') $query->where('category_id', $categoryId);
            }

            if ($target === 'categories') {
                if ($search) $query->where('name', 'like', "%{$search}%");
            }

            if ($accessCodeId !== 'all' && $accessCodeId !== null && $accessCodeId !== '') {
                if (in_array($target, ['results', 'proctoring-summary', 'violations'], true)) {
                    $query->where('access_code_id', $accessCodeId);
                }
            }

            return response()->json($query->pluck('id'));
        } catch (\Exception $e) {
            Log::error('GetAllIds Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat ID'], 500);
        }
    }
}
