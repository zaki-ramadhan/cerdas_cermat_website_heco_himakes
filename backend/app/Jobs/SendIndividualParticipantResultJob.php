<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class SendIndividualParticipantResultJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $item;
    protected $certContent;
    protected $personalResultContent;
    protected $pdfPath;
    protected $excelPath;

    /**
     * Create a new job instance.
     */
    public function __construct($item, $certContent, $personalResultContent, $pdfPath, $excelPath)
    {
        $this->item = $item;
        $this->certContent = $certContent;
        $this->personalResultContent = $personalResultContent;
        $this->pdfPath = $pdfPath;
        $this->excelPath = $excelPath;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // 1. Generate Documents if missing (Distributed to avoid parent timeout)
        if ($this->item['status'] !== 'cheated') {
            try {
                // Generate Sertifikat
                if (!$this->certContent && view()->exists('reports.certificate')) {
                    $this->certContent = Pdf::loadView('reports.certificate', ['data' => $this->item])
                        ->setPaper('a4', 'landscape')
                        ->output();
                }

                // Generate Laporan Hasil Detail (Personal)
                if (!$this->personalResultContent && view()->exists('reports.exam_result')) {
                    $this->personalResultContent = Pdf::loadView('reports.exam_result', [
                        'name' => $this->item['name'],
                        'score' => $this->item['score'],
                        'user_id' => $this->item['user_id'],
                        'date' => $this->item['date_cert']
                    ])->setPaper('a4', 'portrait')->output();
                }
            } catch (\Exception $e) {
                Log::error("Document Gen Failed in Individual Job for {$this->item['email']}: " . $e->getMessage());
            }
        }

        // 2. Read Shared Reports from Storage
        $sharedPdf = null;
        $sharedExcel = null;
        try {
            if ($this->pdfPath && \Illuminate\Support\Facades\Storage::disk('public')->exists($this->pdfPath)) {
                $sharedPdf = \Illuminate\Support\Facades\Storage::disk('public')->get($this->pdfPath);
            }
            if ($this->excelPath && \Illuminate\Support\Facades\Storage::disk('public')->exists($this->excelPath)) {
                $sharedExcel = \Illuminate\Support\Facades\Storage::disk('public')->get($this->excelPath);
            }
        } catch (\Exception $e) {
            Log::error("Failed to read shared reports from storage: " . $e->getMessage());
        }

        // 3. Send Email
        try {
            \Illuminate\Support\Facades\Mail::to($this->item['email'])->send(new \App\Mail\ExamResultMail(
                $this->item, 
                $this->certContent, 
                $this->personalResultContent,
                $sharedPdf, 
                $sharedExcel
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Individual Mail Job Error (Mail to {$this->item['email']}): " . $e->getMessage());
            throw $e; 
        }
    }
}
