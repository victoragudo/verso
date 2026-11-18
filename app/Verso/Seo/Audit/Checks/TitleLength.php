<?php

namespace App\Verso\Seo\Audit\Checks;

use App\Verso\Seo\Audit\AuditContext;
use App\Verso\Seo\Audit\CheckResult;
use App\Verso\Seo\Audit\Severity;

// SEO titles that are too short to explain the page or too long to show in full.
class TitleLength extends BaseCheck
{
    public function __construct(
        protected int $min,
        protected int $max,
    ) {}

    public function key(): string
    {
        return 'title-length';
    }

    public function label(): string
    {
        return 'Titles that are too long or too short';
    }

    public function description(): string
    {
        return "Search engines show about {$this->max} characters of a title. Aim for {$this->min} to {$this->max} characters with the main words first.";
    }

    public function severity(): Severity
    {
        return Severity::Warning;
    }

    public function run(AuditContext $context): CheckResult
    {
        $entries = $context->indexableEntries();
        $items = [];

        foreach ($entries as $entry) {
            $length = mb_strlen($entry->seoTitle);

            if ($length > $this->max) {
                $items[] = $entry->item("{$length} characters, search engines cut it after about {$this->max}.");
            } elseif ($length < $this->min) {
                $items[] = $entry->item("{$length} characters, use at least {$this->min} to say what the page is about.");
            }
        }

        return CheckResult::of($items, count($entries), $context->maxItems);
    }
}
