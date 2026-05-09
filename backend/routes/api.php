<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Http\Request;

// Auth Namespace Controllers
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ProfileController;
use App\Http\Controllers\Auth\VerificationController;

// Exam Namespace Controllers
use App\Http\Controllers\Exam\ExamFlowController;
use App\Http\Controllers\Exam\ExamQuestionController;
use App\Http\Controllers\Exam\ExamProctoringController;
use App\Http\Controllers\Exam\ExamResultController as ParticipantResultController;

// Admin Namespace Controllers
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ParticipantController;
use App\Http\Controllers\Admin\ExamResultController as AdminResultController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Admin\AccessCodeController;
use App\Http\Controllers\Admin\ProctoringController;
use App\Http\Controllers\Admin\BulkActionController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\SettingsController;

// Public Auth
Route::post('/register', [RegisterController::class, 'register'])->middleware('throttle:5,1');
Route::post('/login', [LoginController::class, 'login'])->middleware('throttle:login');

Route::get('/email/verify/{id}/{hash}', [VerificationController::class, 'verify'])
    ->name('verification.verify');

// Protected Routes
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {

    // Broadcasting Auth
    Broadcast::routes();

    // Auth & Profile
    Route::get('/me', [ProfileController::class, 'me']);
    Route::post('/me/update', [ProfileController::class, 'update']);
    Route::post('/logout', [LoginController::class, 'logout']);
    Route::post('/email/resend', [VerificationController::class, 'resend']);

    // Exam Session (Flow)
    Route::middleware('exam.access')->group(function () {
        Route::post('/exam/validate-code', [ExamFlowController::class, 'validateAccessCode'])->middleware('throttle:5,1');
        Route::post('/exam/start', [ExamFlowController::class, 'startExam'])->middleware('throttle:5,1');
        Route::post('/exam/ping', [ExamFlowController::class, 'ping']);
        Route::post('/exam/finish', [ExamFlowController::class, 'finishExam']);

        // Exam Content (Questions & Answers)
        Route::get('/exam/questions', [ExamQuestionController::class, 'index']);
        Route::get('/exam/questions/{id}', [ExamQuestionController::class, 'show']);
        Route::post('/exam/submit-answer', [ExamQuestionController::class, 'submitAnswer']);
        Route::post('/exam/toggle-flag', [ExamQuestionController::class, 'toggleFlag']);

        // Proctoring (Anti-Cheat)
        Route::post('/exam/log-event', [ExamProctoringController::class, 'logEvent']);
        Route::post('/exam/upload-recording', [ExamProctoringController::class, 'uploadRecording']);
    });

    // Participant Results
    Route::get('/exam/download-result', [ParticipantResultController::class, 'downloadResult']);

    // Admin Panel
    Route::prefix('admin')->middleware(['role:admin,super_admin'])->group(function () {

        // Dashboard
        Route::get('/stats', [DashboardController::class, 'getDashboardStats']);
        Route::get('/queue-status', [DashboardController::class, 'getQueueStatus']);
        Route::post('/ping', [DashboardController::class, 'ping']);
        Route::get('/notifications', [DashboardController::class, 'getNotifications']);
        Route::post('/notifications/read', [DashboardController::class, 'markNotificationsRead']);

        // Categories
        // Questions (Static routes first)
        Route::delete('/questions/cleanup', [QuestionController::class, 'cleanup']);
        Route::get('/questions', [QuestionController::class, 'index']);
        Route::post('/questions', [QuestionController::class, 'store']);
        Route::put('/questions/{id}', [QuestionController::class, 'update']);
        Route::delete('/questions/{id}', [QuestionController::class, 'destroy']);
        Route::post('/questions/restore/{id}', [QuestionController::class, 'restore']);

        // Categories (Static routes first)
        Route::delete('/categories/cleanup', [CategoryController::class, 'cleanup']);
        Route::get('/categories', [CategoryController::class, 'index']);
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{id}', [CategoryController::class, 'update']);
        Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);
        Route::post('/categories/restore/{id}', [CategoryController::class, 'restore']);
        Route::delete('/questions/cleanup', [QuestionController::class, 'cleanup']);

        // Access Codes
        // Access Codes (Static routes first)
        Route::post('/access-codes/send', [AccessCodeController::class, 'send']);
        Route::delete('/access-codes/cleanup', [AccessCodeController::class, 'cleanup']);
        Route::get('/access-codes', [AccessCodeController::class, 'index']);
        Route::post('/access-codes', [AccessCodeController::class, 'store']);
        Route::put('/access-codes/{id}', [AccessCodeController::class, 'update']);
        Route::delete('/access-codes/{id}', [AccessCodeController::class, 'destroy']);
        Route::post('/access-codes/restore/{id}', [AccessCodeController::class, 'restore']);
        Route::patch('/access-codes/toggle/{id}', [AccessCodeController::class, 'toggle']);

        // Participants (Static routes first)
        Route::get('/participants/export', [ParticipantController::class, 'export']);
        Route::post('/participants/send-results', [AdminResultController::class, 'sendBatchResults']);
        Route::post('/participants/bulk-delete-with-email', [ParticipantController::class, 'bulkDeleteWithEmail']);
        Route::delete('/participants/cleanup', [ParticipantController::class, 'cleanup']);
        Route::get('/participants', [ParticipantController::class, 'index']);
        Route::post('/participants/delete-with-email/{id}', [ParticipantController::class, 'deleteWithEmail']);
        Route::delete('/participants/{id}', [ParticipantController::class, 'destroy']);
        Route::post('/participants/restore/{id}', [ParticipantController::class, 'restore']);

        // Results & Exports (Static routes first)
        Route::get('/exam-results/export', [AdminResultController::class, 'export']);
        Route::delete('/exam-results/cleanup', [AdminResultController::class, 'cleanup']);
        Route::get('/exam-results', [AdminResultController::class, 'index']);
        Route::get('/exam-results/{id}', [AdminResultController::class, 'show']);
        Route::delete('/participants/reset/{id}', [AdminResultController::class, 'reset']);
        Route::post('/exam-results/restore/{id}', [AdminResultController::class, 'restore']);

        // Proctoring / Violations
        Route::get('/proctoring/export', [ProctoringController::class, 'export']);
        Route::get('/proctoring-summary', [ProctoringController::class, 'summary']);
        Route::get('/proctoring-logs', [ProctoringController::class, 'index']);
        Route::delete('/proctoring/cleanup', [ProctoringController::class, 'cleanup']);
        Route::delete('/proctoring/{id}', [ProctoringController::class, 'destroy']);
        Route::post('/proctoring/restore/{id}', [ProctoringController::class, 'restore']);

        // System Settings & Bulk Actions
        Route::get('/settings', [SettingsController::class, 'index']);
        Route::get('/all-ids', [BulkActionController::class, 'getAllIds']);
        Route::post('/bulk-action', [BulkActionController::class, 'bulkAction']);

        // Super Admin Only
        Route::middleware('role:super_admin')->group(function () {
            Route::post('/settings', [SettingsController::class, 'update']);
            Route::get('/admins', [AdminUserController::class, 'index']);
            Route::post('/admins', [AdminUserController::class, 'store']);
            Route::put('/admins/{id}', [AdminUserController::class, 'update']);
            Route::delete('/admins/{id}', [AdminUserController::class, 'destroy']);
            Route::get('/audit-logs', [AuditLogController::class, 'index']);
            Route::delete('/audit-logs/cleanup', [AuditLogController::class, 'destroy']);
        });
    });
});
