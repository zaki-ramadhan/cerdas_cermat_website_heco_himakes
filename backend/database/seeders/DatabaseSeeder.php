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
        // 1. Reset & Create Users
        User::create([
            'name' => 'Administrator',
            'email' => 'admin@heco.com',
            'password' => Hash::make('password'),
            'role' => 'admin',
            'email_verified_at' => now(),
        ]);

        User::create([
            'name' => 'Peserta Demo',
            'email' => 'user@heco.com',
            'password' => Hash::make('password'),
            'role' => 'user',
            'email_verified_at' => now(),
        ]);

        // 2. Create Categories
        $categories = [
            'Anatomi & Fisiologi',
            'Farmakologi',
            'Etika Keperawatan',
            'Keperawatan Medikal Bedah',
            'Kesehatan Masyarakat'
        ];
        
        $catModels = [];
        foreach ($categories as $catName) {
            $catModels[] = Category::create(['name' => $catName]);
        }

        // 3. Create 60 Questions
        $subjects = [
            ['Anatomi', 'Bagian tubuh yang berfungsi sebagai...', 'Jantung', 'Paru-paru', 'Hati', 'Ginjal'],
            ['Farmakologi', 'Dosis lazim untuk pemberian obat...', '10mg', '50mg', '100mg', '500mg'],
            ['Etika', 'Tindakan perawat yang menjaga rahasia pasien disebut...', 'Confidentiality', 'Justice', 'Fidelity', 'Autonomy'],
            ['KMB', 'Intervensi utama pada pasien dengan sesak napas adalah...', 'Pemberian Oksigen', 'Bedrest', 'Diet Rendah Garam', 'Cek Tanda Vital'],
        ];

        for ($i = 1; $i <= 60; $i++) {
            $subject = $subjects[$i % count($subjects)];
            $category = $catModels[$i % count($catModels)];
            
            // Logika Gambar Soal: Muncul pada soal genap
            $hasQuestionImage = ($i % 2 == 0); 
            // Logika Opsi Bergambar: Muncul serentak tiap kelipatan 4 soal
            $hasImageOptions = ($i % 4 == 0);

            $q = Question::create([
                'category_id' => $category->id,
                'question_text' => "($i) " . $subject[1] . " (Materi " . $subject[0] . " Seri " . ceil($i/4) . ")",
                'image_url' => $hasQuestionImage ? "https://picsum.photos/seed/heco_q{$i}/800/450" : null,
                'points' => 10,
            ]);

            // Create 4 Options
            for ($j = 2; $j <= 5; $j++) {
                Option::create([
                    'question_id' => $q->id,
                    'option_text' => $subject[$j] . " Varian " . $i . ($j == 2 ? " (Kunci)" : ""),
                    'is_correct' => ($j == 2),
                    // Jika soal ini hasImageOptions, maka SEMUA opsi mendapat gambar
                    'image_url' => $hasImageOptions ? "https://picsum.photos/seed/heco_opt{$i}_{$j}/400/300" : null,
                ]);
            }
        }

        // 4. Create Access Code
        AccessCode::create([
            'code' => 'HECO-2026',
            'duration' => 60,
            'usage_limit' => 100,
            'start_at' => now(),
            'expires_at' => now()->addDays(7),
        ]);
    }
}
