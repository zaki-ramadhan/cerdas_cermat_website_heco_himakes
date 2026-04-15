<?php

use App\Support\ProctoringEventCatalog;
use App\Support\ResultDeliveryStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table) {
            if (!Schema::hasColumn('exam_attempts', 'result_delivery_status')) {
                $table->string('result_delivery_status', 20)->nullable()->after('status')->index();
            }

            if (!Schema::hasColumn('exam_attempts', 'result_sent_at')) {
                $table->timestamp('result_sent_at')->nullable()->after('submitted_at');
            }

            if (!Schema::hasColumn('exam_attempts', 'result_delivery_error')) {
                $table->text('result_delivery_error')->nullable()->after('result_sent_at');
            }
        });

        DB::table('exam_attempts')
            ->whereIn('status', ProctoringEventCatalog::completedAttemptStatuses())
            ->whereNull('result_delivery_status')
            ->update([
                'result_delivery_status' => ResultDeliveryStatus::PENDING,
                'result_delivery_error' => null,
            ]);
    }

    public function down(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table) {
            if (Schema::hasColumn('exam_attempts', 'result_delivery_status')) {
                $table->dropIndex(['result_delivery_status']);
                $table->dropColumn('result_delivery_status');
            }

            if (Schema::hasColumn('exam_attempts', 'result_delivery_error')) {
                $table->dropColumn('result_delivery_error');
            }

            if (Schema::hasColumn('exam_attempts', 'result_sent_at')) {
                $table->dropColumn('result_sent_at');
            }
        });
    }
};
