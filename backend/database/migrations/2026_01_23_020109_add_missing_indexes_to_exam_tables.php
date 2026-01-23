<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('exam_answers', function (Blueprint $table) {
            // Optimasi submitAnswer (updateOrCreate) & getQuestions (sync)
            $table->index(['exam_attempt_id', 'question_id']); 
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            // Optimasi filter dashboard & validasi user aktif
            $table->index(['user_id', 'status']);
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            // Optimasi hitung violation count per attempt
            $table->index('exam_attempt_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('exam_answers', function (Blueprint $table) {
            $table->dropIndex(['exam_attempt_id', 'question_id']);
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'status']);
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->dropIndex(['exam_attempt_id']);
        });
    }
};