<?php

namespace App\Verso\Easy\Support;

use App\Verso\Core\Settings\Settings;
use Illuminate\Support\Carbon;

// Reads and saves the Easy mode settings of the site, like the starter site that was chosen.
class EasyState
{
    // Key of the chosen starter site.
    public const STARTER = 'easy.starter';

    // When the starter site was installed (ISO 8601, UTC).
    public const STARTED_AT = 'easy.started_at';

    public function __construct(protected Settings $settings) {}

    // Key of the starter site that was installed last, or null when none was chosen yet.
    public function starter(): ?string
    {
        $key = $this->settings->get(self::STARTER);

        return is_string($key) && $key !== '' ? $key : null;
    }

    public function hasStarter(): bool
    {
        return $this->starter() !== null;
    }

    public function rememberStarter(string $key): void
    {
        $this->settings->setMany([
            self::STARTER => $key,
            self::STARTED_AT => Carbon::now('UTC')->toIso8601String(),
        ]);
    }
}
