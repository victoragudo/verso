<?php

namespace App\Verso\System\Config;

// The unit a number is stored in. Sizes and times can be shown in bigger units in the admin.
enum Unit: string
{
    case Bytes = 'bytes';
    case Kilobytes = 'kb';
    case Megabytes = 'mb';
    case Milliseconds = 'ms';
    case Seconds = 'seconds';
    case Minutes = 'minutes';
    case Hours = 'hours';
    case Days = 'days';
    case Items = 'items';
    case Characters = 'characters';
    case Pixels = 'pixels';
    case Percent = 'percent';
    case Requests = 'requests';
    case None = 'none';

    // "size" or "time" for units that can be converted, null for the others.
    public function dimension(): ?string
    {
        return match ($this) {
            self::Bytes, self::Kilobytes, self::Megabytes => 'size',
            self::Milliseconds, self::Seconds, self::Minutes, self::Hours, self::Days => 'time',
            default => null,
        };
    }

    // How many of the smallest unit (bytes or milliseconds) one of this unit holds.
    public function factor(): int
    {
        return match ($this) {
            self::Kilobytes => 1024,
            self::Megabytes => 1024 ** 2,
            self::Seconds => 1000,
            self::Minutes => 60_000,
            self::Hours => 3_600_000,
            self::Days => 86_400_000,
            default => 1,
        };
    }

    // Short name shown next to an input, like "MB".
    public function label(): string
    {
        return match ($this) {
            self::Bytes => 'bytes',
            self::Kilobytes => 'KB',
            self::Megabytes => 'MB',
            self::Milliseconds => 'ms',
            self::Percent => '%',
            self::None => '',
            default => $this->value,
        };
    }

    // Turn a value in this unit into bytes. Only for size units.
    public function toBytes(int|float $value): int
    {
        return (int) round($value * $this->factor());
    }
}
