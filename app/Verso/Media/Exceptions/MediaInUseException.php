<?php

namespace App\Verso\Media\Exceptions;

use App\Verso\Content\Models\Entry;
use Illuminate\Support\Collection;
use RuntimeException;

// Thrown when someone tries to delete a file that entries still use.
class MediaInUseException extends RuntimeException
{
    /**
     * @param  Collection<int, Entry>  $entries
     */
    public function __construct(public readonly Collection $entries)
    {
        $count = $entries->count();

        parent::__construct($count === 1
            ? 'This file is used in 1 entry.'
            : "This file is used in {$count} entries.");
    }
}
