<?php

namespace App\Verso\Editor\Builder;

use App\Verso\Theme\ThemeManager;

// Limits the active theme puts on the editor through "editor" in theme.json, so people stay inside the theme design.
// Example: {"editor": {"blocks": ["paragraph", "heading"], "colors": ["#1f6f5c"], "fonts": ["body"], "spacing": ["1rem", "2rem"]}}
class ThemeEditorLimits
{
    // A hex color like #1f6f5c.
    protected const string HEX = '/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i';

    // A short name like "paragraph", "body" or "my-plugin/card".
    protected const string NAME = '/^[a-z0-9][a-z0-9\/_-]{0,80}$/';

    // A length like 1rem, 24px or 0.
    protected const string LENGTH = '/^(0|\d{1,4}(\.\d{1,3})?(px|rem|em|%|vw|vh|ch))$/';

    public function __construct(protected ThemeManager $themes) {}

    /** @return list<string>|null block names the theme allows, null when it allows every block */
    public function blocks(): ?array
    {
        return $this->list('blocks', self::NAME);
    }

    /** @return list<string>|null */
    public function colors(): ?array
    {
        return $this->list('colors', self::HEX);
    }

    /** @return list<string>|null */
    public function fonts(): ?array
    {
        return $this->list('fonts', self::NAME);
    }

    /** @return list<string>|null */
    public function spacing(): ?array
    {
        return $this->list('spacing', self::LENGTH);
    }

    /** @return array{blocks: list<string>|null, colors: list<string>|null, fonts: list<string>|null, spacing: list<string>|null} */
    public function toArray(): array
    {
        return ['blocks' => $this->blocks(), 'colors' => $this->colors(), 'fonts' => $this->fonts(), 'spacing' => $this->spacing()];
    }

    /** @return list<string>|null the valid values of one list, null when theme.json does not set it */
    protected function list(string $key, string $pattern): ?array
    {
        $values = $this->themes->active()->editor[$key] ?? null;

        if (! is_array($values)) {
            return null;
        }

        return array_values(array_filter(
            array_map(fn (mixed $value): string => is_string($value) ? trim($value) : '', $values),
            fn (string $value): bool => preg_match($pattern, $value) === 1,
        ));
    }
}
