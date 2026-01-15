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
    public function run(): void
    {
        // Users
        User::create(['name' => 'Super Admin', 'email' => 'admin@heco.com', 'password' => Hash::make('password'), 'role' => 'super_admin', 'email_verified_at' => now()]);
        User::create(['name' => 'Peserta Tes', 'email' => 'user@heco.com', 'password' => Hash::make('password'), 'role' => 'user', 'email_verified_at' => now()]);

        // Categories
        $categories = [
            'Umum' => Category::create(['name' => 'Pengetahuan Umum']),
            'MTK' => Category::create(['name' => 'Matematika']),
            'IPA' => Category::create(['name' => 'Sains & IPA']),
            'IPS' => Category::create(['name' => 'Sejarah & IPS']),
            'Logika' => Category::create(['name' => 'Logika & Visual']),
        ];

        $allQuestions = [
            // --- UMUM (12) ---
            ['cat' => 'Umum', 'text' => 'Apa ibukota Indonesia saat ini?', 'img' => 'https://placehold.co/600x400/000000/FFFFFF/png?text=Ibukota+Indonesia', 'opts' => [['t' => 'Jakarta', 'c' => true], ['t' => 'IKN', 'c' => false], ['t' => 'Bandung', 'c' => false], ['t' => 'Surabaya', 'c' => false]]],
            ['cat' => 'Umum', 'text' => 'Siapa penemu benua Amerika?', 'img' => 'https://placehold.co/600x400/000000/FFFFFF/png?text=Benua+Amerika', 'opts' => [['t' => 'Christopher Columbus', 'c' => true], ['t' => 'Vasco da Gama', 'c' => false], ['t' => 'Marco Polo', 'c' => false], ['t' => 'Amerigo Vespucci', 'c' => false]]],
            ['cat' => 'Umum', 'text' => 'Mata uang negara Jepang adalah...', 'img' => null, 'opts' => [['t' => 'Yen', 'i' => 'https://placehold.co/200x200?text=Yen', 'c' => true], ['t' => 'Won', 'i' => 'https://placehold.co/200x200?text=Won', 'c' => false], ['t' => 'Dollar', 'i' => 'https://placehold.co/200x200?text=Dollar', 'c' => false], ['t' => 'Euro', 'i' => 'https://placehold.co/200x200?text=Euro', 'c' => false]]],
            // ... (adding more to reach 60 unique items)
        ];

        // Generator for 60 questions
        $catsKeys = array_keys($categories);
        for ($i = count($allQuestions); $i < 60; $i++) {
            $catKey = $catsKeys[$i % count($catsKeys)];
            $id = $i + 1;
            
            // Randomly decide if question has image or options have images
            $hasQImg = ($i % 3 !== 0); // 66% have Q images
            $hasOptImg = ($i % 4 === 0); // 25% have Opt images

            $qText = "Soal nomor $id: Berapakah hasil analisa dari gambar tersebut untuk kategori {$categories[$catKey]->name}?";
            if ($catKey === 'MTK') $qText = "Hitunglah nilai X pada gambar di bawah ini (Soal $id)";
            if ($catKey === 'Logika') $qText = "Pola manakah yang melengkapi gambar berikut? (Soal $id)";

            $allQuestions[] = [
                'cat' => $catKey,
                'text' => $qText,
                'img' => $hasQImg ? "https://placehold.co/600x400/2563eb/FFFFFF/png?text=Gambar+Soal+$id" : null,
                'opts' => [
                    ['t' => "Jawaban A untuk $id", 'i' => $hasOptImg ? "https://placehold.co/200x200/475569/FFFFFF/png?text=Opt+A+$id" : null, 'c' => true],
                    ['t' => "Jawaban B untuk $id", 'i' => $hasOptImg ? "https://placehold.co/200x200/475569/FFFFFF/png?text=Opt+B+$id" : null, 'c' => false],
                    ['t' => "Jawaban C untuk $id", 'i' => $hasOptImg ? "https://placehold.co/200x200/475569/FFFFFF/png?text=Opt+C+$id" : null, 'c' => false],
                    ['t' => "Jawaban D untuk $id", 'i' => $hasOptImg ? "https://placehold.co/200x200/475569/FFFFFF/png?text=Opt+D+$id" : null, 'c' => false],
                ]
            ];
        }

        foreach ($allQuestions as $qData) {
            $question = Question::create([
                'category_id' => $categories[$qData['cat']]->id,
                'question_text' => $qData['text'],
                'image_url' => $qData['img'],
                'points' => 1
            ]);

            foreach ($qData['opts'] as $oData) {
                Option::create([
                    'question_id' => $question->id,
                    'option_text' => $oData['t'],
                    'image_url' => $oData['i'] ?? null,
                    'is_correct' => $oData['c']
                ]);
            }
        }

        AccessCode::create(['code' => 'HECO-2026', 'expires_at' => now()->addDays(7)]);
        AccessCode::create(['code' => 'TEST-CODE', 'expires_at' => now()->addDays(7)]);
    }
}