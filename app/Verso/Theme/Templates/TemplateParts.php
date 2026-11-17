<?php

namespace App\Verso\Theme\Templates;

use App\Verso\Theme\Theme;
use App\Verso\Theme\ThemeManager;

// Reusable theme pieces in views/parts, like a header or a footer with variants ("footer-minimal").
class TemplateParts
{
    // Folder of parts inside the views folder of a theme.
    public const FOLDER = 'parts';

    // Part and variant names: lowercase letters, digits, dashes and underscores.
    public const NAME_PATTERN = '/^[a-z0-9][a-z0-9_-]*$/';

    public function __construct(
        protected TemplateResolver $resolver,
        protected ThemeManager $themes,
    ) {}

    // The view to include for a part: parts.{name}-{variant}, then parts.{name}. Null when the theme has neither.
    public function view(string $name, ?string $variant = null): ?string
    {
        if (preg_match(self::NAME_PATTERN, $name) !== 1) {
            return null;
        }

        $names = [];

        if ($variant !== null && $variant !== '' && preg_match(self::NAME_PATTERN, $variant) === 1) {
            $names[] = self::FOLDER.".{$name}-{$variant}";
        }

        $names[] = self::FOLDER.".{$name}";

        $lookup = $this->resolver->resolve(new TemplateCandidates(TemplateContext::Part, $names));

        return $lookup->chosen === null ? null : $this->resolver->viewName($lookup->chosen);
    }

    /**
     * Part files a theme and its parents ship, like ["footer", "footer-minimal", "header"].
     *
     * @return list<string>
     */
    public function available(Theme $theme): array
    {
        $parts = [];

        foreach ($this->themes->lineage($theme) as $member) {
            foreach (glob($member->viewsPath().'/'.self::FOLDER.'/*.blade.php') ?: [] as $file) {
                $parts[] = basename($file, '.blade.php');
            }
        }

        $parts = array_values(array_unique($parts));
        sort($parts);

        return $parts;
    }
}
