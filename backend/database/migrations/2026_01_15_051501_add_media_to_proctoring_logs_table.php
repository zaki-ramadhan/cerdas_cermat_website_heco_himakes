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
        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->string('media_path')->nullable()->after('details');
            $table->string('media_type')->nullable()->after('media_path'); // 'image' or 'video'
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('proctoring_logs', function (Blueprint $table) {
            $table->dropColumn(['media_path', 'media_type']);
        });
    }
};