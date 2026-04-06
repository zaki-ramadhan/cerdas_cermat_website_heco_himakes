<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\ProctoringMedia;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class PruneProctoringMedia extends Command
{
    protected $signature = 'proctoring:prune {days=30}';
    protected $description = 'Hapus media proctoring yang sudah lama untuk menghemat ruang disk';

    public function handle()
    {
        $days = $this->argument('days');
        $date = Carbon::now()->subDays($days);

        $media = ProctoringMedia::where('created_at', '<', $date)->get();
        $count = 0;

        foreach ($media as $item) {
            if ($item->media_url && Storage::disk('public')->exists($item->media_url)) {
                Storage::disk('public')->delete($item->media_url);
            }
            $item->delete();
            $count++;
        }

        $this->info("Berhasil menghapus {$count} media proctoring lama.");
    }
}
