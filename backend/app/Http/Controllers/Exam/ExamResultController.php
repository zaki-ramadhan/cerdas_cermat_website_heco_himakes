<?php

namespace App\Http\Controllers\Exam;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use App\Services\ExamService;
use Barryvdh\DomPDF\Facade\Pdf;

class ExamResultController extends Controller
{
    public function downloadResult(Request $request, ExamService $service)
    {
        try {
            $processedData = $service->getLeaderboardData();

            if ($processedData->isEmpty()) {
                return response()->json(['message' => 'Data hasil ujian belum tersedia.'], 404);
            }

            $pdf = Pdf::loadView('reports.transparency_report', [
                'top_attempts' => $processedData->whereNotNull('rank')->sortBy('rank')->take(10),
                'all_attempts' => $processedData->sortBy('name')
            ]);

            return $pdf->download('Hasil_Ujian_HECO_Transparency_Report.pdf');
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal mengunduh laporan: ' . $e->getMessage()], 500);
        }
    }
}
