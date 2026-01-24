<?php

namespace App\Jobs;

use App\Mail\ExamResultMail;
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
    protected $pdfPath;
    protected $excelPath;

    /**
     * Create a new job instance.
     */
    public function __construct($item, $certContent, $pdfPath, $excelPath)
    {
        $this->item = $item;
        $this->certContent = $certContent;
        $this->pdfPath = $pdfPath;
        $this->excelPath = $excelPath;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            $pdfContent = $this->pdfPath ? \Illuminate\Support\Facades\Storage::get($this->pdfPath) : null;
            $excelContent = $this->excelPath ? \Illuminate\Support\Facades\Storage::get($this->excelPath) : null;

            \Illuminate\Support\Facades\Mail::to($this->item['email'])->send(new \App\Mail\ExamResultMail(
                $this->item, 
                $this->certContent, 
                $pdfContent, 
                $excelContent
            ));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Individual Mail Job Error (Mail to {$this->item['email']}): " . $e->getMessage());
            throw $e; 
        }
    }
}
