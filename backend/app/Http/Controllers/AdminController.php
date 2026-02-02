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
        try {
            $stats = [
                'total_participants' => User::where('role', 'user')->count(),
                'active_exams'       => ExamAttempt::where('status', 'in_progress')->count(),
                'completed_exams'    => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
                'total_questions'    => Question::count(),
                'violation_count'    => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']))->count(),
                'average_score'      => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
            ];

            if ($request->user()->role === 'super_admin') {
                $stats['total_admins'] = User::where('role', 'admin')->count();
                $stats['total_logs']   = \App\Models\ActivityLog::count();
                $stats['recent_logs']  = \App\Models\ActivityLog::with('user')->latest()->take(5)->get();
            }

            return response()->json($stats);
        } catch (\Exception $e) {
            \Log::error('getDashboardStats error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat statistik: ' . $e->getMessage()], 500);
        }
    }

    public function getParticipants(Request $request)
    {
        try {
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
                    'violation'   => $query->whereExists(fn($sub) => $sub->select(DB::raw(1))->from('proctoring_logs')->whereRaw('proctoring_logs.exam_attempt_id = exam_attempts.id')->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])),
                    'idle'        => $query->whereNull('exam_attempts.id'),
                    default       => null
                };
            }

            if ($sortKey === 'newest') {
                $query->orderBy('users.created_at', 'desc');
            } elseif ($sortKey === 'oldest') {
                $query->orderBy('users.created_at', 'asc');
            } elseif ($sortKey === 'score_desc') {
                $query->orderBy('exam_attempts.score', 'desc');
            } elseif ($sortKey === 'score_asc') {
                $query->orderBy('exam_attempts.score', 'asc');
            } elseif ($sortKey === 'az') {
                $query->orderBy('users.name', 'asc');
            } elseif ($sortKey === 'za') {
                $query->orderBy('users.name', 'desc');
            } else {
                $query->orderBy('users.created_at', 'desc');
            }

            // Optimization: Conditional Eager Loading
            $withRelations = [
                'latestExamAttempt' => function($q) {
                    $q->with(['accessCode'])
                    ->withCount(['proctoringLogs as violations_count' => fn($q2) => $q2->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])])
                    ->with(['proctoringLogs' => fn($q3) => $q3->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])->orderBy('created_at', 'desc')]);
                }
            ];

            // Only load heavy answer data if NOT in simple mode
            if (!$request->query('simple')) {
                $withRelations['latestExamAttempt'] = function($q) {
                    $q->with(['accessCode', 'answers.question.category', 'proctoringLogs' => fn($q3) => $q3->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])->orderBy('created_at', 'desc')])
                    ->withCount(['proctoringLogs as violations_count' => fn($q2) => $q2->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])]);
                };
            }

            $participants = $query->select(['users.id', 'users.name', 'users.email', 'users.created_at', 'exam_attempts.id as attempt_id'])
                ->with($withRelations)
                ->paginate($perPage);
            
            // Add category analysis only if needed
            if (!$request->query('simple')) {
                $participants->getCollection()->transform(function ($user) {
                    if ($user->latestExamAttempt && $user->latestExamAttempt->relationLoaded('answers')) {
                        $analysis = [];
                        foreach ($user->latestExamAttempt->answers as $ans) {
                            $catName = $ans->question->category->name ?? 'Tanpa Kategori';
                            if (!isset($analysis[$catName])) {
                                $analysis[$catName] = ['correct' => 0, 'total' => 0];
                            }
                            $analysis[$catName]['total']++;
                            if ($ans->is_correct) $analysis[$catName]['correct']++;
                        }
                        $user->latestExamAttempt->category_analysis = $analysis;
                        unset($user->latestExamAttempt->answers);
                    }
                    return $user;
                });
            }
            
            return response()->json($participants);
        } catch (\Exception $e) {
            \Log::error('getParticipants error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat peserta: ' . $e->getMessage()], 500);
        }
    }

    public function getProctoringLogs(Request $request) {
        $perPage = $request->query('per_page', 20);
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $status  = $request->query('status');
        $search  = $request->query('search');

        $q = ProctoringLog::with(['attempt.user', 'media']);

        // Filter Status
        if ($status && $status !== 'all') {
            if ($status === 'window_blur') {
                $q->where(function($query) {
                    $query->where('event_type', 'window_blur')
                          ->orWhere('event_type', 'window_blur_start')
                          ->orWhere('event_type', 'Meninggalkan Tab'); // Legacy support
                });
            } elseif ($status === 'tab_switch') {
                $q->where(function($query) {
                    $query->where('event_type', 'tab_switch')
                          ->orWhere('event_type', 'Meninggalkan Tab'); // Legacy support
                });
            } else {
                $q->where('event_type', $status);
            }
        }

        // Filter Search
        if ($search) {
            $q->whereHas('attempt.user', fn($userQ) => 
                $userQ->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")
            );
        }

        // Sorting
        if ($sortKey === 'name') {
            $q->join('exam_attempts', 'proctoring_logs.exam_attempt_id', '=', 'exam_attempts.id')
              ->join('users', 'exam_attempts.user_id', '=', 'users.id')
              ->select('proctoring_logs.*') // Hindari ambigu kolom id
              ->orderBy('users.name', $sortDir);
        } elseif ($sortKey === 'event_type') {
            $q->orderBy('event_type', $sortDir);
        } else {
            $q->orderBy('created_at', $sortDir);
        }

        return response()->json($q->paginate($perPage));
    }

    public function getProctoringSummary(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search  = $request->query('search');
        $sortKey = $request->query('sort_key', 'updated_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $query = ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']))
            ->with(['user'])
            ->withCount(['proctoringLogs as violations_count' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])])
            ->with(['proctoringLogs' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])->orderBy('created_at', 'desc')]);

        if ($search) {
            $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->select('exam_attempts.*')->orderBy('users.name', $sortDir);
        } elseif ($sortKey === 'violations_count') {
            $query->orderBy('violations_count', $sortDir);
        } else {
            $query->orderBy('updated_at', $sortDir);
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
            ->with(['proctoringLogs' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])->orderBy('created_at', 'desc')])
            ->withCount(['proctoringLogs as violations_count' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])])
            ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
            ->withCount('answers as total_questions')
            ->whereIn('status', ['submitted', 'forced_submitted']);

        if ($search) {
            $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        if ($status === 'clean') {
            $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
        } elseif ($status === 'violation') {
            $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
        }

        if ($sortKey === 'name') {
            $query->join('users', 'exam_attempts.user_id', '=', 'users.id')->select('exam_attempts.*')->orderBy('users.name', $sortDir);
        } elseif ($sortKey === 'duration') {
            $query->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . $sortDir);
        } elseif ($sortKey === 'newest' || $sortKey === 'oldest') {
            $query->orderBy('submitted_at', $sortDir);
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
        if ($request->query('simple')) {
            return response()->json(Category::select('id', 'name')->orderBy('name')->get());
        }

        $sortKey = $request->query('sort_key', 'avg_score');
        $sortDir = $request->query('sort_dir', 'desc');
        $search  = $request->query('search');
        
        $query = Category::withCount('questions')
            ->with(['questions' => fn($q) => $q->select('id', 'category_id', 'question_text')])
            ->withAvg(['questions as avg_score' => fn($q) => $q->join('exam_answers', 'questions.id', '=', 'exam_answers.question_id')->where('exam_answers.is_correct', true)->select(DB::raw('COALESCE(AVG(points), 0)'))], 'points');

        if ($search) {
            $query->where('name', 'like', "%{$search}%");
        }

        if ($sortKey === 'name') {
            $query->orderBy('name', $sortDir);
        } elseif ($sortKey === 'questions_count') {
            $query->orderBy('questions_count', $sortDir);
        } else {
            $query->orderBy('avg_score', $sortDir);
        }

        return response()->json($query->get());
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

    public function getQuestions(Request $request) {
        $search = $request->query('search');
        $query = Question::with('category', 'options');
        
        if ($search) {
            $query->where('question_text', 'like', "%{$search}%");
        }
        
        return response()->json($query->get());
    }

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

    public function getAccessCodes(Request $request) { 
        $search = $request->query('search');
        $query = AccessCode::query();

        if ($search) {
            $query->where('code', 'like', "%{$search}%");
        }

        return response()->json($query->orderBy('created_at', 'desc')->get()); 
    }

    public function storeAccessCode(Request $request) { return response()->json(AccessCode::create($request->all()), 201); }

    // Update Access Code
    public function updateAccessCode(Request $request, $id) {
        $code = AccessCode::findOrFail($id);
        
        $request->validate([
            'code' => 'required|string|unique:access_codes,code,' . $id,
            'duration' => 'required|integer|min:1',
            'usage_limit' => 'nullable|integer|min:0',
            'start_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:start_at',
        ]);

        $code->update($request->all());
        
        $this->logActivity('UPDATE', 'AccessCode', "Updated access code '{$code->code}'");
        
        return response()->json($code);
    }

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

    public function sendAccessCode(Request $request) {
        $request->validate(['access_code_id' => 'required|exists:access_codes,id']);
        
        $code = AccessCode::findOrFail($request->access_code_id);
        
        if (!$code->is_active) {
            return response()->json(['message' => 'Kode akses tidak aktif. Harap aktifkan terlebih dahulu.'], 422);
        }

        // Cari user yang sudah verifikasi email
        $eligibleUsers = User::where('role', 'user')
            ->whereNotNull('email_verified_at')
            ->pluck('id');

        if ($eligibleUsers->isEmpty()) {
            return response()->json(['message' => 'Tidak ada peserta yang memenuhi syarat (email terverifikasi) untuk dikirimi kode.'], 422);
        }

        // Dispatch Job
        \App\Jobs\SendAccessCodeJob::dispatch($code, $eligibleUsers->toArray());

        return response()->json(['message' => "Proses pengiriman dimulai untuk {$eligibleUsers->count()} peserta."]);
    }

    public function getAdmins(Request $request) { 
        $search = $request->query('search');
        $query = User::where('role', 'admin');

        if ($search) {
            $query->where(fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        return response()->json($query->get()); 
    }

    public function getAuditLogs(Request $request)
    {
        $perPage = $request->query('per_page', 20);
        $search = $request->query('search');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $query = \App\Models\ActivityLog::with('user');

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('action', 'like', "%{$search}%")
                  ->orWhere('target', 'like', "%{$search}%")
                  ->orWhere('details', 'like', "%{$search}%")
                  ->orWhereHas('user', fn($uq) => $uq->where('name', 'like', "%{$search}%"));
            });
        }

        // Sorting logic
        if ($sortKey === 'user_name') {
            $query->join('users', 'activity_logs.user_id', '=', 'users.id')
                  ->select('activity_logs.*')
                  ->orderBy('users.name', $sortDir);
        } else {
            $query->orderBy($sortKey, $sortDir);
        }

        return response()->json($query->paginate($perPage));
    }

    public function storeAdmin(Request $request) {
        $request->validate(['name' => 'required', 'email' => 'required|email|unique:users', 'password' => 'required|min:8']);
        $admin = User::create(['name'=>$request->name, 'email'=>$request->email, 'password'=>bcrypt($request->password), 'role'=>'admin', 'email_verified_at'=>now()]);
        $this->logActivity('CREATE', 'Admin', "Created admin account for '{$admin->name}'");
        return response()->json($admin, 201);
    }

    public function updateAdmin(Request $request, $id) {
        $admin = User::where('role', 'admin')->findOrFail($id);
        
        $request->validate([
            'name' => 'required',
            'email' => 'required|email|unique:users,email,'.$id,
            'password' => 'nullable|min:8'
        ]);

        $shouldRevoke = false;
        
        // Jika email diubah, cabut sesi
        if ($admin->email !== $request->email) {
            $shouldRevoke = true;
        }

        // Jika password diisi (diubah), cabut sesi
        if ($request->filled('password')) {
            $shouldRevoke = true;
            $admin->password = bcrypt($request->password);
        }

        $admin->name = $request->name;
        $admin->email = $request->email;
        $admin->save();

        if ($shouldRevoke) {
            // Hapus semua token aktif admin ini agar force logout
            $admin->tokens()->delete();
            $this->logActivity('UPDATE', 'Admin', "Updated credentials for '{$admin->name}' and revoked active sessions.");
        } else {
            $this->logActivity('UPDATE', 'Admin', "Updated info for '{$admin->name}'");
        }

        return response()->json($admin);
    }

    public function deleteAdmin($id) { 
        $admin = User::where('role', 'admin')->findOrFail($id);
        $name = $admin->name;
        $admin->tokens()->delete();
        $admin->delete(); 
        $this->logActivity('DELETE', 'Admin', "Deleted admin account '{$name}'");
        return response()->json(['message' => 'Dihapus.']); 
    }

    public function resetAttempt($id)
    {
        try {
            DB::beginTransaction();
            $attempt = ExamAttempt::findOrFail($id);
            $userName = $attempt->user->name ?? 'Peserta';
            
            // Hapus Log & Media secara manual untuk keamanan
            foreach ($attempt->proctoringLogs as $log) {
                foreach ($log->media as $media) {
                    if ($media->file_path && \Storage::disk('public')->exists($media->file_path)) {
                        \Storage::disk('public')->delete($media->file_path);
                    }
                    $media->delete();
                }
                $log->delete();
            }

            // Hapus jawaban
            $attempt->answers()->delete();
            
            // Hapus attempt utama
            $attempt->delete();

            DB::commit();
            $this->logActivity('RESET', 'Participant', "Reset exam attempt for '$userName'");
            return response()->json(['message' => 'Sesi berhasil direset.']);
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('resetAttempt error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal mereset sesi: ' . $e->getMessage()], 500);
        }
    }

    public function deleteParticipant($id)
    {
        try {
            $user = User::where('role', 'user')->findOrFail($id);
            $name = $user->name;

            // Hapus semua data terkait jika belum cascade di DB
            $user->tokens()->delete();
            // ExamAttempts akan dihandle oleh DB Cascade jika ada, atau bisa dihapus manual seperti resetAttempt jika perlu
            // Tapi User::delete() biasanya cukup jika foreign key cascade.
            // Namun untuk amannya kita bisa hapus attempt dulu jika ada logic khusus.
            
            $user->delete();
            
            $this->logActivity('DELETE', 'Participant', "Deleted participant '$name'");
            return response()->json(['message' => 'Peserta berhasil dihapus permanen.']);
        } catch (\Exception $e) {
            \Log::error('deleteParticipant error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menghapus peserta: ' . $e->getMessage()], 500);
        }
    }

    public function bulkAction(Request $request) {
        $ids = $request->ids;
        match ($request->target) {
            'participants' => $request->type === 'delete' ? User::whereIn('id', $ids)->delete() : ExamAttempt::whereIn('user_id', $ids)->delete(),
            'questions'    => Question::whereIn('id', $ids)->delete(),
            'categories'   => Category::whereIn('id', $ids)->delete(),
            'access-codes' => AccessCode::whereIn('id', $ids)->delete(),
            'violations'   => ProctoringLog::whereIn('id', $ids)->delete(),
            'proctoring-summary' => ExamAttempt::whereIn('id', $ids)->delete(),
            default        => null
        };
        return response()->json(['message' => 'Berhasil.']);
    }

    public function getAllIds(Request $request)
    {
        $target = $request->query('target');
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $category_id = $request->query('category_id', 'all');

        $query = match ($target) {
            'participants' => User::where('role', 'user'),
            'questions'    => Question::query(),
            'categories'   => Category::query(),
            'access-codes' => AccessCode::query(),
            'admins'       => User::where('role', 'admin'),
            'violations'   => ProctoringLog::query(),
            'proctoring-summary' => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])),
            'results'      => ExamAttempt::whereHas('user', fn($q) => $q->where('role', 'user'))->whereIn('status', ['submitted', 'forced_submitted']),
            default        => null
        };

        if (!$query) return response()->json(['message' => 'Invalid target'], 400);

        // Terapkan Filter yang sama dengan list data biasa
        if ($search) {
            if ($target === 'participants' || $target === 'admins' || $target === 'results') {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            } elseif ($target === 'proctoring-summary') {
                $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            } elseif ($target === 'questions') {
                $query->where('question_text', 'like', "%{$search}%");
            } elseif ($target === 'categories') {
                $query->where('name', 'like', "%{$search}%");
            } elseif ($target === 'access-codes') {
                $query->where('code', 'like', "%{$search}%");
            }
        }

        // Filter khusus per target
        if ($target === 'results' && $status !== 'all') {
            if ($status === 'clean') {
                $query->whereDoesntHave('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
            } elseif ($status === 'violation') {
                $query->whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']));
            }
        }

        if ($target === 'violations' && $status !== 'all') {
            $query->where('event_type', $status);
        }

        if ($target === 'proctoring-summary' && $status !== 'all') {
            $query->whereHas('proctoringLogs', fn($q) => $q->where('event_type', $status));
        }

        if ($target === 'questions' && $category_id !== 'all') {
            $query->where('category_id', $category_id);
        }

        if ($target === 'access-codes' && $status !== 'all') {
            $now = now();
            match ($status) {
                'active'   => $query->where('is_active', true)->where(fn($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $now))->whereRaw('(usage_limit = 0 OR usage_count < usage_limit)'),
                'inactive' => $query->where('is_active', false),
                'expired'  => $query->where('expires_at', '<=', $now),
                'full'     => $query->where('usage_limit', '>', 0)->whereColumn('usage_count', '>=', 'usage_limit'),
                default    => null
            };
        }

        if ($target === 'participants' && $status !== 'all') {
            $query->leftJoin('exam_attempts', function($join) {
                $join->on('users.id', '=', 'exam_attempts.user_id')
                     ->whereRaw('exam_attempts.id = (SELECT MAX(id) FROM exam_attempts WHERE user_id = users.id)');
            });
            match ($status) {
                'in_progress' => $query->where('exam_attempts.status', 'in_progress'),
                'submitted'   => $query->whereIn('exam_attempts.status', ['submitted', 'forced_submitted', 'cheated']),
                'violation'   => $query->whereExists(fn($sub) => $sub->select(DB::raw(1))->from('proctoring_logs')->whereRaw('proctoring_logs.exam_attempt_id = exam_attempts.id')->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])),
                'idle'        => $query->whereNull('exam_attempts.id'),
                default       => null
            };
        }

        // Ambil hanya kolom ID saja
        $idColumn = match ($target) {
            'participants' => 'users.id',
            'proctoring-summary' => 'exam_attempts.id',
            default        => $query->getModel()->getTable() . '.id'
        };

        if ($target === 'proctoring-summary') {
            $ids = $query->pluck($idColumn);
        } else {
            $ids = $query->pluck($idColumn);
        }
        
        return response()->json($ids);
    }

    public function getSettings()
    {
        $settings = \App\Models\Setting::all()->pluck('value', 'key');
        // Ensure default for is_exam_active
        if (!isset($settings['is_exam_active'])) {
            $settings['is_exam_active'] = true;
        } else {
            $settings['is_exam_active'] = filter_var($settings['is_exam_active'], FILTER_VALIDATE_BOOLEAN);
        }
        return response()->json($settings);
    }

    public function updateSettings(Request $request)
    {
        foreach ($request->all() as $key => $value) {
            $type = is_bool($value) ? 'boolean' : (is_array($value) ? 'json' : 'string');
            \App\Models\Setting::setValue($key, $value, $type);
        }
        
        $this->logActivity('UPDATE', 'Settings', "Updated global settings");
        
        return response()->json(['message' => 'Pengaturan berhasil diperbarui.']);
    }

    public function getNotifications(Request $request)
    {
        $lastRead = $request->user()->notifications_read_at;

        // Map technical event types to Indonesian
        $eventMap = [
            'tab_switch' => 'berpindah tab browser',
            'fullscreen_exit' => 'keluar dari mode layar penuh',
            'window_blur' => 'membuka aplikasi lain',
            'face_not_detected' => 'wajah tidak terdeteksi di kamera',
            'multiple_faces_detected' => 'terdeteksi lebih dari satu orang',
            'copy_paste_detected' => 'mencoba menyalin/menempel teks',
            'periodic_snapshot' => 'snapshot rutin'
        ];

        // Ambil 10 pelanggaran terbaru (HANYA dari role 'user')
        $violations = ProctoringLog::with('attempt.user')
            ->whereHas('attempt.user', fn($q) => $q->where('role', 'user'))
            ->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get()
            ->map(function($v) use ($lastRead, $eventMap) {
                $eventDesc = $eventMap[$v->event_type] ?? $v->event_type;
                $pName = $v->attempt->user->name ?? 'Peserta';
                return [
                    'id' => 'v-'.$v->id,
                    'type' => 'violation',
                    'title' => 'Indikasi Kecurangan',
                    'message' => "<strong>$pName</strong> terdeteksi " . $eventDesc,
                    'time' => $v->created_at,
                    'is_read' => $lastRead ? $v->created_at->lessThanOrEqualTo($lastRead) : false,
                    'url' => '/admin/violations?search=' . urlencode($pName) . '&status=' . $v->event_type
                ];
            });

        // Ambil 5 aktivitas sistem terbaru
        $activities = \App\Models\ActivityLog::with('user')->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function($a) use ($lastRead) {
                $adminName = $a->user->name ?? 'Sistem';
                
                // Pemetaan istilah teknis ke Bahasa Indonesia
                $actionMap = [
                    'CREATE' => 'membuat',
                    'UPDATE' => 'memperbarui',
                    'DELETE' => 'menghapus',
                    'TOGGLE' => 'mengubah status',
                    'SEND'   => 'mengirim',
                    'LOGIN'  => 'masuk ke sistem',
                    'LOGOUT' => 'keluar dari sistem',
                    'RESET'  => 'mereset',
                    'EXPORT' => 'mengekspor data',
                    'IMPORT' => 'mengimpor data',
                ];

                $targetMap = [
                    'Category'    => 'kategori',
                    'Question'    => 'soal',
                    'AccessCode'  => 'kode akses',
                    'Participant' => 'peserta',
                    'Settings'    => 'pengaturan',
                    'Admin'       => 'admin',
                    'ExamResults' => 'hasil ujian',
                    'Violation'   => 'laporan pelanggaran',
                    'AuditLog'    => 'log aktivitas',
                ];

                $actionIndo = $actionMap[$a->action] ?? strtolower($a->action);
                $targetIndo = $targetMap[$a->target] ?? strtolower($a->target);
                
                // Format Pesan Dasar: "Zaki membuat kategori"
                $message = "<strong>$adminName</strong> $actionIndo $targetIndo";
                $searchKeyword = $adminName; // Default search keyword

                // Jika ada detail spesifik, kita coba parse agar lebih natural
                if ($a->details && !is_array(json_decode($a->details))) {
                    $detail = $a->details;
                    
                    // Pola 1: "Created category 'Nama'" atau "Created 'Nama'"
                    if (stripos($detail, "created") !== false && str_contains($detail, "'")) {
                        // Ambil teks di dalam tanda kutip
                        preg_match("/'([^']+)'/", $detail, $matches);
                        $item = $matches[1] ?? str_replace(["Created '", "created '", "'"], "", $detail);
                        $message = "<strong>$adminName</strong> membuat $targetIndo: <strong>'$item'</strong>";
                        $searchKeyword = $item; // Cari itemnya langsung
                    }
                    // Pola 2: "Updated category 'Nama'"
                    else if (stripos($detail, "updated") !== false && str_contains($detail, "'")) {
                         preg_match("/'([^']+)'/", $detail, $matches);
                         $item = $matches[1] ?? '';
                         $message = "<strong>$adminName</strong> memperbarui $targetIndo: <strong>'$item'</strong>";
                         $searchKeyword = $item;
                    }
                    // Pola 3: "Updated global settings" (case-insensitive)
                    else if (stripos($detail, "updated global settings") !== false) {
                        $message = "<strong>$adminName</strong> memperbarui pengaturan global sistem";
                    }
                    // Pola 4: "Deleted..."
                    else if (stripos($detail, "deleted") !== false) {
                        $message = "<strong>$adminName</strong> menghapus $targetIndo";
                    }
                    // Fallback: Tampilkan detail apa adanya jika tidak terpola
                    else {
                        // Bersihkan kata "administrator: " jika ada di awal string
                        $cleanDetail = preg_replace('/^administrator:\s*/i', '', $detail);
                        $message = "<strong>$adminName</strong>: $cleanDetail";
                    }
                }

                return [
                    'id' => 'a-'.$a->id,
                    'type' => 'system',
                    'title' => 'Aktivitas Sistem',
                    'message' => $message,
                    'time' => $a->created_at,
                    'is_read' => $lastRead ? $a->created_at->lessThanOrEqualTo($lastRead) : false,
                    'url' => '/admin/audit-logs?search=' . urlencode($searchKeyword)
                ];
            });

        // Gabungkan dan urutkan berdasarkan waktu terbaru
        $notifications = $violations->concat($activities)->sortByDesc('time')->values()->take(15);

        return response()->json([
            'unread_count' => $notifications->where('is_read', false)->count(),
            'items' => $notifications
        ]);
    }

    public function markNotificationsRead(Request $request)
    {
        // Gunakan addSecond() untuk memastikan semua log saat ini tercakup (menghindari isu milidetik database)
        $request->user()->update(['notifications_read_at' => now()->addSecond()]);
        return response()->json(['message' => 'Notifikasi ditandai sebagai dibaca.']);
    }

    public function getQueueStatus() { return response()->json(['active_jobs' => DB::table('jobs')->count()]); }
    
    public function sendBatchResults() {
        if (!extension_loaded('gd')) {
            return response()->json(['message' => 'GAGAL: Ekstensi PHP GD tidak aktif di server. Mohon aktifkan "extension=gd" di php.ini agar PDF dapat dibuat.'], 500);
        }

        if (!ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->exists()) return response()->json(['message' => 'Tidak ada data ujian selesai untuk dikirim.'], 404);
        
        \App\Jobs\SendExamResultsJob::dispatch();
        return response()->json(['message' => 'Proses dimulai.']);
    }

    public function exportExamResults()
    {
        try {
            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Hasil Ujian Peserta');

            // Header yang lebih informatif
            $headers = [
                'A1' => 'No',
                'B1' => 'Nama Peserta',
                'C1' => 'Email',
                'D1' => 'Waktu Mulai',
                'E1' => 'Waktu Selesai',
                'F1' => 'Durasi (Menit)',
                'G1' => 'Skor Akhir',
                'H1' => 'Status Pengumpulan', // Diubah agar tidak ambigu
                'I1' => 'Total Indikasi',
                'J1' => 'Pindah Tab',         // Detail Pelanggaran
                'K1' => 'Wajah Hilang',       // Detail Pelanggaran
                'L1' => 'Wajah Ganda',        // Detail Pelanggaran
            ];

            $headerStyle = [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                'fill' => [
                    'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4F46E5'] // Indigo-600
                ]
            ];

            foreach ($headers as $cell => $text) {
                $sheet->setCellValue($cell, $text);
                $sheet->getStyle($cell)->applyFromArray($headerStyle);
            }

            // Ambil data hasil ujian beserta detail log pelanggaran
            $attempts = ExamAttempt::whereHas('user', fn($q) => $q->where('role', 'user'))
                ->whereIn('status', ['submitted', 'forced_submitted'])
                ->with(['user'])
                ->with(['proctoringLogs' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])]) // Load logs untuk dihitung manual
                ->orderBy('score', 'desc')
                ->orderBy('submitted_at', 'asc')
                ->get();

            $row = 2;
            foreach ($attempts as $index => $at) {
                $duration = $at->started_at && $at->submitted_at ? round($at->started_at->diffInSeconds($at->submitted_at) / 60, 1) : 0;
                
                $statusIndo = match($at->status) {
                    'submitted'        => 'Selesai Normal',
                    'forced_submitted' => 'Waktu Habis',
                    default            => $at->status
                };

                // Hitung detail pelanggaran
                $logs = $at->proctoringLogs;
                $totalViolations = $logs->count();
                
                // Kelompokkan jenis pelanggaran
                $tabSwitch = $logs->whereIn('event_type', ['tab_switch', 'window_blur', 'Meninggalkan Tab'])->count();
                $faceMissing = $logs->where('event_type', 'face_not_detected')->count();
                $multipleFaces = $logs->where('event_type', 'multiple_faces_detected')->count();

                $sheet->setCellValue('A' . $row, $index + 1);
                $sheet->setCellValue('B' . $row, $at->user->name);
                $sheet->setCellValue('C' . $row, $at->user->email);
                $sheet->setCellValue('D' . $row, $at->started_at?->format('d/m/Y H:i:s') ?? '-');
                $sheet->setCellValue('E' . $row, $at->submitted_at?->format('d/m/Y H:i:s') ?? '-');
                $sheet->setCellValue('F' . $row, $duration);
                $sheet->setCellValue('G' . $row, $at->score);
                $sheet->setCellValue('H' . $row, $statusIndo);
                
                // Bagian Integritas
                $sheet->setCellValue('I' . $row, $totalViolations > 0 ? $totalViolations : 0);
                $sheet->setCellValue('J' . $row, $tabSwitch);
                $sheet->setCellValue('K' . $row, $faceMissing);
                $sheet->setCellValue('L' . $row, $multipleFaces);

                // Styling Kondisional
                if ($totalViolations > 0) {
                    // Highlight baris merah tipis jika ada pelanggaran
                    $sheet->getStyle('A' . $row . ':L' . $row)->getFill()
                        ->setFillType(\PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID)
                        ->getStartColor()->setARGB('FFFEE2E2'); // Light Red
                }
                
                $row++;
            }

            foreach (range('A', 'L') as $col) {
                $sheet->getColumnDimension($col)->setAutoSize(true);
            }

            // Center alignment
            $sheet->getStyle('A2:A' . ($row - 1))->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle('D2:L' . ($row - 1))->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

            $writer = new Xlsx($spreadsheet);
            $filename = 'Rekap_Hasil_Ujian_' . date('Y-m-d_His') . '.xlsx';

            return response()->streamDownload(function() use ($writer) {
                $writer->save('php://output');
            }, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Cache-Control' => 'max-age=0',
            ]);
        } catch (\Exception $e) {
            \Log::error('Exam Result Export Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal mengekspor data. Terjadi kesalahan sistem.'], 500);
        }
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
                'J1' => 'Waktu Selesai',
                'K1' => 'Bukti Utama (Link)' // Kolom Baru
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

            // Ambil data attempt yang memiliki pelanggaran (HANYA PESERTA BIASA)
            $attempts = ExamAttempt::whereHas('user', function($q) {
                    $q->where('role', 'user');
                })
                ->whereHas('proctoringLogs', function($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                })
                ->with(['user', 'proctoringLogs' => function($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
                      ->with('media'); // Load media relationship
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

                // Cari bukti visual pertama yang signifikan
                $evidenceLink = '-';
                $evidenceLog = $logs->where('media_path', '!=', null)->first();
                if ($evidenceLog) {
                    // Generate full URL (assuming using standard storage link)
                    // Pastikan APP_URL di .env sudah benar (misal: https://api.heco.com)
                    $evidenceLink = asset('storage/' . $evidenceLog->media_path);
                }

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
                
                if ($evidenceLink !== '-') {
                    $sheet->setCellValue('K' . $row, 'Lihat Bukti');
                    $sheet->getCell('K' . $row)->getHyperlink()->setUrl($evidenceLink);
                    $sheet->getStyle('K' . $row)->getFont()->getColor()->setARGB(\PhpOffice\PhpSpreadsheet\Style\Color::COLOR_BLUE);
                    $sheet->getStyle('K' . $row)->getFont()->setUnderline(true);
                } else {
                    $sheet->setCellValue('K' . $row, '-');
                }
                
                $row++;
            }

            foreach (range('A', 'K') as $col) {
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
            return response()->json(['message' => 'Gagal mengekspor data. Terjadi kesalahan sistem.'], 500);
        }
    }
}