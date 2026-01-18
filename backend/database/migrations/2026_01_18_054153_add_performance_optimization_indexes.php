<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->index(['score', 'submitted_at']); // Untuk percepat hitung ranking
            $table->index('status'); // Untuk filter dashboard
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('role'); // Untuk filter admin vs user
            $table->index('name'); // Untuk pencarian nama
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->index('event_type'); // Untuk filter jenis pelanggaran
        });
    }

    public function down(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->dropIndex(['score', 'submitted_at']);
            $table->dropIndex(['status']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropIndex(['name']);
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->dropIndex(['event_type']);
        });
    }
};