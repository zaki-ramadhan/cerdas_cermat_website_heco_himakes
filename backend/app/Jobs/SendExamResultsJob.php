<?php

namespace App\Jobs;

use App\Models\ExamAttempt;
use App\Models\ProctoringLog;
use App\Mail\ExamResultMail;
use App\Jobs\SendIndividualParticipantResultJob;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class SendExamResultsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        //
    }

    public function handle(): void
    {
        $attemptsBase = ExamAttempt::with(['user', 'answers'])
            ->whereIn('status', ['submitted', 'forced_submitted', 'cheated'])
            ->get();

        if ($attemptsBase->isEmpty()) {
            return;
        }

        // 1. Map Data & Hitung Pelanggaran
        $mappedData = $attemptsBase->map(function($attempt) {
            $emailParts = explode('@', $attempt->user->email);
            $maskedEmail = substr($emailParts[0], 0, 2) . '***@' . $emailParts[1];
            
            $correct = $attempt->answers->where('is_correct', true)->count();
            $totalAnswered = $attempt->answers->count();
            $wrong = $totalAnswered - $correct;

            $duration = $attempt->started_at && $attempt->submitted_at 
                ? round($attempt->started_at->diffInSeconds($attempt->submitted_at) / 60, 1)
                : 0;

            $violationCount = ProctoringLog::where('exam_attempt_id', $attempt->id)
                ->where('event_type', '!=', 'periodic_snapshot')
                ->count();

            return [
                'name' => $attempt->user->name,
                'email' => $attempt->user->email,
                'email_masked' => $maskedEmail,
                'score' => $attempt->score,
                'correct' => $correct,
                'wrong' => $wrong,
                'start' => $attempt->started_at->format('H:i:s'),
                'end' => $attempt->submitted_at->format('H:i:s'),
                'duration' => $duration,
                'violations' => $violationCount,
                'status' => $attempt->status,
                'user_id' => $attempt->user->id,
                'date_cert' => $attempt->submitted_at->format('d F Y'),
                'submitted_at_raw' => $attempt->submitted_at // Simpan data mentah untuk sorting
            ];
        });

        // 2. Hitung Ranking (Hanya untuk yang tidak diskualifikasi)
        $rankedData = $mappedData->where('status', '!=', 'cheated')
            ->sort(function($a, $b) {
                // Kriteria 1: Skor (Desc)
                if ($a['score'] !== $b['score']) {
                    return $b['score'] <=> $a['score'];
                }
                // Kriteria 2 (Tie-breaker): Waktu Selesai (Asc - Lebih awal lebih baik)
                return $a['submitted_at_raw'] <=> $b['submitted_at_raw'];
            })
            ->values();

        $processedData = $mappedData->map(function($item) use ($rankedData) {
            // Cari rank jika tidak diskualifikasi
            $rank = null;
            if ($item['status'] !== 'cheated') {
                $rank = $rankedData->search(fn($r) => $r['user_id'] === $item['user_id']) + 1;
            }

            // Tentukan Kategori Pesan
            $category = 'regular';
            if ($item['status'] === 'cheated') {
                $category = 'disqualified';
            } elseif ($item['violations'] > 0) {
                $category = 'warning';
            } elseif ($rank <= 10 && $item['violations'] === 0) {
                $category = 'top_performer';
            } else {
                $category = 'honest_participant';
            }

            $item['rank'] = $rank;
            $item['category_type'] = $category;
            return $item;
        });

        $allSortedAbjad = $processedData->sortBy('name')->values()->toArray();
        $top10SortedScore = $processedData->where('violations', 0)->where('status', '!=', 'cheated')->sortByDesc('score')->take(10)->values()->toArray();

        // 3. Generate PDF & Excel (Dibuat SATU KALI saja untuk efisiensi CPU)
        try {
            $transReportPdf = Pdf::loadView('reports.transparency_report', [
                'top_attempts' => $top10SortedScore,
                'all_attempts' => $allSortedAbjad
            ]);
            $pdfContent = $transReportPdf->output();
            
            // Simpan ke storage sementara untuk dibaca oleh Job anak
            $timestamp = time();
            $pdfPath = "reports/transparency_{$timestamp}.pdf";
            $excelPath = "reports/recap_{$timestamp}.xlsx";
            
            \Illuminate\Support\Facades\Storage::put($pdfPath, $pdfContent);
            \Illuminate\Support\Facades\Storage::put($excelPath, $this->generateExcel($allSortedAbjad, $top10SortedScore));
            
            // Hapus dari memori agar tidak terbawa ke dispatch
            unset($pdfContent);
            
        } catch (\Exception $e) {
            Log::error("Queue Error (Report Generation): " . $e->getMessage());
            return;
        }

        // 4. Dispatch Individual Jobs per Peserta
        foreach ($processedData as $item) {
            $certContent = null;

            // GENERATE CERTIFICATE LOGIC (Hanya untuk yang TIDAK curang)
            if ($item['status'] !== 'cheated') {
                try {
                    // Tentukan template sertifikat berdasarkan ranking/score
                    // Default: Partisipasi. Top 10: Prestasi.
                    $certType = ($item['rank'] && $item['rank'] <= 10) ? 'certificate_merit' : 'certificate_participation';
                    
                    // Kita asumsikan ada view 'reports.certificate' yang menerima data
                    // Jika view belum ada, pastikan untuk membuatnya atau gunakan placeholder
                    // Di sini saya gunakan view generik 'reports.certificate'
                    if (view()->exists('reports.certificate')) {
                        $pdf = Pdf::loadView('reports.certificate', ['data' => $item])->setPaper('a4', 'landscape');
                        $certContent = $pdf->output();
                    }
                } catch (\Exception $e) {
                    Log::error("Cert Gen Failed for {$item['email']}: " . $e->getMessage());
                }
            }

            // Jika CHEATED, jangan kirim lampiran laporan transparansi (PDF/Excel)
            // Biarkan mereka hanya menerima email teks pemberitahuan diskualifikasi
            $finalPdfPath = ($item['status'] === 'cheated') ? null : $pdfPath;
            $finalExcelPath = ($item['status'] === 'cheated') ? null : $excelPath;

            SendIndividualParticipantResultJob::dispatch($item, $certContent, $finalPdfPath, $finalExcelPath);
        }
    }

    private function generateExcel($allData, $topData)
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Rekapitulasi Nilai');

        $headers = ['Nama Peserta', 'Email (Masked)', 'Skor', 'Benar', 'Salah', 'Durasi (Min)', 'Pelanggaran'];
        $columnLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
        $headerStyle = [
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            'fill' => [
                'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                'startColor' => ['rgb' => '1F2937']
            ]
        ];

        foreach ($headers as $idx => $h) {
            $sheet->setCellValue($columnLetters[$idx] . '1', $h);
            $sheet->getStyle($columnLetters[$idx] . '1')->applyFromArray($headerStyle);
        }

        $row = 2;
        foreach ($allData as $item) {
            $sheet->setCellValue('A' . $row, $item['name']);
            $sheet->setCellValue('B' . $row, $item['email_masked']);
            $sheet->setCellValue('C' . $row, $item['score']);
            $sheet->setCellValue('D' . $row, $item['correct']);
            $sheet->setCellValue('E' . $row, $item['wrong']);
            $sheet->setCellValue('F' . $row, $item['duration']);
            $sheet->setCellValue('G' . $row, $item['violations']);
            $row++;
        }

        foreach ($columnLetters as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }

        $topSheet = $spreadsheet->createSheet();
        $topSheet->setTitle('Top 10 Peserta');
        foreach ($headers as $idx => $h) {
            $topSheet->setCellValue($columnLetters[$idx] . '1', $h);
            $topSheet->getStyle($columnLetters[$idx] . '1')->applyFromArray($headerStyle);
        }
        $row = 2;
        foreach ($topData as $item) {
            $topSheet->setCellValue('A' . $row, $item['name']);
            $topSheet->setCellValue('B' . $row, $item['email_masked']);
            $topSheet->setCellValue('C' . $row, $item['score']);
            $topSheet->setCellValue('D' . $row, $item['correct']);
            $topSheet->setCellValue('E' . $row, $item['wrong']);
            $topSheet->setCellValue('F' . $row, $item['duration']);
            $topSheet->setCellValue('G' . $row, $item['violations']);
            $row++;
        }
        foreach ($columnLetters as $col) { $topSheet->getColumnDimension($col)->setAutoSize(true); }

        $writer = new Xlsx($spreadsheet);
        ob_start();
        $writer->save('php://output');
        return ob_get_clean();
    }
}
