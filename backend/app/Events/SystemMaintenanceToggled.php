<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class SystemMaintenanceToggled implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $isMaintenance;

    public function __construct($isMaintenance)
    {
        $this->isMaintenance = $isMaintenance;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel('system-events'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'maintenance.toggled';
    }
}
