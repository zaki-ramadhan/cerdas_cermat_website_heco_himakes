<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Category;
use App\Models\Question;
use App\Models\Option;
use App\Models\AccessCode;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Admin User
        User::create([
            'name' => 'Super Admin',
            'email' => 'admin@heco.com',
            'password' => Hash::make('password'),
            'role' => 'super_admin',
            'email_verified_at' => now(),
        ]);

        // Regular User for testing
        User::create([
            'name' => 'Peserta Tes',
            'email' => 'user@heco.com',
            'password' => Hash::make('password'),
            'role' => 'user',
            'email_verified_at' => now(),
        ]);

        // Category
        $category = Category::create([
            'name' => 'Pengetahuan Umum',
            'description' => 'Soal seputar pengetahuan umum nasional dan internasional.'
        ]);

        // Questions
        $questions = [
            [
                'text' => 'Apa ibukota Indonesia saat ini?',
                'options' => [
                    ['text' => 'Jakarta', 'correct' => true],
                    ['text' => 'Bandung', 'correct' => false],
                    ['text' => 'Surabaya', 'correct' => false],
                    ['text' => 'IKN', 'correct' => false],
                ]
            ],
            [
                'text' => 'Siapa presiden pertama Indonesia?',
                'options' => [
                    ['text' => 'Soeharto', 'correct' => false],
                    ['text' => 'Soekarno', 'correct' => true],
                    ['text' => 'B.J. Habibie', 'correct' => false],
                    ['text' => 'Abdurrahman Wahid', 'correct' => false],
                ]
            ],
            [
                'text' => 'Kapan Indonesia merdeka?',
                'options' => [
                    ['text' => '17 Agustus 1945', 'correct' => true],
                    ['text' => '17 Agustus 1944', 'correct' => false],
                    ['text' => '1 Juni 1945', 'correct' => false],
                    ['text' => '20 Mei 1908', 'correct' => false],
                ]
            ]
        ];

        foreach ($questions as $qData) {
            $question = Question::create([
                'category_id' => $category->id,
                'question_text' => $qData['text'],
                'points' => 1
            ]);

            foreach ($qData['options'] as $oData) {
                Option::create([
                    'question_id' => $question->id,
                    'option_text' => $oData['text'],
                    'is_correct' => $oData['correct']
                ]);
            }
        }

        // Access Codes
        AccessCode::create(['code' => 'HECO-2026', 'expires_at' => now()->addDays(7)]);
        AccessCode::create(['code' => 'TEST-CODE', 'expires_at' => now()->addDays(7)]);
    }
}