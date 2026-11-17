<?php

namespace App\Verso\Updates\Enums;

// The state of one core update run.
enum UpdateStatus: string
{
    case Pending = 'pending';
    case Running = 'running';
    case Completed = 'completed';
    case Failed = 'failed';
    case RolledBack = 'rolled_back';

    // True when the run will not change any more.
    public function isFinished(): bool
    {
        return ! in_array($this, [self::Pending, self::Running], true);
    }

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Waiting',
            self::Running => 'Running',
            self::Completed => 'Completed',
            self::Failed => 'Failed',
            self::RolledBack => 'Rolled back',
        };
    }
}
