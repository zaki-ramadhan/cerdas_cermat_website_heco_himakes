<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        try {
            Schema::table('activity_logs', function (Blueprint $table) {
                $table->index('user_id');
                $table->index('created_at');
            });
        } catch (\Exception $e) {}

        try {
            Schema::table('exam_attempts', function (Blueprint $table) {
                $table->index('status');
                $table->index(['status', 'has_violation']);
            });
        } catch (\Exception $e) {}

        try {
            Schema::table('proctoring_logs', function (Blueprint $table) {
                $table->index('event_type');
                $table->index('created_at');
            });
        } catch (\Exception $e) {}
    }

    public function down(): void
    {
        Schema::table('activity_logs', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
            $table->dropIndex(['created_at']);
        });

        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropIndex(['status', 'has_violation']);
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->dropIndex(['event_type']);
            $table->dropIndex(['created_at']);
        });
    }
};
