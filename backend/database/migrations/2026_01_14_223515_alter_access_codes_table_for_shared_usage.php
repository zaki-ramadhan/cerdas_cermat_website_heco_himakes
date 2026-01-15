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
        Schema::table('access_codes', function (Blueprint $table) {
            // Drop foreign key first if it exists (usually access_codes_user_id_foreign)
            // We use array syntax to drop index/foreign key safely
            $table->dropForeign(['user_id']);
            $table->dropColumn(['user_id', 'is_used']);

            $table->integer('usage_limit')->default(0)->after('code')->comment('0 means unlimited');
            $table->integer('usage_count')->default(0)->after('usage_limit');
            $table->integer('duration')->default(60)->after('usage_count')->comment('Duration in minutes');
            $table->timestamp('start_at')->nullable()->after('duration')->comment('When the code becomes active');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('access_codes', function (Blueprint $table) {
            $table->dropColumn(['usage_limit', 'usage_count', 'duration', 'start_at']);
            
            $table->foreignId('user_id')->nullable()->constrained()->onDelete('cascade');
            $table->boolean('is_used')->default(false);
        });
    }
};
