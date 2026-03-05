<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_attempts', function (Blueprint $col) {
            $col->uuid('session_token')->nullable()->after('access_code_id');
            $col->json('question_order')->nullable()->after('session_token');
        });
    }

    public function down(): void
    {
        Schema::table('exam_attempts', function (Blueprint $col) {
            $col->dropColumn(['session_token', 'question_order']);
        });
    }
};
