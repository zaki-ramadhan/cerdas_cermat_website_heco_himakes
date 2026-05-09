<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendParticipantNoticeJob;
use App\Models\User;
use App\Support\ProctoringEventCatalog;
use App\Support\ParticipantNoticeBuilder;
use App\Support\ResultDeliveryStatus;
use App\Traits\HandlesTrash;
use App\Traits\LogsActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class ParticipantController extends Controller
{
    use HandlesTrash, LogsActivity;

    protected $model = User::class;

    private function deleteParticipantData(User $participant, bool $force = false): void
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

    protected function checkUniqueConflict($item)
    {
        if (User::where('email', $item->email)->whereNull('deleted_at')->exists()) {
            return "Gagal memulihkan! Email '{$item->email}' sudah digunakan oleh peserta aktif lain.";
        }
        return false;
    }

    protected function afterRestore($item): void
    {
        if (!$item instanceof User || $item->role !== 'user' || empty($item->email)) {
            return;
        }

        SendParticipantNoticeJob::dispatch(
            $item->email,
            ParticipantNoticeBuilder::accountRestored($item)
        );
    }

    protected function bulkActivityUserTargetLabel(): string
    {
        return 'peserta';
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $trash = $request->query('trash') === 'true';

        $excludedCountEvents = ProctoringEventCatalog::excludedFromViolationCount();
        $excludedListEvents = ProctoringEventCatalog::passiveListEvents();

        $query = User::where('role', 'user');
        if ($trash) $query->onlyTrashed();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all') {
            switch ($status) {
                case 'verified': $query->whereNotNull('email_verified_at'); break;
                case 'unverified': $query->whereNull('email_verified_at'); break;
                case 'idle': $query->whereDoesntHave('examAttempts'); break;
                case 'in_progress': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'in_progress')); break;
                case 'submitted': $query->whereHas('examAttempts', fn($q) => $q->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses())); break;
                case 'cheated': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'cheated')); break;
                case 'violation': $query->whereHas('examAttempts', fn($q) => $q->whereHas('proctoringLogs')); break;
            }
        }

        $this->applyParticipantSorting($query, $sortKey, $sortDir);

        return response()->json(
            $query->with([
                'latestExamAttempt' => function ($q) use ($excludedCountEvents, $excludedListEvents) {
                    $q->withCount([
                        'proctoringLogs as violations_count' => fn($p) => $p->whereNotIn('event_type', $excludedCountEvents),
                        'answers as correct_count' => fn($a) => $a->where('is_correct', true),
                        'answers as answered_count' => fn($a) => $a->whereNotNull('option_id'),
                        'answers as flagged_count' => fn($a) => $a->where('is_flagged', true),
                    ])->with([
                        'proctoringLogs' => fn($p) => $p->whereNotIn('event_type', $excludedListEvents)->orderBy('created_at', 'desc'),
                    ]);
                }
            ])->paginate($request->query('per_page', 10))
        );
    }

    public function export(Request $request)
    {
        try {
            $search = $request->query('search');
            $status = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');
            $sortDir = $request->query('sort_dir', 'desc');
            $trash  = false;
            $excludedCountEvents = ProctoringEventCatalog::excludedFromViolationCount();

            $query = User::where('role', 'user');
            if ($trash) $query->onlyTrashed();

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($status !== 'all') {
                switch ($status) {
                    case 'verified': $query->whereNotNull('email_verified_at'); break;
                    case 'unverified': $query->whereNull('email_verified_at'); break;
                    case 'idle': $query->whereDoesntHave('examAttempts'); break;
                    case 'in_progress': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'in_progress')); break;
                    case 'submitted': $query->whereHas('examAttempts', fn($q) => $q->whereIn('status', ProctoringEventCatalog::finishedAttemptStatuses())); break;
                    case 'cheated': $query->whereHas('examAttempts', fn($q) => $q->where('status', 'cheated')); break;
                    case 'violation': $query->whereHas('examAttempts', fn($q) => $q->whereHas('proctoringLogs')); break;
                }
            }

            $this->applyParticipantSorting($query, $sortKey, $sortDir);

            $participants = $query->with([
                'latestExamAttempt' => function ($q) use ($excludedCountEvents) {
                    $q->with('accessCode:id,code')
                        ->withCount([
                            'proctoringLogs as violations_count' => fn($p) => $p->whereNotIn('event_type', $excludedCountEvents),
                        ]);
                }
            ])->get();

            if ($participants->isEmpty()) {
                return response()->json(['message' => 'Tidak ada data peserta yang cocok untuk diekspor.'], 404);
            }

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Daftar Peserta');

            $headers = [
                'Nama Lengkap',
                'Alamat Email',
                'Status Verifikasi',
                'Status Ujian Terakhir',
                'Kode Akses Terakhir',
                'Skor Terakhir',
                'Total Pelanggaran Terakhir',
                'Status Kirim Hasil',
                'Selesai Ujian Terakhir',
                'Tgl Registrasi',
            ];
            $cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

            foreach ($headers as $i => $h) {
                $cell = $cols[$i] . '1';
                $sheet->setCellValue($cell, $h);
                $sheet->getStyle($cell)->getFont()->setBold(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFF'));
                $sheet->getStyle($cell)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('4472C4');
                $sheet->getStyle($cell)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $row = 2;
            foreach ($participants as $p) {
                $attempt = $p->latestExamAttempt;
                $statusUjian = $this->participantAttemptStatusLabel($attempt?->status);
                $statusPengiriman = $this->deliveryStatusLabel($attempt?->result_delivery_status, $attempt?->status);
                $submittedAt = $attempt?->submitted_at ? Carbon::parse($attempt->submitted_at)->format('d/m/Y H:i') : '-';

                $sheet->setCellValue('A'.$row, $p->name);
                $sheet->setCellValue('B'.$row, $p->email);
                $verifiedAt = $p->email_verified_at ? 'Terverifikasi (' . Carbon::parse($p->email_verified_at)->format('d/m/Y H:i') . ')' : 'Belum Verifikasi';
                $sheet->setCellValue('C'.$row, $verifiedAt);
                $sheet->setCellValue('D'.$row, $statusUjian);
                $sheet->setCellValue('E'.$row, $attempt?->accessCode?->code ?? '-');
                $sheet->setCellValue('F'.$row, $attempt?->score ?? '-');
                $sheet->setCellValue('G'.$row, $attempt?->violations_count ?? 0);
                $sheet->setCellValue('H'.$row, $statusPengiriman);
                $sheet->setCellValue('I'.$row, $submittedAt);
                $sheet->setCellValue('J'.$row, $p->created_at ? Carbon::parse($p->created_at)->format('d/m/Y H:i') : '-');

                $row++;
            }

            foreach ($cols as $col) { $sheet->getColumnDimension($col)->setAutoSize(true); }
            $sheet->freezePane('A2');
            $sheet->setAutoFilter('A1:J1');

            $writer = new Xlsx($spreadsheet);
            $fileName = 'Data_Peserta_HECO_' . date('d-m-Y_H-i') . '.xlsx';

            return response()->streamDownload(function() use ($writer) {
                $writer->save('php://output');
            }, $fileName, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);
        } catch (\Exception $e) {
            Log::error('Export Participants Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal export data peserta'], 500);
        }
    }

    private function participantAttemptStatusLabel(?string $status): string
    {
        return match ($status) {
            'in_progress' => 'Sedang Mengerjakan',
            'submitted' => 'Selesai',
            'forced_submitted' => 'Selesai (Otomatis)',
            'cheated' => 'Diskualifikasi',
            null => 'Belum Mengikuti',
            default => $status,
        };
    }

    private function applyParticipantSorting($query, string $sortKey, string $sortDir): void
    {
        $query->applySort($sortKey, $sortDir, [
            'name_asc' => fn($q) => $q->orderBy('name', 'asc'),
            'name_desc' => fn($q) => $q->orderBy('name', 'desc'),
            'newest' => fn($q) => $q->orderBy('created_at', 'desc'),
            'oldest' => fn($q) => $q->orderBy('created_at', 'asc'),
        ]);
    }

    private function deliveryStatusLabel(?string $status, ?string $attemptStatus = null): string
    {
        if (!$attemptStatus || !in_array($attemptStatus, ProctoringEventCatalog::completedAttemptStatuses(), true)) {
            return '-';
        }

        return match ($status) {
            ResultDeliveryStatus::SENT => 'Terkirim',
            ResultDeliveryStatus::QUEUED => 'Dalam Antrean',
            ResultDeliveryStatus::FAILED => 'Gagal Terkirim',
            ResultDeliveryStatus::PENDING, null => 'Belum Dikirim',
            default => $status,
        };
    }

    public function destroy($id)
    {
        try {
            $participant = User::withTrashed()->where('role', 'user')->findOrFail($id);

            if (request()->query('force') === 'true') {
                $this->deleteParticipantData($participant, true);
                return $this->success(null, 'Peserta dihapus permanen');
            }

            $this->deleteParticipantData($participant);
            return $this->success(null, 'Peserta dipindahkan ke tempat sampah');
        } catch (\Exception $e) {
            return $this->error('Gagal menghapus peserta', 500, $e);
        }
    }

    public function deleteWithEmail($id)
    {
        try {
            $participant = User::where('role', 'user')->findOrFail($id);

            $participantId = $participant->id;
            $participantName = $participant->name;
            $participantEmail = $participant->email;

            $this->deleteParticipantData($participant);
            \App\Jobs\NotifyAndDeleteParticipantJob::dispatch(
                $participantId,
                $participantName,
                $participantEmail,
                auth()->id(),
                null,
                now()->toISOString()
            );
            return $this->success(null, 'Peserta dipindahkan ke sampah. Email akan dikirim segera.');
        } catch (\Exception $e) {
            return $this->error('Gagal memproses penghapusan', 500, $e);
        }
    }

    public function bulkDeleteWithEmail(Request $request)
    {
        try {
            $validated = $request->validate([
                'ids' => 'required|array|min:1',
                'ids.*' => 'integer',
            ]);

            $participants = User::where('role', 'user')
                ->whereIn('id', $validated['ids'])
                ->get();

            if ($participants->isEmpty()) {
                return $this->error('Tidak ada peserta valid yang dapat diproses.', 404);
            }

            $processed = 0;
            $skipped = [];

            User::withoutActivityLogs(function () use ($participants, &$processed) {
                foreach ($participants as $participant) {
                    $participantId = $participant->id;
                    $participantName = $participant->name;
                    $participantEmail = $participant->email;

                    $this->deleteParticipantData($participant);

                    \App\Jobs\NotifyAndDeleteParticipantJob::dispatch(
                        $participantId,
                        $participantName,
                        $participantEmail,
                        auth()->id(),
                        null,
                        now()->toISOString(),
                        false
                    );

                    $processed++;
                }
            });

            if ($processed > 0) {
                $this->logActivity('DELETE', 'User', [
                    'summary' => "Memindahkan {$processed} peserta ke tempat sampah dan menjadwalkan email notifikasi.",
                    'count' => $processed,
                ]);
            }

            return $this->success([
                'processed_count' => $processed,
                'skipped' => $skipped,
            ], $processed > 0
                ? "Peserta berhasil dipindahkan ke sampah dan email notifikasi dijadwalkan untuk {$processed} akun."
                : 'Tidak ada peserta yang dapat diproses.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            return $this->error('Gagal memproses penghapusan massal dengan email', 500, $e);
        }
    }

    public function cleanup(Request $request)
    {
        return $this->performCleanup($request, function ($type) {
            switch ($type) {
                case 'unverified':
                    $query = User::where('role', 'user')->whereNull('email_verified_at')->whereNull('deleted_at');
                    $count = (clone $query)->count();
                    $query->delete();
                    if ($count > 0) {
                        $this->logActivity('DELETE', 'User', [
                            'summary' => "Memindahkan {$count} peserta belum terverifikasi ke tempat sampah.",
                            'count' => $count,
                        ]);
                    }
                    return $this->success(['processed_count' => $count], 'Peserta belum verifikasi berhasil dibersihkan');
                case 'no_login':
                    $query = User::where('role', 'user')->whereNull('last_seen_at')->whereNull('deleted_at');
                    $count = (clone $query)->count();
                    $query->delete();
                    if ($count > 0) {
                        $this->logActivity('DELETE', 'User', [
                            'summary' => "Memindahkan {$count} peserta yang belum pernah login ke tempat sampah.",
                            'count' => $count,
                        ]);
                    }
                    return $this->success(['processed_count' => $count], 'Peserta belum login berhasil dibersihkan');
                default: return $this->error('Kriteria tidak valid', 422);
            }
        });
    }
}
