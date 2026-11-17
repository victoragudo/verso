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

    // Style preset and font pair picked on "Make it yours", and when the style was saved last (ISO 8601, UTC).
    public const STYLE_PRESET = 'easy.style_preset';

    public const FONT_PAIR = 'easy.font_pair';

    public const STYLED_AT = 'easy.styled_at';

    public function __construct(protected Settings $settings) {}

    // Key of the starter site that was installed last, or null when none was chosen yet.
    public function starter(): ?string
    {
        return $this->text(self::STARTER);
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

    public function stylePreset(): ?string
    {
        return $this->text(self::STYLE_PRESET);
    }

    public function fontPair(): ?string
    {
        return $this->text(self::FONT_PAIR);
    }

    public function hasStyled(): bool
    {
        return $this->text(self::STYLED_AT) !== null;
    }

    // Records the picks of "Make it yours" and when they were saved.
    public function rememberStyle(?string $preset, ?string $fontPair): void
    {
        $this->settings->setMany([
            self::STYLE_PRESET => $preset,
            self::FONT_PAIR => $fontPair,
            self::STYLED_AT => Carbon::now('UTC')->toIso8601String(),
        ]);
    }

    protected function text(string $key): ?string
    {
        $value = $this->settings->get($key);

        return is_string($value) && $value !== '' ? $value : null;
    }
}
