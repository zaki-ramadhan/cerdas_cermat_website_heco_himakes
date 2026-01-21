<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\Category;
use App\Models\AccessCode;
use App\Models\ProctoringLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;

class AdminController extends Controller
{
    use \App\Traits\LogsActivity;

    public function getDashboardStats(Request $request)
    {
        $stats = [
            'total_participants' => User::where('role', 'user')->count(),
            'active_exams'       => ExamAttempt::where('status', 'in_progress')->count(),
            'completed_exams'    => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
            'total_questions'    => Question::count(),
            'violation_count'    => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->where('event_type', '!=', 'periodic_snapshot'))->count(),
            'average_score'      => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
        ];

        if ($request->user()->role === 'super_admin') {
            $stats['total_admins'] = User::where('role', 'admin')->count();
            $stats['total_logs']   = \App\Models\ActivityLog::count();
        }

        return response()->json($stats);
    }

    public function getParticipants(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search  = $request->query('search');
        $status  = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        
        $query = User::where('users.role', 'user');

        $query->leftJoin('exam_attempts', function($join) {
            $join->on('users.id', '=', 'exam_attempts.user_id')
                 ->whereRaw('exam_attempts.id = (SELECT MAX(id) FROM exam_attempts WHERE user_id = users.id)');
        });

        if ($search) {
            $query->where(fn($q) => $q->where('users.name', 'like', "%{$search}%")->orWhere('users.email', 'like', "%{$search}%"));
        }

        if ($status !== 'all') {
            match ($status) {
                'in_progress' => $query->where('exam_attempts.status', 'in_progress'),
                'submitted'   => $query->whereIn('exam_attempts.status', ['submitted', 'forced_submitted', 'cheated']),
                'violation'   => $query->whereExists(fn($sub) => $sub->select(DB::raw(1))->from('proctoring_logs')->whereRaw('proctoring_logs.exam_attempt_id = exam_attempts.id')->where('event_type', '!=', 'periodic_snapshot')),
                'idle'        => $query->whereNull('exam_attempts.id'),
                default       => null
            };
        }

        $query->orderBy($sortKey === 'score' ? 'exam_attempts.score' : 'users.'.$sortKey, $sortDir);

        $participants = $query->select(['users.id', 'users.name', 'users.email', 'users.created_at', 'exam_attempts.id as attempt_id'])
            ->with(['latestExamAttempt' => function($q) {
                $q->with('accessCode')
                  ->withCount(['proctoringLogs as violations_count' => fn($q2) => $q2->where('event_type', '!=', 'periodic_snapshot')])
                  ->with(['proctoringLogs' => fn($q3) => $q3->where('event_type', '!=', 'periodic_snapshot')->orderBy('created_at', 'desc')]);
            }])
            ->paginate($perPage);
        
        return response()->json($participants);
    }

    public function getProctoringSummary(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search  = $request->query('search');
        $sortKey = $request->query('sort_key', 'updated_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $query = ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->where('event_type', '!=', 'periodic_snapshot'))
            ->with(['user'])
            ->withCount(['proctoringLogs as violations_count' => fn($q) => $q->where('event_type', '!=', 'periodic_snapshot')])
            ->with(['proctoringLogs' => fn($q) => $q->where('event_type', '!=', 'periodic_snapshot')->orderBy('created_at', 'desc')]);

        if ($search) {
            $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->select('exam_attempts.*')->orderBy('users.name', $sortDir);
        } else {
            $query->orderBy($sortKey === 'violations_count' ? 'violations_count' : 'updated_at', $sortDir);
        }

        return response()->json($query->paginate($perPage));
    }

    public function getExamResults(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search  = $request->query('search');
        $status  = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'score');
        $sortDir = $request->query('sort_dir', 'desc');
        
        $query = ExamAttempt::whereHas('user', fn($q) => $q->where('role', 'user'))
            ->with(['user'])
            ->with(['proctoringLogs' => fn($q) => $q->where('event_type', '!=', 'periodic_snapshot')->orderBy('created_at', 'desc')])
            ->withCount(['proctoringLogs as violations_count' => fn($q) => $q->where('event_type', '!=', 'periodic_snapshot')])
            ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
            ->withCount('answers as total_questions')
            ->whereIn('status', ['submitted', 'forced_submitted']);

        if ($search) {
            $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        if ($status === 'clean') {
            $query->whereDoesntHave('proctoringLogs', fn($q) => $q->where('event_type', '!=', 'periodic_snapshot'));
        } elseif ($status === 'violation') {
            $query->whereHas('proctoringLogs', fn($q) => $q->where('event_type', '!=', 'periodic_snapshot'));
        }

        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->select('exam_attempts.*')->orderBy('users.name', $sortDir);
        } elseif ($sortKey === 'duration') {
            $query->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $sortDir);
        } else {
            $query->orderBy($sortKey, $sortDir);
            // Tambahkan tie-breaker: Jika skor sama, urutkan berdasarkan waktu selesai tercepat (asc)
            if ($sortKey === 'score') {
                $query->orderBy('submitted_at', 'asc');
            }
        }

        $results = $query->paginate($perPage);
        $results->getCollection()->transform(function ($item) {
            $item->duration_minutes = $item->started_at && $item->submitted_at ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1) : 0;
            $item->rank = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->where(function($q) use ($item) {
                $q->where('score', '>', $item->score)->orWhere(fn($q2) => $q2->where('score', '=', $item->score)->where('submitted_at', '<', $item->submitted_at));
            })->count() + 1;
            return $item;
        });

        return response()->json($results);
    }

    // --- CRUD ACTIONS ---
        public function getCategories(Request $request) {
            $sortDir = $request->query('sort_dir', 'desc');
            return response()->json(Category::withCount('questions')
                ->with(['questions' => fn($q) => $q->select('id', 'category_id', 'question_text')])
                ->withAvg(['questions as avg_score' => fn($q) => $q->join('exam_answers', 'questions.id', '=', 'exam_answers.question_id')->where('exam_answers.is_correct', true)->select(DB::raw('COALESCE(AVG(points), 0)'))], 'points')
                ->orderBy('avg_score', $sortDir)
                ->get());
        }

    public function storeCategory(Request $request) {
        $cat = Category::create($request->all());
        $this->logActivity('CREATE', 'Category', "Created '{$cat->name}'");
        return response()->json($cat, 201);
    }

    public function updateCategory(Request $request, $id) {
        $cat = Category::findOrFail($id);
        $cat->update($request->all());
        return response()->json($cat);
    }

    public function deleteCategory($id) {
        $cat = Category::findOrFail($id);
        if ($cat->questions()->exists()) return response()->json(['message' => 'Masih ada soal.'], 422);
        $cat->delete();
        return response()->json(['message' => 'Dihapus.']);
    }

    public function getQuestions() { return response()->json(Question::with('category', 'options')->get()); }

    public function storeQuestion(Request $request) {
        $q = Question::create($request->only('category_id', 'question_text', 'points'));
        foreach ($request->options as $opt) $q->options()->create($opt);
        return response()->json($q->load('options'), 201);
    }

    public function updateQuestion(Request $request, $id) {
        $q = Question::findOrFail($id);
        $q->update($request->only('category_id', 'question_text', 'points'));
        $q->options()->delete();
        foreach ($request->options as $opt) $q->options()->create($opt);
        return response()->json($q->load('options'));
    }

    public function deleteQuestion($id) { Question::findOrFail($id)->delete(); return response()->json(['message' => 'Dihapus.']); }

    public function getAccessCodes() { return response()->json(AccessCode::orderBy('created_at', 'desc')->get()); }

    public function storeAccessCode(Request $request) { return response()->json(AccessCode::create($request->all()), 201); }

    public function toggleAccessCode($id) {
        $c = AccessCode::findOrFail($id);
        if (!$c->is_active) AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
        $c->is_active = !$c->is_active; $c->save();
        return response()->json(['message' => 'Status diperbarui.']);
    }

    public function deleteAccessCode($id) { 
        $c = AccessCode::findOrFail($id);
        if ($c->is_active) return response()->json(['message' => 'Aktif.'], 422);
        $c->delete(); return response()->json(['message' => 'Dihapus.']); 
    }

    public function getAdmins() { return response()->json(User::where('role', 'admin')->get()); }

    public function storeAdmin(Request $request) {
        $request->validate(['name' => 'required', 'email' => 'required|email|unique:users', 'password' => 'required|min:8']);
        return response()->json(User::create(['name'=>$request->name, 'email'=>$request->email, 'password'=>bcrypt($request->password), 'role'=>'admin', 'email_verified_at'=>now()]), 201);
    }

    public function getProctoringLogs(Request $request) {
        $q = ProctoringLog::with(['attempt.user', 'media'])->orderBy('created_at', 'desc');
        if ($request->status && $request->status !== 'all') $q->where('event_type', $request->status);
        return response()->json($q->paginate($request->per_page ?? 20));
    }

    public function bulkAction(Request $request) {
        $ids = $request->ids;
        match ($request->target) {
            'participants' => $request->type === 'delete' ? User::whereIn('id', $ids)->delete() : ExamAttempt::whereIn('user_id', $ids)->delete(),
            'questions'    => Question::whereIn('id', $ids)->delete(),
            'categories'   => Category::whereIn('id', $ids)->delete(),
            'access-codes' => AccessCode::whereIn('id', $ids)->delete(),
            'violations'   => ProctoringLog::whereIn('id', $ids)->delete(),
            default        => null
        };
        return response()->json(['message' => 'Berhasil.']);
    }

    public function getAllIds(Request $request)
    {
        $target = $request->query('target');
        $search = $request->query('search');
        $status = $request->query('status', 'all');

        $query = match ($target) {
            'participants' => User::where('role', 'user'),
            'questions'    => Question::query(),
            'categories'   => Category::query(),
            'access-codes' => AccessCode::query(),
            'admins'       => User::where('role', 'admin'),
            'violations'   => ProctoringLog::query(),
            default        => null
        };

        if (!$query) return response()->json(['message' => 'Invalid target'], 400);

        // Terapkan Filter yang sama dengan list data biasa
        if ($search) {
            if ($target === 'participants' || $target === 'admins') {
                $query->where(fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            } elseif ($target === 'questions') {
                $query->where('question_text', 'like', "%{$search}%");
            } elseif ($target === 'categories') {
                $query->where('name', 'like', "%{$search}%");
            } elseif ($target === 'access-codes') {
                $query->where('code', 'like', "%{$search}%");
            }
        }

        if ($target === 'participants' && $status !== 'all') {
            $query->leftJoin('exam_attempts', function($join) {
                $join->on('users.id', '=', 'exam_attempts.user_id')
                     ->whereRaw('exam_attempts.id = (SELECT MAX(id) FROM exam_attempts WHERE user_id = users.id)');
            });
            match ($status) {
                'in_progress' => $query->where('exam_attempts.status', 'in_progress'),
                'submitted'   => $query->whereIn('exam_attempts.status', ['submitted', 'forced_submitted', 'cheated']),
                'idle'        => $query->whereNull('exam_attempts.id'),
                default       => null
            };
        }

        // Ambil hanya kolom ID saja (sangat cepat dan ringan)
        $ids = $query->pluck($target === 'violations' ? 'id' : ($target === 'participants' ? 'users.id' : 'id'));
        
        return response()->json($ids);
    }

    public function getQueueStatus() { return response()->json(['active_jobs' => DB::table('jobs')->count()]); }
    
    public function sendBatchResults() {
        if (!ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->exists()) return response()->json(['message' => 'Kosong.'], 404);
        \App\Jobs\SendExamResultsJob::dispatch();
        return response()->json(['message' => 'Proses dimulai.']);
    }

    public function exportViolations()
    {
        try {
            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Laporan Pelanggaran HECO');

            $headers = [
                'A1' => 'Nama Peserta',
                'B1' => 'Email',
                'C1' => 'Total Pelanggaran',
                'D1' => 'Tab Switch',
                'E1' => 'Wajah Tidak Terdeteksi',
                'F1' => 'Wajah Lebih dari Satu',
                'G1' => 'Copy-Paste',
                'H1' => 'Status Akhir',
                'I1' => 'Perangkat',
                'J1' => 'Waktu Selesai'
            ];

            $headerStyle = [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                'fill' => [
                    'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                    'startColor' => ['rgb' => 'DC2626'] // Red color for warning
                ]
            ];

            foreach ($headers as $cell => $text) {
                $sheet->setCellValue($cell, $text);
                $sheet->getStyle($cell)->applyFromArray($headerStyle);
            }

            // Ambil data attempt yang memiliki pelanggaran
            $attempts = ExamAttempt::whereHas('proctoringLogs', function($q) {
                    $q->where('event_type', '!=', 'periodic_snapshot');
                })
                ->with(['user', 'proctoringLogs' => function($q) {
                    $q->where('event_type', '!=', 'periodic_snapshot');
                }])
                ->get();

            $row = 2;
            foreach ($attempts as $at) {
                $logs = $at->proctoringLogs;
                
                $tabSwitch = $logs->where('event_type', 'tab_switch')->count();
                $noFace = $logs->where('event_type', 'face_not_detected')->count();
                $multiFace = $logs->where('event_type', 'multiple_faces_detected')->count();
                $copyPaste = $logs->where('event_type', 'copy_paste_detected')->count();

                $statusIndo = match($at->status) {
                    'in_progress'      => 'Sedang Mengerjakan',
                    'submitted'        => 'Selesai',
                    'forced_submitted' => 'Selesai (Otomatis)',
                    'cheated'          => 'Diskualifikasi',
                    default            => $at->status
                };

                $sheet->setCellValue('A' . $row, $at->user->name);
                $sheet->setCellValue('B' . $row, $at->user->email);
                $sheet->setCellValue('C' . $row, $logs->count());
                $sheet->setCellValue('D' . $row, $tabSwitch);
                $sheet->setCellValue('E' . $row, $noFace);
                $sheet->setCellValue('F' . $row, $multiFace);
                $sheet->setCellValue('G' . $row, $copyPaste);
                $sheet->setCellValue('H' . $row, $statusIndo);
                $sheet->setCellValue('I' . $row, $at->device_type);
                $sheet->setCellValue('J' . $row, $at->submitted_at?->format('d/m/Y H:i') ?? 'N/A');
                
                $row++;
            }

            foreach (range('A', 'J') as $col) {
                $sheet->getColumnDimension($col)->setAutoSize(true);
            }

            if ($row > 2) {
                $sheet->getStyle('C2:J' . ($row - 1))
                    ->getAlignment()
                    ->setHorizontal(Alignment::HORIZONTAL_CENTER);
            }

            $writer = new Xlsx($spreadsheet);
            $filename = 'Laporan_Pelanggaran_HECO_by_Himakes_' . date('Y-m-d_His') . '.xlsx';

            return response()->streamDownload(function() use ($writer) {
                $writer->save('php://output');
            }, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Cache-Control' => 'max-age=0',
            ]);
        } catch (\Exception $e) {
            \Log::error('Violation Export Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal: ' . $e->getMessage()], 500);
        }
    }
}