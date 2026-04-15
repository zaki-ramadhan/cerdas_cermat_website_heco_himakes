<?php

namespace App\Jobs;

use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Events\EmailProgressUpdated;
use App\Jobs\SendIndividualParticipantResultJob;
use App\Services\ExamService;
use App\Support\ResultDeliveryStatus;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Illuminate\Support\Facades\Log;

class GenerateSharedReportsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $timeout = 600;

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
            $pdfPath = "temp_reports/{$batchId}_transparency.pdf";
            $excelPath = "temp_reports/{$batchId}_summary.xlsx";

            if (!Storage::disk('public')->exists('temp_reports')) {
                Storage::disk('public')->makeDirectory('temp_reports');
            }

            $this->updateProgress(30, 'Menyusun Laporan PDF Transparansi...', $total);
            $pdf = Pdf::loadView('reports.transparency_report', [
                'top_attempts' => $processedData->whereNotNull('rank')->sortBy('rank')->take(10),
                'all_attempts' => $processedData->sortBy('name')
            ]);
            Storage::disk('public')->put($pdfPath, $pdf->output());

            $this->updateProgress(60, 'Menyusun Rekapitulasi Excel...');
            $excelContent = $this->generateExcel($processedData);
            Storage::disk('public')->put($excelPath, $excelContent);

            $deliverableItems = $processedData
                ->filter(fn($item) => in_array(
                    $item['result_delivery_status'] ?? ResultDeliveryStatus::PENDING,
                    ResultDeliveryStatus::retryable(),
                    true
                ))
                ->values();

            if ($deliverableItems->isEmpty()) {
                Storage::disk('public')->delete([$pdfPath, $excelPath]);
                $this->updateProgress(100, 'Semua hasil peserta sudah pernah dikirim.');
                return;
            }

            ExamAttempt::whereIn('id', $deliverableItems->pluck('id'))
                ->update([
                    'result_delivery_status' => ResultDeliveryStatus::QUEUED,
                    'result_delivery_error' => null,
                ]);

            $total = $deliverableItems->count();
            $progressKey = "email_progress_{$batchId}";
            Cache::put($progressKey, 0, now()->addHours(2));

            $this->updateProgress(0, "Memulai pengiriman $total email...", $total);

            foreach ($deliverableItems as $item) {
                SendIndividualParticipantResultJob::dispatch($item, null, null, $pdfPath, $excelPath, $progressKey, $total);
            }

        } catch (\Exception $e) {
            Log::error("GenerateSharedReportsJob Failed: " . $e->getMessage());
            $this->updateProgress(0, 'Terjadi kesalahan saat menyiapkan laporan.');
            throw $e;
        }
    }

    private function generateExcel($data)
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Summary');

        $headers = ['Nama', 'Email', 'Skor', 'Benar', 'Salah', 'Durasi', 'Pelanggaran', 'Status'];
        $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        foreach ($headers as $i => $h) {
            $sheet->setCellValue($cols[$i] . '1', $h);
        }

        $row = 2;
        foreach ($data as $p) {
            $sheet->setCellValue('A'.$row, $p['name']);
            $sheet->setCellValue('B'.$row, $p['email']);
            $sheet->setCellValue('C'.$row, $p['score']);
            $sheet->setCellValue('D'.$row, $p['correct']);
            $sheet->setCellValue('E'.$row, $p['wrong']);
            $sheet->setCellValue('F'.$row, $p['duration']);
            $sheet->setCellValue('G'.$row, $p['violations']);
            $sheet->setCellValue('H'.$row, $p['status']);
            $row++;
        }

        $writer = new Xlsx($spreadsheet);
        ob_start();
        $writer->save('php://output');
        return ob_get_clean();
    }

    private function updateProgress($current, $message, $total = 100)
    {
        broadcast(new EmailProgressUpdated([
            'total' => $total,
            'current' => $current,
            'message' => $message,
            'type' => 'result'
        ]));
    }
}
