<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\ExamAttempt;
use App\Models\ExamAnswer;
use App\Models\Question;
use App\Models\Option;
use App\Models\AccessCode;
use App\Models\ProctoringLog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DummyExamSeeder extends Seeder
{
    public function run(): void
    {
        $code = AccessCode::first() ?? AccessCode::create([
            'code' => 'HECO-2026',
            'duration' => 60,
            'usage_limit' => 100,
        ]);

        $questions = Question::with('options')->get();
        if ($questions->isEmpty()) return;

        $names = [
            'Ahmad Zaki', 'Siti Aminah', 'Budi Santoso', 'Dewi Lestari', 'Eko Prasetyo',
            'Farida Utami', 'Guntur Wibowo', 'Hani Safitri', 'Indra Jaya', 'Joko Susilo',
            'Kartika Sari', 'Lukman Hakim', 'Maya Indah', 'Nanda Putra', 'Olivia Putri'
        ];

        foreach ($names as $index => $name) {
            // 1. Create User
            $user = User::create([
                'name' => $name,
                'email' => strtolower(str_replace(' ', '.', $name)) . rand(100, 999) . '@dummy.com',
                'password' => Hash::make('password'),
                'role' => 'user',
                'email_verified_at' => now(),
            ]);

            // 2. Create Attempt
            $startTime = Carbon::now()->subHours(rand(1, 24))->subMinutes(rand(1, 60));
            $attempt = ExamAttempt::create([
                'user_id' => $user->id,
                'access_code_id' => $code->id,
                'status' => $index % 5 === 0 ? 'in_progress' : 'submitted',
                'device_type' => rand(0, 1) ? 'desktop' : 'mobile',
                'started_at' => $startTime,
                'ends_at' => $startTime->copy()->addMinutes($code->duration),
                'submitted_at' => $index % 5 === 0 ? null : $startTime->copy()->addMinutes(rand(30, 55)),
            ]);

            // 3. Add Answers (Randomly Correct/Incorrect)
            $score = 0;
            $correctCount = 0;
            
            // Only add answers if not in progress
            if ($attempt->status === 'submitted') {
                foreach ($questions as $q) {
                    $isCorrect = rand(0, 100) > 30; // 70% chance of correct answer for realistic data
                    $option = $isCorrect ? $q->options->where('is_correct', true)->first() : $q->options->where('is_correct', false)->random();
                    
                    ExamAnswer::create([
                        'exam_attempt_id' => $attempt->id,
                        'question_id' => $q->id,
                        'option_id' => $option->id,
                        'is_correct' => $isCorrect,
                    ]);

                    if ($isCorrect) {
                        $score += $q->points;
                        $correctCount++;
                    }
                }
                
                // Finalize Score (Percentage)
                $maxPoints = $questions->sum('points');
                $attempt->update([
                    'score' => round(($score / $maxPoints) * 100, 1)
                ]);
            }

            // 4. Add Random Violations
            $violationTypes = ['tab_switch', 'fullscreen_exit', 'window_blur'];
            
            // Some users have zero violations, some have many
            $numViolations = ($index % 3 === 0) ? rand(1, 6) : 0; 
            
            for ($v = 0; $v < $numViolations; $v++) {
                ProctoringLog::create([
                    'exam_attempt_id' => $attempt->id,
                    'event_type' => $violationTypes[rand(0, 2)],
                    'severity' => 'high',
                    'details' => ['message' => 'Simulasi kecurangan terdeteksi'],
                    'timestamp' => $startTime->copy()->addMinutes(rand(5, 25)),
                ]);
            }
        }
    }
}
