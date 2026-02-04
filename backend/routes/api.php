<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verify'])
    ->name('verification.verify');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/me/update', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/email/resend', [AuthController::class, 'resendVerificationEmail']);

    // Exam routes
    Route::post('/exam/validate-code', [\App\Http\Controllers\ExamController::class, 'validateAccessCode'])->middleware('throttle:5,1');
    Route::post('/exam/start', [\App\Http\Controllers\ExamController::class, 'startExam'])->middleware('throttle:5,1');
    Route::get('/exam/questions', [\App\Http\Controllers\ExamController::class, 'getQuestions']);
    Route::get('/exam/questions/{id}', [\App\Http\Controllers\ExamController::class, 'getQuestionDetail']);
    Route::post('/exam/ping', [\App\Http\Controllers\ExamController::class, 'ping']);
    Route::post('/exam/submit-answer', [\App\Http\Controllers\ExamController::class, 'submitAnswer']);
    Route::post('/exam/finish', [\App\Http\Controllers\ExamController::class, 'finishExam']);
    Route::post('/exam/log-event', [\App\Http\Controllers\ExamController::class, 'logProctoringEvent']);
    Route::post('/exam/upload-recording', [\App\Http\Controllers\ExamController::class, 'uploadRecording']);
    Route::get('/exam/download-result', [\App\Http\Controllers\ExamController::class, 'downloadResult']);

    // Admin routes
    Route::prefix('admin')->middleware(['auth:sanctum', 'role:admin,super_admin'])->group(function () {
        Route::get('/stats', [AdminController::class, 'getDashboardStats']);
        Route::get('/participants', [AdminController::class, 'getParticipants']);
        Route::get('/exam-results', [AdminController::class, 'getExamResults']);
        Route::get('/exam-results/{id}', [AdminController::class, 'getExamResultDetail']);
        Route::get('/exam-results/export', [AdminController::class, 'exportExamResults']);
        Route::get('/queue-status', [AdminController::class, 'getQueueStatus']);
        Route::post('/ping', [AdminController::class, 'ping']);
        Route::get('/participants/export', [AdminController::class, 'exportParticipants']);
        Route::get('/proctoring/export', [AdminController::class, 'exportViolations']);
        Route::delete('/participants/reset/{id}', [AdminController::class, 'resetAttempt']);
        Route::delete('/participants/{id}', [AdminController::class, 'deleteParticipant']);
        Route::post('/participants/delete-with-email/{id}', [AdminController::class, 'deleteParticipantWithEmail']);
        Route::post('/participants/bulk-delete-with-email', [AdminController::class, 'bulkDeleteParticipantsWithEmail']);
        
        Route::get('/categories', [AdminController::class, 'getCategories']);
        Route::post('/categories', [AdminController::class, 'storeCategory']);
        Route::put('/categories/{id}', [AdminController::class, 'updateCategory']);
        Route::delete('/categories/{id}', [AdminController::class, 'deleteCategory']);
        
        Route::get('/questions', [AdminController::class, 'getQuestions']);
        Route::get('/questions/{id}', [AdminController::class, 'getQuestionDetail']);
        Route::post('/questions', [AdminController::class, 'storeQuestion']);
        Route::put('/questions/{id}', [AdminController::class, 'updateQuestion']);
        Route::delete('/questions/{id}', [AdminController::class, 'deleteQuestion']);
        
        Route::get('/access-codes', [AdminController::class, 'getAccessCodes']);
        Route::post('/access-codes', [AdminController::class, 'storeAccessCode']);
        Route::put('/access-codes/{id}', [AdminController::class, 'updateAccessCode']);
        Route::delete('/access-codes/{id}', [AdminController::class, 'deleteAccessCode']);
        Route::post('/access-codes/send', [AdminController::class, 'sendAccessCode']);
        Route::patch('/access-codes/toggle/{id}', [AdminController::class, 'toggleAccessCode']);

        Route::get('/proctoring-logs', [AdminController::class, 'getProctoringLogs']);
        Route::get('/proctoring-summary', [AdminController::class, 'getProctoringSummary']);
        Route::post('/participants/send-results', [AdminController::class, 'sendBatchResults']);
        Route::get('/all-ids', [AdminController::class, 'getAllIds']);
        Route::post('/bulk-action', [AdminController::class, 'bulkAction']);

        Route::get('/settings', [AdminController::class, 'getSettings']);
        Route::post('/settings', [AdminController::class, 'updateSettings']);
        Route::get('/notifications', [AdminController::class, 'getNotifications']);
        Route::post('/notifications/read', [AdminController::class, 'markNotificationsRead']);

        // Super Admin Only
        Route::get('/admins', [AdminController::class, 'getAdmins']);
        Route::post('/admins', [AdminController::class, 'storeAdmin']);
        Route::put('/admins/{id}', [AdminController::class, 'updateAdmin']);
        Route::delete('/admins/{id}', [AdminController::class, 'deleteAdmin']);
        Route::get('/audit-logs', [AdminController::class, 'getAuditLogs']);
    });
});
