<?php

namespace App\Verso\Seo\Audit\Checks;

use App\Verso\Seo\Audit\IssueFix;
use App\Verso\Seo\Audit\SeoCheck;

// Shared defaults of the core checks.
abstract class BaseCheck implements SeoCheck
{
    public function fix(): ?IssueFix
    {
        return null;
    }

    // "1 page" or "3 pages".
    protected function count(int $count, string $singular, string $plural): string
    {
        return $count.' '.($count === 1 ? $singular : $plural);
    }
}
