<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Gunakan nama index baru yang unik untuk menghindari tabrakan
        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->index(['exam_attempt_id', 'event_type'], 'idx_proctor_v3_attempt_event');
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->index(['user_id', 'status'], 'idx_attempts_v3_user_status');
            $table->index('score', 'idx_attempts_v3_score');
            $table->index('submitted_at', 'idx_attempts_v3_submitted');
        });

        Schema::table('exam_answers', function (Blueprint $table) {
            $table->index(['question_id', 'is_correct'], 'idx_answers_v3_q_correct');
        });
        
        Schema::table('questions', function (Blueprint $table) {
            $table->index('category_id', 'idx_questions_v3_cat');
        });
    }

    public function down(): void
    {
        Schema::table('proctoring_logs', function (Blueprint $table) { $table->dropIndex('idx_proctor_v3_attempt_event'); });
        Schema::table('exam_attempts', function (Blueprint $table) { 
            $table->dropIndex('idx_attempts_v3_user_status'); 
            $table->dropIndex('idx_attempts_v3_score');
            $table->dropIndex('idx_attempts_v3_submitted');
        });
        Schema::table('exam_answers', function (Blueprint $table) { $table->dropIndex('idx_answers_v3_q_correct'); });
        Schema::table('questions', function (Blueprint $table) { $table->dropIndex('idx_questions_v3_cat'); });
    }
};
