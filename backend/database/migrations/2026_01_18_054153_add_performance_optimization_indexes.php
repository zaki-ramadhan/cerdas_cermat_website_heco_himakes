<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table) {
            $table->index(['score', 'submitted_at']);
            $table->index('status');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('role');
            $table->index('name');
        });

        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->index('event_type'); 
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