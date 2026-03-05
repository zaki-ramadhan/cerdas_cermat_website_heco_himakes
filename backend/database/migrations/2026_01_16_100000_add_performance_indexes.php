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
            $table->unique(['exam_attempt_id', 'question_id'], 'exam_answers_attempt_question_unique');
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->index(['user_id', 'access_code_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('exam_answers', function (Blueprint $table) {
            $table->dropUnique('exam_answers_attempt_question_unique');
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'access_code_id']);
        });
    }
};
