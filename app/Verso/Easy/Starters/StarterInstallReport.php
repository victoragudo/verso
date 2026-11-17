<?php

namespace App\Verso\Easy\Starters;

// What installing a starter site did: pages made, updated or left alone, plugins turned on or missing.
final readonly class StarterInstallReport
{
    /**
     * @param  list<string>  $created  titles of new pages and posts
     * @param  list<string>  $updated  titles of pages a starter made before and that got the new content
     * @param  list<string>  $skipped  titles of pages left alone, because the site already had them
     * @param  list<string>  $pluginsEnabled  slugs turned on now
     * @param  list<string>  $pluginsMissing  slugs that are not installed or cannot be turned on
     */
    public function __construct(
        public string $starter,
        public string $label,
        public array $created = [],
        public array $updated = [],
        public array $skipped = [],
        public array $pluginsEnabled = [],
        public array $pluginsMissing = [],
        public ?int $frontPageId = null,
    ) {}

    // One friendly line for the toast after the install.
    public function message(): string
    {
        $made = count($this->created) + count($this->updated);
        $message = "Your site is ready: {$made} ".($made === 1 ? 'page' : 'pages')." from the \"{$this->label}\" starter.";

        if ($this->skipped !== []) {
            $message .= ' We kept your own '.implode(', ', $this->skipped).'.';
        }

        return $message;
    }

    /**
     * @return array{starter: string, created: list<string>, updated: list<string>, skipped: list<string>, pluginsEnabled: list<string>, pluginsMissing: list<string>, frontPageId: int|null}
     */
    public function toArray(): array
    {
        return [
            'starter' => $this->starter,
            'created' => $this->created,
            'updated' => $this->updated,
            'skipped' => $this->skipped,
            'pluginsEnabled' => $this->pluginsEnabled,
            'pluginsMissing' => $this->pluginsMissing,
            'frontPageId' => $this->frontPageId,
        ];
    }
}
