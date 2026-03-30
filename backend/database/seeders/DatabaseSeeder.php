<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\AccessCode;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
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

        $this->call(QuestionSeeder::class);

        AccessCode::create([
            'code' => 'HECO-2026',
            'duration' => 60,
            'usage_limit' => 100,
            'start_at' => now(),
            'expires_at' => now()->addDays(30),
        ]);

        $this->call(DummyExamSeeder::class);
    }
}
