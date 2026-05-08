<?php

namespace App\Jobs;

use App\Events\EmailProgressUpdated;
use App\Models\ExamAttempt;
use App\Services\ExamService;
use App\Support\ResultDeliveryStatus;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class GenerateSharedReportsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $timeout = 600;
    protected $lockKey;
    protected string $mode;

    public function __construct(?string $lockKey = null, string $mode = 'remaining')
    {
        $this->lockKey = $lockKey;
        $this->mode = $mode;
    }

    public function handle(ExamService $service): void
    {
        try {
            $this->updateProgress(2, 'Mengambil & mengolah data peringkat...');

            $processedData = $service->getLeaderboardData();

            if ($processedData->isEmpty()) {
                $this->updateProgress(100, 'Tidak ada data hasil ujian.');
                return;
            }

            $batchId = 'batch_' . time();
            $this->updateProgress(30, 'Menyiapkan dokumen hasil pribadi peserta...');
            $rankedLeaderboard = $processedData
                ->whereNotNull('rank')
                ->sortBy('rank')
                ->values();
            $topTenSnapshot = $rankedLeaderboard
                ->take(10)
                ->map(fn ($item) => $this->formatRankingRow($item))
                ->values()
                ->all();

            $deliverableItems = $processedData
                ->filter(function ($item) {
                    if ($this->mode === 'all') {
                        return true;
                    }

                    return in_array(
                        $item['result_delivery_status'] ?? ResultDeliveryStatus::PENDING,
                        ResultDeliveryStatus::retryable(),
                        true
                    );
                })
                ->map(function ($item) use ($topTenSnapshot) {
                    $item['top_ten_snapshot'] = $topTenSnapshot;
                    $item['participant_ranking_snapshot'] = $this->formatRankingRow($item);
                    return $item;
                })
                ->values();

            if ($deliverableItems->isEmpty()) {
                $this->updateProgress(100, $this->mode === 'all'
                    ? 'Belum ada hasil peserta selesai yang dapat dikirim ulang.'
                    : 'Semua hasil peserta sudah pernah dikirim.');
                return;
            }

            ExamAttempt::whereIn('id', $deliverableItems->pluck('id'))
                ->update([
                    'result_delivery_status' => ResultDeliveryStatus::QUEUED,
                    'result_delivery_error' => null,
                ]);

            $total = $deliverableItems->count();
            $progressKey = "email_progress_{$batchId}";
            Cache::put("{$progressKey}:processed", 0, now()->addHours(2));
            Cache::put("{$progressKey}:sent", 0, now()->addHours(2));
            Cache::put("{$progressKey}:failed", 0, now()->addHours(2));

            $this->updateProgress(
                0,
                $this->mode === 'all'
                    ? "Memulai kirim ulang {$total} email hasil..."
                    : "Memulai pengiriman {$total} email hasil...",
                $total,
                0,
                0
            );

            foreach ($deliverableItems as $item) {
                SendIndividualParticipantResultJob::dispatch($item, null, null, $progressKey, $total);
            }

        } catch (\Exception $e) {
            Log::error("GenerateSharedReportsJob Failed: " . $e->getMessage());
            $this->updateProgress(0, 'Terjadi kesalahan saat menyiapkan laporan.');
            throw $e;
        } finally {
            if ($this->lockKey) {
                Cache::forget($this->lockKey);
            }
        }
    }

    private function updateProgress($current, $message, $total = 100, $sent = 0, $failed = 0)
    {
        try {
            broadcast(new EmailProgressUpdated([
                'total' => $total,
                'current' => $current,
                'processed' => $current,
                'sent' => $sent,
                'failed' => $failed,
                'message' => $message,
                'type' => 'result',
            ]));
        } catch (\Throwable $e) {
            Log::warning('Shared reports progress broadcast failed', [
                'message' => $e->getMessage(),
            ]);
        }
    }

    private function formatRankingRow($item): array
    {
        return [
            'rank' => $item['rank'] ?: '-',
            'name' => $item['name'],
            'score' => $item['score'],
            'correct' => $item['correct'],
            'total' => $item['total'],
            'wrong' => $item['wrong'],
            'duration' => $item['duration'],
            'violations' => $item['violations'],
            'status' => match ($item['status']) {
                'submitted' => 'Selesai',
                'forced_submitted' => 'Selesai Otomatis',
                'cheated' => 'Diskualifikasi',
                default => $item['status'] ?? '-',
            },
        ];
    }
}
