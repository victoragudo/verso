<?php

namespace Verso\Plugins\ReadingTime\Blocks;

use App\Verso\Content\Models\Entry;
use App\Verso\Plugins\Contracts\PluginBlock;
use Verso\Plugins\ReadingTime\ReadingTime;
use Verso\Plugins\ReadingTime\ReadingTimeServiceProvider;

// A block that shows the reading time of the entry it sits in.
class ReadingTimeBlock implements PluginBlock
{
    public function __construct(protected ReadingTime $readingTime) {}

    public function name(): string
    {
        return ReadingTimeServiceProvider::BLOCK;
    }

    public function label(): string
    {
        return 'Reading time';
    }

    /**
     * Uses attrs.minutes when the block is shown outside an entry.
     *
     * @param  array<mixed>  $block
     */
    public function render(array $block, ?Entry $entry = null): string
    {
        $attrs = is_array($block['attrs'] ?? null) ? $block['attrs'] : [];

        $minutes = match (true) {
            $entry !== null => $this->readingTime->minutes($entry),
            is_numeric($attrs['minutes'] ?? null) => max(1, (int) $attrs['minutes']),
            default => null,
        };

        return $minutes === null ? '' : $this->readingTime->badge($minutes);
    }
}
