<?php

use App\Http\Controllers\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verify'])
    ->name('verification.verify');

Route::get('/auth/google', [AuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [AuthController::class, 'handleGoogleCallback']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/email/resend', [AuthController::class, 'resendVerificationEmail']);

    // Exam routes
    Route::post('/exam/validate-code', [\App\Http\Controllers\ExamController::class, 'validateAccessCode']);
    Route::post('/exam/start', [\App\Http\Controllers\ExamController::class, 'startExam']);
    Route::get('/exam/questions', [\App\Http\Controllers\ExamController::class, 'getQuestions']);
    Route::get('/exam/questions/{id}', [\App\Http\Controllers\ExamController::class, 'getQuestionDetail']);
    Route::post('/exam/ping', [\App\Http\Controllers\ExamController::class, 'ping']);
    Route::post('/exam/submit-answer', [\App\Http\Controllers\ExamController::class, 'submitAnswer']);
    Route::post('/exam/finish', [\App\Http\Controllers\ExamController::class, 'finishExam']);
    Route::post('/exam/log-event', [\App\Http\Controllers\ExamController::class, 'logProctoringEvent']);

    // Admin routes
    Route::middleware('role:admin,super_admin')->prefix('admin')->group(function () {
        Route::get('/stats', [\App\Http\Controllers\AdminController::class, 'getDashboardStats']);
        Route::get('/participants', [\App\Http\Controllers\AdminController::class, 'getParticipants']);
        
        Route::get('/categories', [\App\Http\Controllers\AdminController::class, 'getCategories']);
        Route::post('/categories', [\App\Http\Controllers\AdminController::class, 'storeCategory']);
        
        Route::get('/questions', [\App\Http\Controllers\AdminController::class, 'getQuestions']);
        Route::post('/questions', [\App\Http\Controllers\AdminController::class, 'storeQuestion']);
        
        Route::get('/access-codes', [\App\Http\Controllers\AdminController::class, 'getAccessCodes']);
        Route::post('/access-codes', [\App\Http\Controllers\AdminController::class, 'storeAccessCode']);
    });
});