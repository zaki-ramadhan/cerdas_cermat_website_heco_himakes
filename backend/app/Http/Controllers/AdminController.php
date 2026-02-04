<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\Category;
use App\Models\AccessCode;
use App\Models\ProctoringLog;
use App\Models\ExamAnswer;
use App\Models\ActivityLog;
use App\Jobs\NotifyAndDeleteParticipantJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    use \App\Traits\LogsActivity;

    public function getDashboardStats(Request $request)
    {
        try {
            // Gunakan Cache selama 1 menit untuk meringankan beban database
            // Admin sering melakukan auto-refresh, sehingga cache sangat efektif di sini.
            $stats = \Illuminate\Support\Facades\Cache::remember('admin_dashboard_stats', 60, function () {
                return [
                    'total_participants' => User::where('role', 'user')->count(),
                    'active_exams'       => ExamAttempt::where('status', 'in_progress')->count(),
                    'completed_exams'    => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->count(),
                    'total_questions'    => Question::count(),
                    'violation_count'    => ProctoringLog::whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
                        ->distinct()->count('exam_attempt_id'),
                    'average_score'      => round(ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])->avg('score') ?? 0, 1),
                ];
            });

            // Data yang sifatnya personal atau dinamis per role tetap diluar cache global
            if ($request->user()->role === 'super_admin') {
                $stats['total_admins'] = User::where('role', 'admin')->count();
                $stats['total_logs']   = ActivityLog::count();
                // Recent logs tidak di-cache agar admin bisa melihat aksi terbaru seketika
                $stats['recent_logs']  = ActivityLog::with('user:id,name')->latest()->take(5)->get();
            }

            return response()->json($stats);
        } catch (\Exception $e) {
            \Log::error('DashboardStats Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }

    public function getParticipants(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $status  = $request->query('status', 'all');
            $sortKey = $request->query('sort_key', 'created_at');

            $query = User::where('role', 'user');

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($status !== 'all') {
                if ($status === 'idle') {
                    $query->whereDoesntHave('examAttempts');
                } elseif ($status === 'violation') {
                    $query->whereHas('examAttempts', function ($q) {
                        $q->whereHas('proctoringLogs', function ($sq) {
                            $sq->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                        });
                    });
                } else {
                    $query->whereHas('examAttempts', function ($q) use ($status) {
                        $q->where('status', $status);
                    });
                }
            }

            // Eager Load data ujian terakhir
            $query->with(['latestExamAttempt' => function ($q) {
                $q->select('exam_attempts.id', 'exam_attempts.user_id', 'exam_attempts.status', 'exam_attempts.score', 'exam_attempts.submitted_at', 'exam_attempts.access_code_id')
                    ->with('accessCode:id,code');
            }]);

            // OPTIMASI: Hitung violations dengan LEFT JOIN (lebih cepat dari nested whereHas)
            // Hanya hitung jika benar-benar perlu (status=violation)
            if ($status === 'violation' || $status === 'all') {
                $query->withCount(['examAttempts as violations_count' => function ($q) {
                    $q->whereHas('proctoringLogs', function ($sq) {
                        $sq->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                    });
                }]);
            }

            $sortDir = ($sortKey === 'oldest' || $sortKey === 'az' || $sortKey === 'score_asc') ? 'asc' : 'desc';

            if (in_array($sortKey, ['score_desc', 'score_asc'])) {
                $query->addSelect([
                    'latest_score' => ExamAttempt::select('score')
                        ->whereColumn('exam_attempts.user_id', 'users.id')
                        ->latest('id')
                        ->limit(1)
                ])->orderBy('latest_score', $sortDir);
            } else {
                $sortField = match ($sortKey) {
                    'az', 'za' => 'name',
                    'updated_at' => 'updated_at',
                    default => 'created_at',
                };
                $query->orderBy($sortField, $sortDir);
            }

            $participants = $query->paginate($perPage);

            // Ensure violations_count exists for UI compatibility
            $participants->getCollection()->transform(function ($user) {
                $user->violations_count = $user->violations_count ?? 0;
                if (isset($user->latest_score)) {
                    $user->latest_score = $user->latest_score ?? 0;
                }
                return $user;
            });

            return response()->json($participants);
        } catch (\Exception $e) {
            \Log::error('Participants Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat data peserta'], 500);
        }
    }

    public function getExamResults(Request $request)
    {
        try {
            $perPage = $request->query('per_page', 10);
            $search  = $request->query('search');
            $sortKey = $request->query('sort_key', 'score');
            $sortDir = $request->query('sort_dir', 'desc');
            $status  = $request->query('status', 'all');

            $query = ExamAttempt::whereIn('status', ['submitted', 'forced_submitted'])
                ->with(['user:id,name,email'])
                ->withCount(['answers as correct_count' => fn($q) => $q->where('is_correct', true)])
                ->withCount('answers as total_questions')
                ->withCount(['proctoringLogs as violations_count' => function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                }]);

            if ($search) $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%"));

            if ($status === 'clean') {
                $query->whereDoesntHave('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            } elseif ($status === 'violation') {
                $query->whereHas('proctoringLogs', function ($q) {
                    $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            }

            // Subquery untuk menghitung ranking dengan Tie-Breaker:
            // 1. Score (paling tinggi)
            // 2. Durasi (paling cepat)
            // 3. Waktu Submit (paling awal)
            $rankSub = ExamAttempt::query()
                ->from('exam_attempts as ea2')
                ->selectRaw('COUNT(*) + 1')
                ->whereIn('ea2.status', ['submitted', 'forced_submitted'])
                ->where(function ($q) {
                    $q->whereColumn('ea2.score', '>', 'exam_attempts.score')
                        ->orWhere(function ($q2) {
                            $q2->whereColumn('ea2.score', '=', 'exam_attempts.score')
                                ->whereRaw('TIMESTAMPDIFF(SECOND, ea2.started_at, ea2.submitted_at) < TIMESTAMPDIFF(SECOND, exam_attempts.started_at, exam_attempts.submitted_at)');
                        })
                        ->orWhere(function ($q3) {
                            $q3->whereColumn('ea2.score', '=', 'exam_attempts.score')
                                ->whereRaw('TIMESTAMPDIFF(SECOND, ea2.started_at, ea2.submitted_at) = TIMESTAMPDIFF(SECOND, exam_attempts.started_at, exam_attempts.submitted_at)')
                                ->whereColumn('ea2.submitted_at', '<', 'exam_attempts.submitted_at');
                        });
                });

            if ($search) {
                $rankSub->join('users as u2', 'ea2.user_id', '=', 'u2.id')
                    ->where('u2.name', 'like', "%{$search}%");
            }

            if ($status === 'clean') {
                $rankSub->whereNotExists(function ($q) {
                    $q->selectRaw(1)
                        ->from('proctoring_logs as pl')
                        ->whereColumn('pl.exam_attempt_id', 'ea2.id')
                        ->whereNotIn('pl.event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            } elseif ($status === 'violation') {
                $rankSub->whereExists(function ($q) {
                    $q->selectRaw(1)
                        ->from('proctoring_logs as pl')
                        ->whereColumn('pl.exam_attempt_id', 'ea2.id')
                        ->whereNotIn('pl.event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                });
            }

            $query->selectSub($rankSub, 'rank_position');

            if ($sortKey === 'name') {
                $query->join('users', 'exam_attempts.user_id', '=', 'users.id')
                    ->orderBy('users.name', $sortDir)
                    ->select('exam_attempts.*');
            } elseif ($sortKey === 'duration') {
                $query->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ' . ($sortDir === 'asc' ? 'asc' : 'desc'));
            } elseif ($sortKey === 'score') {
                // Sorting score sekarang mengikuti kriteria ranking (Tie-Break)
                $query->orderBy('score', $sortDir)
                    ->orderByRaw('TIMESTAMPDIFF(SECOND, started_at, submitted_at) ASC')
                    ->orderBy('submitted_at', 'ASC');
            } else {
                // Fallback untuk 'newest', 'oldest', atau key lainnya agar tidak error 500
                $column = match ($sortKey) {
                    'newest', 'latest' => 'submitted_at',
                    'oldest' => 'submitted_at',
                    'submitted_at' => 'submitted_at',
                    default => 'submitted_at'
                };
                $query->orderBy($column, $sortDir);
            }

            $results = $query->paginate($perPage);
            $results->getCollection()->transform(function ($item, $index) use ($results) {
                $item->duration_minutes = $item->started_at && $item->submitted_at ? round($item->started_at->diffInSeconds($item->submitted_at) / 60, 1) : 0;
                if (isset($item->rank_position)) {
                    $item->rank = $item->rank_position;
                }
                return $item;
            });

            return response()->json($results);
        } catch (\Exception $e) {
            \Log::error('Results Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }

    public function getExamResultDetail($id)
    {
        try {
            $result = ExamAttempt::with([
                'user:id,name,email',
                'proctoringLogs.media'
            ])->findOrFail($id);

            return response()->json($result);
        } catch (\Exception $e) {
            \Log::error('ExamResult Detail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal memuat detail hasil ujian'], 500);
        }
    }

    public function getCategories(Request $request)
    {
        try {
            // Simple mode untuk dropdown (hanya id dan name)
            if ($request->query('simple')) {
                $cacheKey = 'categories_simple_list';
                $categories = \Illuminate\Support\Facades\Cache::remember($cacheKey, 300, function () {
                    return Category::select('id', 'name')->orderBy('name')->get();
                });
                return response()->json($categories);
            }

            // Full mode dengan statistik
            $search = $request->query('search');
            $sortKey = $request->query('sort_key', 'newest');
            $sortDir = $request->query('sort_dir', 'desc');

            $categoriesQuery = Category::query()
                ->leftJoin('questions', 'categories.id', '=', 'questions.category_id')
                ->leftJoin('exam_answers', 'questions.id', '=', 'exam_answers.question_id')
                ->select(
                    'categories.id',
                    'categories.name',
                    'categories.description',
                    'categories.created_at',
                    'categories.updated_at'
                )
                ->selectRaw('COUNT(DISTINCT questions.id) as questions_count')
                ->selectRaw('COUNT(exam_answers.id) as total_answers')
                ->selectRaw('SUM(CASE WHEN exam_answers.is_correct = 1 THEN 1 ELSE 0 END) as correct_answers')
                ->selectRaw("CASE WHEN COUNT(exam_answers.id) = 0 THEN 0 ELSE ROUND(SUM(CASE WHEN exam_answers.is_correct = 1 THEN 1 ELSE 0 END) / COUNT(exam_answers.id) * 100, 1) END as success_rate")
                ->groupBy(
                    'categories.id',
                    'categories.name',
                    'categories.description',
                    'categories.created_at',
                    'categories.updated_at'
                );

            if ($search) {
                $categoriesQuery->where('categories.name', 'like', "%{$search}%");
            }

            $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
            switch ($sortKey) {
                case 'oldest':
                    $categoriesQuery->orderBy('categories.created_at', 'asc');
                    break;
                case 'az':
                    $categoriesQuery->orderBy('categories.name', 'asc');
                    break;
                case 'za':
                    $categoriesQuery->orderBy('categories.name', 'desc');
                    break;
                case 'questions_count':
                    $categoriesQuery->orderByRaw('questions_count ' . $sortDir);
                    break;
                case 'success_rate':
                    $categoriesQuery->orderByRaw('success_rate ' . $sortDir);
                    break;
                default:
                    $categoriesQuery->orderBy('categories.created_at', $sortDir);
                    break;
            }

            $categories = $categoriesQuery->get();
            return response()->json($categories);
        } catch (\Exception $e) {
            \Log::error('Categories Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal'], 500);
        }
    }

    // --- FUNGSI PENUNJANG ---

    public function getProctoringLogs(Request $request)
    {
        $perPage = $request->query('per_page', 20);
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $q = ProctoringLog::with(['attempt.user:id,name,email', 'media']);
        if ($search) $q->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%"));
        if ($status !== 'all') $q->where('event_type', $status);

        if ($sortKey === 'name') {
            $q->join('exam_attempts', 'proctoring_logs.exam_attempt_id', '=', 'exam_attempts.id')
                ->join('users', 'exam_attempts.user_id', '=', 'users.id')
                ->orderBy('users.name', $sortDir)
                ->select('proctoring_logs.*');
        } else {
            $q->orderBy($sortKey, $sortDir);
        }

        return response()->json($q->paginate($perPage));
    }

    public function getProctoringSummary(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search = $request->query('search');
        $sortKey = $request->query('sort_key', 'updated_at');
        $sortDir = $request->query('sort_dir', 'desc');

        $q = ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']))
            ->with(['user:id,name,email'])
            ->withCount(['proctoringLogs as violations_count' => fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])]);

        if ($search) $q->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));

        if ($sortKey === 'name') {
            $q->join('users', 'exam_attempts.user_id', '=', 'users.id')
                ->orderBy('users.name', $sortDir)
                ->select('exam_attempts.*');
        } else {
            $q->orderBy($sortKey, $sortDir);
        }

        return response()->json($q->paginate($perPage));
    }

    public function getQuestions(Request $request)
    {
        $perPage = $request->query('per_page', 10);
        $search = $request->query('search');
        $categoryId = $request->query('category_id', 'all');
        $sortKey = $request->query('sort_key', 'newest');
        $sortDir = $request->query('sort_dir', 'desc');

        $q = Question::query()
            ->select('id', 'category_id', 'question_text', 'points', 'created_at')
            ->with(['category:id,name', 'options']);

        if ($search) $q->where('question_text', 'like', "%{$search}%");
        if ($categoryId && $categoryId !== 'all') $q->where('category_id', $categoryId);

        $sortDir = strtolower($sortDir) === 'asc' ? 'asc' : 'desc';
        switch ($sortKey) {
            case 'oldest':
                $q->orderBy('created_at', 'asc');
                break;
            case 'az':
                $q->orderBy('question_text', 'asc');
                break;
            case 'za':
                $q->orderBy('question_text', 'desc');
                break;
            case 'cat_az':
                $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                    ->orderBy('categories.name', 'asc')
                    ->select('questions.id', 'questions.category_id', 'questions.question_text', 'questions.points', 'questions.created_at');
                break;
            case 'cat_za':
                $q->leftJoin('categories', 'questions.category_id', '=', 'categories.id')
                    ->orderBy('categories.name', 'desc')
                    ->select('questions.id', 'questions.category_id', 'questions.question_text', 'questions.points', 'questions.created_at');
                break;
            default:
                $q->orderBy('created_at', $sortDir);
                break;
        }

        return response()->json($q->paginate($perPage));
    }

    public function getQuestionDetail($id)
    {
        $question = Question::with(['category:id,name', 'options'])->findOrFail($id);
        return response()->json($question);
    }

    public function storeQuestion(Request $request)
    {
        $q = Question::create($request->only('category_id', 'question_text', 'points'));
        foreach ($request->options as $opt) $q->options()->create($opt);
        return response()->json($q->load('options'), 201);
    }

    public function updateQuestion(Request $request, $id)
    {
        $q = Question::findOrFail($id);
        $q->update($request->only('category_id', 'question_text', 'points'));
        $q->options()->delete();
        foreach ($request->options as $opt) $q->options()->create($opt);
        return response()->json($q->load('options'));
    }

    public function deleteQuestion($id)
    {
        Question::destroy($id);
        return response()->json(['m' => 'Ok']);
    }

    public function getAccessCodes(Request $request)
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');

        $query = AccessCode::query();

        if ($search) {
            $query->where('code', 'like', "%{$search}%");
        }

        if ($status !== 'all') {
            $now = now();
            if ($status === 'active') {
                $query->where('is_active', 1)
                    ->where(function ($q) use ($now) {
                        $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
                    })
                    ->where(function ($q) {
                        $q->where('usage_limit', 0)->orWhereRaw('usage_count < usage_limit');
                    });
            } elseif ($status === 'inactive') {
                $query->where('is_active', 0);
            } elseif ($status === 'expired') {
                $query->whereNotNull('expires_at')->where('expires_at', '<=', $now);
            } elseif ($status === 'full') {
                $query->where('usage_limit', '>', 0)->whereRaw('usage_count >= usage_limit');
            }
        }

        return response()->json($query->latest()->get());
    }

    public function storeAccessCode(Request $request)
    {
        return response()->json(AccessCode::create($request->all()), 201);
    }

    public function updateAccessCode(Request $request, $id)
    {
        $c = AccessCode::findOrFail($id);
        $c->update($request->all());
        return response()->json($c);
    }

    public function toggleAccessCode($id)
    {
        $c = AccessCode::findOrFail($id);
        if (!$c->is_active) AccessCode::where('id', '!=', $id)->update(['is_active' => false]);
        $c->is_active = !$c->is_active;
        $c->save();
        return response()->json($c);
    }

    public function sendAccessCode(Request $request)
    {
        $code = AccessCode::findOrFail($request->input('id'));
        $userIds = $request->input('user_ids', []);

        \App\Jobs\SendAccessCodeJob::dispatch($code, (array)$userIds);

        return response()->json(['message' => 'Proses pengiriman kode akses dimulai.']);
    }

    public function deleteAccessCode($id)
    {
        AccessCode::destroy($id);
        return response()->json(['m' => 'Ok']);
    }

    public function getAdmins()
    {
        return response()->json(User::where('role', 'admin')->get());
    }

    public function getAuditLogs(Request $request)
    {
        $perPage = $request->query('per_page', 20);
        $search = $request->query('search');
        $sortKey = $request->query('sort_key', 'created_at');
        $sortDir = $request->query('sort_dir', 'desc');
        $action = $request->query('action');
        $target = $request->query('target');

        $q = ActivityLog::with('user:id,name');
        if ($search) $q->where('details', 'like', "%{$search}%");
        if ($action) $q->where('action', $action);
        if ($target) $q->where('target', $target);

        if ($sortKey === 'name') {
            $q->join('users', 'activity_logs.user_id', '=', 'users.id')
                ->orderBy('users.name', $sortDir)
                ->select('activity_logs.*');
        } else {
            $q->orderBy($sortKey, $sortDir);
        }

        return response()->json($q->paginate($perPage));
    }

    public function storeAdmin(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email:dns|unique:users,email',
            'password' => 'required|min:8',
        ]);

        $admin = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
            'role' => 'admin',
            'email_verified_at' => now()
        ]);

        $this->logActivity('create', 'admin', "Menambahkan admin baru: {$admin->name} ({$admin->email})");

        return response()->json($admin, 201);
    }

    public function updateAdmin(Request $request, $id)
    {
        $admin = User::where('role', 'admin')->findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email:dns|unique:users,email,' . $id,
        ]);

        $details = "Memperbarui admin {$admin->name}.";
        if ($admin->email !== $request->email) {
            $details .= " Email berubah dari {$admin->email} ke {$request->email}.";
        }

        $admin->update($request->only('name', 'email'));
        if ($request->password) {
            $admin->update(['password' => bcrypt($request->password)]);
            $details .= " Password diperbarui.";
        }

        $this->logActivity('update', 'admin', $details);

        return response()->json($admin);
    }

    public function deleteAdmin($id)
    {
        $admin = User::where('role', 'admin')->findOrFail($id);
        $this->logActivity('delete', 'admin', "Menghapus admin: {$admin->name} ({$admin->email})");

        $admin->delete();
        return response()->json(['m' => 'Ok']);
    }

    public function resetAttempt($id)
    {
        DB::transaction(function () use ($id) {
            $at = ExamAttempt::findOrFail($id);
            $at->answers()->delete();
            $at->proctoringLogs()->delete();
            $at->delete();
        });
        return response()->json(['m' => 'Ok']);
    }

    public function deleteParticipant($id)
    {
        User::where('role', 'user')->findOrFail($id)->delete();
        return response()->json(['m' => 'Ok']);
    }

    public function deleteParticipantWithEmail(Request $request, $id)
    {
        try {
            $adminId = $request->user()?->id;
            $reason = $request->input('reason');
            $forceDelete = (bool) $request->input('force_delete', false);

            $user = User::where('role', 'user')->findOrFail($id);
            NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);

            return response()->json([
                'message' => 'Penghapusan dijadwalkan. Email akan dikirim sebelum akun dihapus.',
            ]);
        } catch (\Exception $e) {
            \Log::error('DeleteParticipantWithEmail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menjadwalkan penghapusan peserta.'], 500);
        }
    }

    public function bulkDeleteParticipantsWithEmail(Request $request)
    {
        try {
            $adminId = $request->user()?->id;
            $reason = $request->input('reason');
            $forceDelete = (bool) $request->input('force_delete', false);
            $ids = $request->input('ids', []);

            if (!is_array($ids) || count($ids) === 0) {
                return response()->json(['message' => 'Tidak ada peserta yang dipilih.'], 422);
            }

            $users = User::where('role', 'user')->whereIn('id', $ids)->get();
            $scheduled = 0;

            foreach ($users as $user) {
                NotifyAndDeleteParticipantJob::dispatch($user->id, $user->name, $user->email, $adminId, $reason, $forceDelete);
                $scheduled++;
            }

            return response()->json([
                'message' => "Penghapusan dijadwalkan untuk {$scheduled} peserta. Email akan dikirim sebelum akun dihapus.",
                'scheduled' => $scheduled,
            ]);
        } catch (\Exception $e) {
            \Log::error('BulkDeleteParticipantsWithEmail Error: ' . $e->getMessage());
            return response()->json(['message' => 'Gagal menjadwalkan penghapusan massal.'], 500);
        }
    }

    public function bulkAction(Request $request)
    {
        $ids = $request->ids;
        $target = $request->target;
        if ($target === 'participants') User::whereIn('id', $ids)->delete();
        elseif ($target === 'questions') Question::whereIn('id', $ids)->delete();
        elseif ($target === 'categories') Category::whereIn('id', $ids)->delete();
        return response()->json(['m' => 'Ok']);
    }

    public function sendBatchResults(Request $request)
    {
        // Untuk sekarang, SendExamResultsJob memproses seluruh peserta yang valid 
        // (sesuai logika legacy yang diinginkan user).
        \App\Jobs\SendExamResultsJob::dispatch();

        return response()->json(['message' => 'Proses pengiriman hasil ujian dimulai.']);
    }

    public function getAllIds(Request $request)
    {
        $target = $request->query('target');
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $categoryId = $request->query('category_id', 'all');

        $query = match ($target) {
            'participants' => User::where('role', 'user'),
            'questions'    => Question::query(),
            'categories'   => Category::query(),
            'results'      => ExamAttempt::whereIn('status', ['submitted', 'forced_submitted']),
            'violations'   => ProctoringLog::query(),
            'proctoring-summary' => ExamAttempt::whereHas('proctoringLogs', fn($q) => $q->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])),
            default        => null
        };

        if ($query && $target === 'participants') {
            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($status !== 'all') {
                if ($status === 'idle') {
                    $query->whereDoesntHave('examAttempts');
                } elseif ($status === 'violation') {
                    $query->whereHas('examAttempts', function ($q) {
                        $q->whereHas('proctoringLogs', function ($sq) {
                            $sq->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return']);
                        });
                    });
                } else {
                    $query->whereHas('examAttempts', function ($q) use ($status) {
                        $q->where('status', $status);
                    });
                }
            }
        }

        if ($query && $target === 'questions') {
            if ($search) $query->where('question_text', 'like', "%{$search}%");
            if ($categoryId && $categoryId !== 'all') $query->where('category_id', $categoryId);
        }

        if ($query && $target === 'categories') {
            if ($search) $query->where('name', 'like', "%{$search}%");
        }

        if ($query && $target === 'results') {
            if ($search) $query->whereHas('user', fn($q) => $q->where('name', 'like', "%{$search}%"));
        }

        if ($query && $target === 'violations') {
            if ($search) {
                $query->whereHas('attempt.user', fn($u) => $u->where('name', 'like', "%{$search}%"));
            }
            if ($status !== 'all') {
                $query->where('event_type', $status);
            }
        }

        if ($query && $target === 'proctoring-summary') {
            if ($search) $query->whereHas('user', fn($u) => $u->where('name', 'like', "%{$search}%"));
        }
        return $query ? response()->json($query->pluck('id')) : response()->json([], 400);
    }

    public function getSettings()
    {
        return response()->json(\App\Models\Setting::all()->pluck('value', 'key'));
    }
    public function updateSettings(Request $request)
    {
        foreach ($request->all() as $k => $v) \App\Models\Setting::setValue($k, $v);
        return response()->json(['m' => 'Ok']);
    }

    public function getNotifications(Request $request)
    {

        $cacheKey = 'admin_' . $request->user()->id . '_last_read_log_id';
        $lastReadLogId = \Illuminate\Support\Facades\Cache::get($cacheKey, 0);

        // Filter log yang relevan (hanya pelanggaran nyata) DAN hanya 24 jam terakhir
        $logs = ProctoringLog::with('attempt.user:id,name')
            ->whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
            ->where('created_at', '>=', now()->subHours(24)) // HANYA 24 jam terakhir
            ->latest('id')
            ->take(10)
            ->get();

        $notifications = $logs->map(function ($log) use ($lastReadLogId) {
            $user = $log->attempt->user->name ?? 'Peserta';
            $details = is_string($log->details) ? json_decode($log->details, true) : $log->details;

            // Format pesan yang lebih informatif
            $msg = "Aktivitas mencurigakan terdeteksi.";
            $title = "Pelanggaran Peserta";

            switch ($log->event_type) {
                case 'tab_switch':
                    $title = "Pindah Tab Terdeteksi";
                    $msg = "$user meninggalkan halaman ujian.";
                    break;
                case 'window_blur':
                    $title = "Jendela Tidak Fokus";
                    $msg = "$user membuka aplikasi lain.";
                    break;
                case 'multiple_faces':
                    $title = "Wajah Ganda";
                    $msg = "Terdeteksi lebih dari satu orang di kamera $user.";
                    break;
                case 'no_face':
                    $title = "Wajah Tidak Terdeteksi";
                    $msg = "Wajah $user hilang dari kamera.";
                    break;
                default:
                    $title = "Pelanggaran: " . ucfirst(str_replace('_', ' ', $log->event_type));
                    $msg = "$user melakukan aktivitas " . $log->event_type;
            }

            // Logika Status Read ID-Based
            // Jika ID log ini LEBIH KECIL atau SAMA DENGAN ID terakhir yang ditandai, maka sudah dibaca.
            $isRead = $log->id <= $lastReadLogId;

            return [
                'id' => $log->id,
                'type' => 'violation', // violation, info
                'title' => $title,
                'message' => $msg,
                'time' => $log->created_at,
                'url' => '/admin/violations?search=' . urlencode($user),
                'is_read' => $isRead
            ];
        });

        return response()->json([
            'unread_count' => $notifications->where('is_read', false)->count(),
            'items' => $notifications
        ]);
    }

    public function markNotificationsRead(Request $request)
    {
        // Ambil ID terbesar (terbaru) dari log pelanggaran saat ini
        // Simpan ID ini sebagai "Watermark" atau batas baca terakhir.
        $latestLog = ProctoringLog::whereNotIn('event_type', ['periodic_snapshot', 'tab_switch_return', 'window_blur_end', 'window_blur_return'])
            ->latest('id')
            ->first();

        if ($latestLog) {
            $cacheKey = 'admin_' . $request->user()->id . '_last_read_log_id';
            // Cache selama 30 hari
            \Illuminate\Support\Facades\Cache::put($cacheKey, $latestLog->id, now()->addDays(30));
        }

        return response()->json(['m' => 'Ok']);
    }
    public function getQueueStatus()
    {
        return response()->json(['active_jobs' => DB::table('jobs')->count()]);
    }
    public function ping()
    {
        return response()->json(['m' => 'Ok']);
    }
}
