<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\Category;
use App\Models\AccessCode;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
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
            'active_exams' => ExamAttempt::where('status', 'in_progress')->count(),
            'completed_exams' => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
            'total_questions' => Question::count(),
            'violation_count' => ExamAttempt::whereHas('proctoringLogs', function($q) {
                $q->where('event_type', '!=', 'periodic_snapshot');
            })->distinct('user_id')->count('user_id'),
            'average_score' => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
        ];

        if ($request->user()->role === 'super_admin') {
            $stats['total_admins'] = User::where('role', 'admin')->count();
            $stats['total_logs'] = \App\Models\ActivityLog::count();
        }

        return response()->json($stats);
    }

    public function getParticipants(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'name');
        $sortDir = $request->query('sort_dir', 'asc');
        
        $query = User::where('role', 'user');

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all') {
            if ($status === 'in_progress') {
                $query->whereHas('latestExamAttempt', fn($q) => $q->where('status', 'in_progress'));
            } elseif ($status === 'submitted') {
                $query->whereHas('latestExamAttempt', fn($q) => $q->whereIn('status', ['submitted', 'forced_submitted']));
            } elseif ($status === 'violation') {
                $query->whereHas('latestExamAttempt', fn($q) => $q->whereHas('proctoringLogs', function($q2) {
                    $q2->where('event_type', '!=', 'periodic_snapshot');
                }));
            } elseif ($status === 'idle') {
                $query->whereDoesntHave('latestExamAttempt');
            }
        }

        // Handle Score Sorting specifically since it's in a relation
        if ($sortKey === 'score') {
            $query->leftJoin('exam_attempts', function($join) {
                $join->on('users.id', '=', 'exam_attempts.user_id')
                     ->whereRaw('exam_attempts.id = (SELECT id FROM exam_attempts WHERE user_id = users.id ORDER BY created_at DESC LIMIT 1)');
            })->orderBy('exam_attempts.score', $sortDir);
        } else {
            $query->orderBy($sortKey, $sortDir);
        }

        $participants = $query->select('users.*')->with(['latestExamAttempt' => function($q) {
                $q->with('accessCode')
                  ->withCount(['proctoringLogs as violations_count' => function($q2) {
                      $q2->where('event_type', '!=', 'periodic_snapshot');
                  }])
                  ->with('proctoringLogs')
                  ->withCount(['answers as correct_answers_count' => function($query) {
                      $query->where('is_correct', true);
                  }])
                  ->withCount('answers as total_answered_count');
            }])
            ->paginate($perPage);
        
        return response()->json($participants);
    }

    public function getCategories()
    {
        // Menghitung rata-rata skor per kategori berdasarkan jawaban benar peserta
        return response()->json(Category::withCount('questions')
            ->withAvg(['questions as avg_score' => function($query) {
                $query->join('exam_answers', 'questions.id', '=', 'exam_answers.question_id')
                      ->where('exam_answers.is_correct', true)
                      ->select(\DB::raw('COALESCE(AVG(points), 0)'));
            }], 'points')
            ->get());
    }

    public function exportParticipants()
    {
        $participants = User::where('role', 'user')
            ->with(['latestExamAttempt' => function($q) {
                $q->withCount('proctoringLogs');
            }])
            ->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();

        // HEADER
        $columns = ['Nama', 'Email', 'Status', 'Skor (Poin)', 'Pelanggaran', 'Waktu Mulai', 'Waktu Selesai'];
        $columnLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

        foreach ($columns as $idx => $header) {
            $cell = $columnLetters[$idx] . '1';
            $sheet->setCellValue($cell, $header);
            
            // Styling Header: Bold, Center, Gray Background
            $sheet->getStyle($cell)->applyFromArray([
                'font' => ['bold' => true],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                'fill' => [
                    'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                    'startColor' => ['rgb' => 'E0E0E0']
                ]
            ]);
        }

        // DATA
        $row = 2;
        foreach ($participants as $p) {
            $attempt = $p->latestExamAttempt;
            
            $sheet->setCellValue('A' . $row, $p->name);
            $sheet->setCellValue('B' . $row, $p->email);
            $sheet->setCellValue('C' . $row, $attempt->status ?? 'Belum Mulai');
            $sheet->setCellValue('D' . $row, $attempt->score ?? 0);
            $sheet->setCellValue('E' . $row, $attempt->proctoring_logs_count ?? 0);
            $sheet->setCellValue('F' . $row, $attempt->started_at ?? '-');
            $sheet->setCellValue('G' . $row, $attempt->submitted_at ?? '-');
            
            $row++;
        }

        // AUTO SIZE COLUMNS
        foreach ($columnLetters as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        // BORDER FOR ALL DATA
        $styleArray = [
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['argb' => '000000'],
                ],
            ],
        ];
        $sheet->getStyle('A1:G' . ($row - 1))->applyFromArray($styleArray);

        $writer = new Xlsx($spreadsheet);
        
        $fileName = "Data_Peserta_HECO_" . date('Y-m-d') . ".xlsx";
        
        return response()->streamDownload(function() use ($writer) {
            $writer->save('php://output');
        }, $fileName);
    }

    public function storeCategory(Request $request)
    {
        $request->validate(['name' => 'required|string']);
        $category = Category::create($request->all());
        $this->logActivity('CREATE', 'Category', "Created category '{$category->name}'");
        return response()->json($category, 201);
    }

    public function updateCategory(Request $request, $id)
    {
        $request->validate(['name' => 'required|string']);
        $category = Category::findOrFail($id);
        $oldName = $category->name;
        $category->update($request->all());
        $this->logActivity('UPDATE', 'Category', "Updated category from '{$oldName}' to '{$category->name}'");
        return response()->json($category);
    }

    public function getQuestions()
    {
        return response()->json(Question::with('category', 'options')->get());
    }

    public function storeQuestion(Request $request)
    {
        $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
            'options' => 'required|array|min:2',
            'options.*.option_text' => 'nullable|string',
            'options.*.is_correct' => 'required|boolean',
        ]);

        $question = Question::create($request->only('category_id', 'question_text', 'image_url', 'points'));

        foreach ($request->options as $optionData) {
            $question->options()->create($optionData);
        }

        $this->logActivity('CREATE', 'Question', "Created a new question in category ID {$request->category_id}");
        return response()->json($question->load('options'), 201);
    }

    public function storeAccessCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string|unique:access_codes,code',
            'usage_limit' => 'required|integer|min:0', // 0 = unlimited
            'duration' => 'required|integer|min:1',
            'start_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:start_at',
        ]);

        $code = AccessCode::create($request->only([
            'code', 'usage_limit', 'duration', 'start_at', 'expires_at'
        ]));

        $this->logActivity('CREATE', 'AccessCode', "Generated code '{$code->code}'");
        return response()->json($code, 201);
    }

    public function getAccessCodes()
    {
        return response()->json(AccessCode::orderBy('created_at', 'desc')->get());
    }

    public function deleteQuestion($id)
    {
        $question = Question::findOrFail($id);
        $question->delete();
        return response()->json(['message' => 'Pertanyaan berhasil dihapus.']);
    }

    public function updateQuestion(Request $request, $id)
    {
        $request->validate([
            'category_id' => 'required|exists:categories,id',
            'question_text' => 'required|string',
            'options' => 'required|array|min:2',
            'options.*.option_text' => 'nullable|string',
            'options.*.is_correct' => 'required|boolean',
        ]);

        $question = Question::findOrFail($id);
        $question->update($request->only('category_id', 'question_text', 'points', 'image_url'));
        
        // Sync Options: Delete old and create new (simplest approach for fixed ABCD)
        $question->options()->delete();
        foreach ($request->options as $optionData) {
            $question->options()->create($optionData);
        }

        return response()->json($question->load('options'));
    }

    public function deleteAccessCode($id)
    {
        $code = AccessCode::findOrFail($id);
        
        if ($code->is_active) {
            return response()->json([
                'message' => 'Tidak dapat menghapus kode yang sedang aktif. Nonaktifkan atau aktifkan kode lain terlebih dahulu.'
            ], 422);
        }

        $code->delete();
        return response()->json(['message' => 'Kode akses berhasil dihapus.']);
    }

    public function toggleAccessCode($id)
    {
        $code = AccessCode::findOrFail($id);
        
        // Jika ingin mengaktifkan, nonaktifkan yang lain dulu
        if (!$code->is_active) {
            AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
            $code->is_active = true;
            $code->save();
            return response()->json(['message' => "Kode '{$code->code}' sekarang aktif sebagai kode utama."]);
        } else {
            // Jika ingin menonaktifkan
            $code->is_active = false;
            $code->save();
            return response()->json(['message' => "Kode '{$code->code}' telah dinonaktifkan."]);
        }
    }

    public function updateAccessCode(Request $request, $id)
    {
        $request->validate([
            'code' => 'required|string|unique:access_codes,code,' . $id,
            'usage_limit' => 'required|integer|min:0',
            'duration' => 'required|integer|min:1',
        ]);

        $code = AccessCode::findOrFail($id);
        $code->update($request->only(['code', 'usage_limit', 'duration', 'start_at', 'expires_at']));
        
        return response()->json($code);
    }

    public function resetAttempt($id)
    {
        $attempt = ExamAttempt::findOrFail($id);
        // Soft delete or completely reset
        $attempt->delete(); 
        return response()->json(['message' => 'Sesi peserta berhasil direset.']);
    }

    public function deleteCategory($id)
    {
        $category = Category::findOrFail($id);
        if ($category->questions()->count() > 0) {
            return response()->json(['message' => 'Tidak dapat menghapus kategori yang masih memiliki soal.'], 422);
        }
        $this->logActivity('DELETE', 'Category', "Deleted category '{$category->name}'");
        $category->delete();
        return response()->json(['message' => 'Kategori berhasil dihapus.']);
    }

    public function bulkAction(Request $request)
    {
        $request->validate([
            'type' => 'required|string|in:delete,reset',
            'target' => 'required|string',
            'ids' => 'required|array|min:1',
            'ids.*' => 'required|integer'
        ]);

        $type = $request->type;
        $target = $request->target;
        $ids = $request->ids;

        try {
            switch ($target) {
                case 'categories':
                    if ($type === 'delete') {
                        $hasQuestions = Question::whereIn('category_id', $ids)->exists();
                        if ($hasQuestions) {
                            return response()->json(['message' => 'Beberapa kategori masih memiliki soal dan tidak dapat dihapus.'], 422);
                        }
                        Category::whereIn('id', $ids)->delete();
                    }
                    break;

                case 'questions':
                    if ($type === 'delete') {
                        Question::whereIn('id', $ids)->delete();
                    }
                    break;

                case 'access-codes':
                    if ($type === 'delete') {
                        AccessCode::whereIn('id', $ids)->delete();
                    }
                    break;

                case 'admins':
                    if ($request->user()->role !== 'super_admin') {
                        return response()->json(['message' => 'Hanya Super Admin yang dapat melakukan aksi ini.'], 403);
                    }
                    if ($type === 'delete') {
                        // Prevent self-deletion if current user ID is in the list
                        $ids = array_filter($ids, fn($id) => $id != $request->user()->id);
                        User::whereIn('id', $ids)->where('role', 'admin')->delete();
                    }
                    break;

                case 'participants':
                case 'dashboard':
                    if ($type === 'delete') {
                        User::whereIn('id', $ids)->where('role', 'user')->delete();
                    } elseif ($type === 'reset') {
                        // Reset means deleting exam attempts for these users
                        ExamAttempt::whereIn('user_id', $ids)->delete();
                    }
                    break;

                case 'violations':
                    if ($type === 'delete') {
                        \App\Models\ProctoringLog::whereIn('id', $ids)->delete();
                    }
                    break;

                default:
                    return response()->json(['message' => 'Target tidak valid.'], 400);
            }

            return response()->json(['message' => 'Aksi masal berhasil dijalankan.']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Terjadi kesalahan: ' . $e->getMessage()], 500);
        } finally {
            if (isset($type) && isset($target) && isset($ids)) {
                $count = count($ids);
                $this->logActivity('BULK_' . strtoupper($type), $target, "Performed bulk {$type} on {$count} items");
            }
        }
    }

    // --- SUPER ADMIN FEATURES ---

    public function getAuditLogs(Request $request)
    {
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $perPage = $request->query('per_page', 20);
        $search = $request->query('search');

        $query = \App\Models\ActivityLog::with('user')->orderBy('created_at', 'desc');

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('action', 'like', "%{$search}%")
                  ->orWhere('target', 'like', "%{$search}%")
                  ->orWhereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            });
        }

        return response()->json($query->paginate($perPage));
    }

    public function getAdmins(Request $request)
    {
        // Security check: Only super_admin can access
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Anda tidak memiliki akses.'], 403);
        }

        // Get all users with role 'admin'
        $admins = User::where('role', 'admin')->orderBy('created_at', 'desc')->get();
        return response()->json($admins);
    }

    public function storeAdmin(Request $request)
    {
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Anda tidak memiliki akses.'], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
        ]);

        $admin = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
            'role' => 'admin', // Explicitly set role
            'email_verified_at' => now(), // Auto verify admin
        ]);

        $this->logActivity('CREATE', 'Admin', "Created new admin '{$admin->name}' ({$admin->email})");
        return response()->json($admin, 201);
    }

    public function deleteAdmin(Request $request, $id)
    {
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Anda tidak memiliki akses.'], 403);
        }

        $admin = User::findOrFail($id);

        if ($admin->role !== 'admin') {
            return response()->json(['message' => 'Hanya dapat menghapus akun admin melalui jalur ini.'], 422);
        }

        $admin->delete();
        return response()->json(['message' => 'Admin berhasil dihapus.']);
    }

    public function getProctoringLogs()
    {
        $logs = \App\Models\ProctoringLog::with(['attempt.user', 'media'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function($log) {
                // Ambil bukti pertama jika ada
                $media = $log->media->first();
                
                return [
                    'id' => $log->id,
                    'name' => $log->attempt->user->name ?? 'Unknown',
                    'email' => $log->attempt->user->email ?? '-',
                    'event_type' => $log->event_type,
                    'severity' => $log->severity,
                    'details' => $log->details,
                    'media_url' => $media ? asset('storage/' . $media->file_path) : null,
                    'media_type' => $media ? $media->media_type : null,
                    'created_at' => $log->created_at,
                ];
            });

        return response()->json($logs);
    }

    public function sendBatchResults()
    {
        // Cek apakah ada data yang siap dikirim
        $count = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count();

        if ($count === 0) {
            return response()->json(['message' => 'Belum ada data peserta yang selesai.'], 404);
        }

        // Jalankan Job di latar belakang
        \App\Jobs\SendExamResultsJob::dispatch();

        return response()->json([
            'message' => "Proses pengiriman $count laporan telah dimulai di latar belakang. Anda dapat menutup halaman ini atau melanjutkan pekerjaan lain."
        ]);
    }

    public function sendAccessCode(Request $request)
    {
        $request->validate([
            'access_code_id' => 'required|exists:access_codes,id',
            'user_ids' => 'nullable|array'
        ]);

        $accessCode = AccessCode::findOrFail($request->access_code_id);
        
        // Hitung target (hanya user role 'user' yang terverifikasi)
        $query = User::where('role', 'user')->whereNotNull('email_verified_at');
        if (!empty($request->user_ids)) {
            $query->whereIn('id', $request->user_ids);
        }
        $count = $query->count();

        if ($count === 0) {
            return response()->json(['message' => 'Tidak ada peserta terverifikasi yang ditemukan.'], 404);
        }

        \App\Jobs\SendAccessCodeJob::dispatch($accessCode, $request->user_ids ?? []);

        return response()->json([
            'message' => "Pengiriman kode akses '{$accessCode->code}' ke $count peserta telah didaftarkan ke antrean server."
        ]);
    }

    private function generateTransparencyExcel($allData, $topData)
    {
        $spreadsheet = new Spreadsheet();
        
        // --- SHEET 1: REKAPITULASI ---
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Rekapitulasi Nilai');

        $headers = ['Nama Peserta', 'Email (Masked)', 'Skor', 'Benar', 'Salah', 'Durasi (Min)', 'Pelanggaran'];
        $columnLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

        // Header Style
        $headerStyle = [
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            'fill' => [
                'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                'startColor' => ['rgb' => '1F2937'] // Gray-800
            ]
        ];

        foreach ($headers as $idx => $h) {
            $cell = $columnLetters[$idx] . '1';
            $sheet->setCellValue($cell, $h);
            $sheet->getStyle($cell)->applyFromArray($headerStyle);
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

        // --- SHEET 2: TOP 10 ---
        $topSheet = $spreadsheet->createSheet();
        $topSheet->setTitle('Top 10 Peserta');
        
        foreach ($headers as $idx => $h) {
            $cell = $columnLetters[$idx] . '1';
            $topSheet->setCellValue($cell, $h);
            $topSheet->getStyle($cell)->applyFromArray($headerStyle);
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

    public function getExamResults(Request $request)
    {
        $perPage = $request->query('per_page', 5);
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'score'); // default score
        $sortDir = $request->query('sort_dir', 'desc');
        
        // Pastikan hanya role 'user' yang masuk ke daftar nilai
        $query = ExamAttempt::whereHas('user', function($q) {
                $q->where('role', 'user');
            })
            ->with(['user', 'answers'])
            ->withCount(['proctoringLogs as violations_count' => function($q) {
                $q->where('event_type', '!=', 'periodic_snapshot');
            }])
            ->whereIn('status', ['submitted', 'forced_submitted']);

        if ($search) {
            $query->whereHas('user', function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Handle Status Filter
        if ($status === 'clean') {
            // Tanpa pelanggaran (kecuali snapshot rutin)
            $query->whereDoesntHave('proctoringLogs', function($q) {
                $q->where('event_type', '!=', 'periodic_snapshot');
            });
        } elseif ($status === 'violation') {
            // Pernah melanggar (selain snapshot rutin)
            $query->whereHas('proctoringLogs', function($q) {
                $q->where('event_type', '!=', 'periodic_snapshot');
            });
        } elseif ($status === 'fast') {
            // Selesai di bawah 10 menit (600 detik)
            $query->whereRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) < 600');
        }

        // Handle Sorting Logic
        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')
                  ->select('exam_attempts.*')
                  ->orderBy('users.name', $sortDir);
        } elseif ($sortKey === 'duration') {
            // Sort by duration (submitted_at - started_at)
            $query->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $sortDir);
        } else {
            // score or submitted_at
            $query->orderBy($sortKey, $sortDir);
        }

        $results = $query->paginate($perPage);

        // Ambil semua skor unik untuk menghitung rank absolut
        // Kita bandingkan skor user saat ini dengan skor semua user lain
        $results->getCollection()->transform(function ($item) {
            // Rank absolut: jumlah orang yang skornya lebih tinggi dari dia + 1
            $higherScores = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])
                ->where(function($q) use ($item) {
                    $q->where('score', '>', $item->score)
                      ->orWhere(function($q2) use ($item) {
                          // Jika skor sama, yang submit lebih awal dapet rank lebih tinggi (kecil angkanya)
                          $q2->where('score', '=', $item->score)
                             ->where('submitted_at', '<', $item->submitted_at);
                      });
                })
                ->whereHas('user', function($q) {
                    $q->where('role', 'user');
                })
                ->count();

            $item->rank = $higherScores + 1;
            $item->correct_count = $item->answers->where('is_correct', true)->count();
            $item->total_questions = $item->answers->count();
            $item->duration_minutes = $item->started_at && $item->submitted_at 
                ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1)
                : 0;
            return $item;
        });

        return response()->json($results);
    }

    public function getQueueStatus()
    {
        $count = \DB::table('jobs')->count();
        return response()->json(['active_jobs' => $count]);
    }

    private function generateCsvString($headers, $rows)
    {
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);
        foreach ($rows as $row) {
            fputcsv($handle, $row);
        }
        rewind($handle);
        $content = stream_get_contents($handle);
        fclose($handle);
        return $content;
    }
}