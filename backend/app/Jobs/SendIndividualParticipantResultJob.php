<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use App\Models\ExamAttempt;
use App\Support\ParticipantEmailEligibility;
use App\Support\ResultDeliveryStatus;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Color;

class SendIndividualParticipantResultJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $item;
    protected $certContent;
    protected $rankingSpreadsheetContent;
    protected $progressKey;
    protected $total;

    public $tries = 3;
    public $backoff = [60, 300, 900];

    public function __construct($item, $certContent, $personalResultContent, $progressKey = null, $total = null)
    {
        $this->item = $item;
        $this->certContent = $certContent;
        $this->progressKey = $progressKey;
        $this->total = $total;
    }

    public function handle(): void
    {
        $attempt = ExamAttempt::find($this->item['id']);
        $assessment = ParticipantEmailEligibility::assess($this->item['email'] ?? null, true);

        if (!$assessment['deliverable']) {
            if ($attempt) {
                $attempt->update([
                    'result_delivery_status' => ResultDeliveryStatus::FAILED,
                    'result_delivery_error' => $assessment['reason'],
                ]);
            }

            Log::warning('Skipping result email because participant email is not deliverable.', [
                'attempt_id' => $this->item['id'] ?? null,
                'email' => $this->item['email'] ?? null,
                'reason' => $assessment['reason'],
            ]);
            $this->updateProgress(false);
            return;
        }

        try {
            if ($this->item['status'] !== 'cheated' && !$this->certContent && view()->exists('reports.certificate')) {
                $this->certContent = Pdf::loadView('reports.certificate', ['data' => $this->item])
                    ->setPaper('a4', 'landscape')
                    ->output();
            }

            if (!$this->rankingSpreadsheetContent) {
                $this->rankingSpreadsheetContent = $this->buildRankingSpreadsheet();
            }
        } catch (\Exception $e) {
            Log::error("Document Gen Failed for {$this->item['email']}: " . $e->getMessage());
        }

        Mail::to($this->item['email'])->send(new ExamResultMail(
            $this->item,
            $this->certContent,
            $this->rankingSpreadsheetContent
        ));

        if ($attempt) {
            $attempt->update([
                'result_delivery_status' => ResultDeliveryStatus::SENT,
                'result_sent_at' => now(),
                'result_delivery_error' => null,
            ]);
        }

        $this->updateProgress(true);
    }

    private function updateProgress(bool $wasSent = false): void
    {
        if (!$this->progressKey || !$this->total) {
            return;
        }

        $processedKey = "{$this->progressKey}:processed";
        $sentKey = "{$this->progressKey}:sent";
        $failedKey = "{$this->progressKey}:failed";

        $current = Cache::increment($processedKey);
        $wasSent ? Cache::increment($sentKey) : Cache::increment($failedKey);

        $sent = (int) Cache::get($sentKey, 0);
        $failed = (int) Cache::get($failedKey, 0);
        $isFinished = $current >= $this->total;
        $message = $isFinished
            ? ($failed > 0
                ? "Batch email hasil selesai diproses: {$sent} diteruskan ke server email, {$failed} gagal."
                : "Batch email hasil selesai diproses. {$sent} email diteruskan ke server email.")
            : "Memproses email hasil... ({$current}/{$this->total})";

        try {
            broadcast(new \App\Events\EmailProgressUpdated([
                'total' => $this->total,
                'current' => $current,
                'processed' => $current,
                'sent' => $sent,
                'failed' => $failed,
                'is_finished' => $isFinished,
                'message' => $message,
                'type' => 'result',
            ]));
        } catch (\Throwable $e) {
            Log::warning('Individual result progress broadcast failed', [
                'message' => $e->getMessage(),
                'attempt_id' => $this->item['id'] ?? null,
            ]);
        }

        if ($isFinished) {
            Cache::forget($processedKey);
            Cache::forget($sentKey);
            Cache::forget($failedKey);
        }
    }

    private function buildRankingSpreadsheet(): ?string
    {
        $topTen = collect($this->item['top_ten_snapshot'] ?? [])->values();
        $participantRow = $this->item['participant_ranking_snapshot'] ?? null;

        if ($topTen->isEmpty() && !$participantRow) {
            return null;
        }

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Ringkasan Peringkat');

        $sheet->setCellValue('A1', 'Ringkasan Peringkat Peserta');
        $sheet->mergeCells('A1:I1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14);
        $sheet->getStyle('A1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

        $sheet->setCellValue('A3', 'Peserta');
        $sheet->setCellValue('B3', $this->item['name']);
        $sheet->setCellValue('D3', 'Peringkat');
        $sheet->setCellValue('E3', $participantRow['rank'] ?? '-');
        $sheet->setCellValue('G3', 'Skor');
        $sheet->setCellValue('H3', $participantRow['score'] ?? $this->item['score']);

        $sheet->setCellValue('A5', 'Top 10 Nilai');
        $sheet->mergeCells('A5:I5');
        $sheet->getStyle('A5')->getFont()->setBold(true);

        $headers = ['Peringkat', 'Nama', 'Skor', 'Benar', 'Total Soal', 'Salah', 'Durasi (menit)', 'Pelanggaran', 'Status'];
        $headerRow = 6;
        foreach ($headers as $index => $header) {
            $cell = chr(65 + $index) . $headerRow;
            $sheet->setCellValue($cell, $header);
            $sheet->getStyle($cell)->getFont()->setBold(true)->getColor()->setARGB(Color::COLOR_WHITE);
            $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('2563EB');
            $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        }

        $row = 7;
        foreach ($topTen as $entry) {
            $sheet->fromArray([
                $entry['rank'],
                $entry['name'],
                $entry['score'],
                $entry['correct'],
                $entry['total'],
                $entry['wrong'],
                $entry['duration'],
                $entry['violations'],
                $entry['status'],
            ], null, "A{$row}");

            if (($entry['name'] ?? null) === $this->item['name'] && ($entry['rank'] ?? null) === ($participantRow['rank'] ?? null)) {
                $sheet->getStyle("A{$row}:I{$row}")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('DBEAFE');
            }

            $row++;
        }

        if (($participantRow['rank'] ?? null) && (int) $participantRow['rank'] > 10) {
            $row += 1;
            $sheet->setCellValue("A{$row}", 'Posisi Anda di Luar Top 10');
            $sheet->mergeCells("A{$row}:I{$row}");
            $sheet->getStyle("A{$row}")->getFont()->setBold(true);
            $row++;

            $sheet->fromArray([
                $participantRow['rank'],
                $participantRow['name'],
                $participantRow['score'],
                $participantRow['correct'],
                $participantRow['total'],
                $participantRow['wrong'],
                $participantRow['duration'],
                $participantRow['violations'],
                $participantRow['status'],
            ], null, "A{$row}");
            $sheet->getStyle("A{$row}:I{$row}")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FEF3C7');
        } elseif (($participantRow['rank'] ?? null) === '-' || ($this->item['status'] ?? null) === 'cheated') {
            $row += 1;
            $sheet->setCellValue("A{$row}", 'Catatan Peserta');
            $sheet->mergeCells("A{$row}:I{$row}");
            $sheet->getStyle("A{$row}")->getFont()->setBold(true);
            $row++;
            $sheet->setCellValue("A{$row}", $this->item['status'] === 'cheated'
                ? 'Peserta berstatus diskualifikasi sehingga tidak masuk peringkat Top 10.'
                : 'Peserta belum masuk ke jajaran Top 10 pada hasil akhir saat ini.');
            $sheet->mergeCells("A{$row}:I{$row}");
        }

        foreach (range('A', 'I') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        $writer = new Xlsx($spreadsheet);
        ob_start();
        $writer->save('php://output');
        return ob_get_clean() ?: null;
    }
    public function failed(Throwable $e): void
    {
        $attempt = ExamAttempt::find($this->item['id'] ?? null);

        if ($attempt) {
            $attempt->update([
                'result_delivery_status' => ResultDeliveryStatus::FAILED,
                'result_delivery_error' => mb_substr($e->getMessage(), 0, 1000),
            ]);
        }

        Log::error("Failed to send result email to {$this->item['email']}: " . $e->getMessage());
        $this->updateProgress(false);
    }
}
