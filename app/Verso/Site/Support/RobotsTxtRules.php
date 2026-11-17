<?php

namespace App\Verso\Site\Support;

// Checks robots.txt text line by line. Returns the first problem, or null when the text is fine.
class RobotsTxtRules
{
    // Field names search engines understand (lowercase).
    public const FIELDS = ['user-agent', 'disallow', 'allow', 'sitemap', 'crawl-delay', 'host', 'clean-param'];

    public function problem(string $text): ?string
    {
        $agent = null;
        $hasAgent = false;

        foreach (preg_split('/\R/', $text) ?: [] as $index => $line) {
            $line = trim((string) preg_replace('/#.*$/', '', $line));
            $number = $index + 1;

            if ($line === '') {
                continue;
            }

            if (preg_match('/^([A-Za-z-]+)\s*:\s*(.*)$/', $line, $match) !== 1) {
                return "Line {$number} needs the form \"Field: value\".";
            }

            $field = strtolower($match[1]);
            $value = trim($match[2]);

            if (! in_array($field, self::FIELDS, true)) {
                return "Line {$number}: \"{$match[1]}\" is not a robots.txt field.";
            }

            if ($field === 'user-agent') {
                $agent = $value;
                $hasAgent = true;

                continue;
            }

            if (in_array($field, ['allow', 'disallow'], true) && ! $hasAgent) {
                return "Line {$number}: add a User-agent line before {$match[1]}.";
            }

            if (in_array($field, ['allow', 'disallow'], true) && $value !== '' && ! str_starts_with($value, '/') && ! str_starts_with($value, '*')) {
                return "Line {$number}: paths start with /.";
            }

            // Blocking everything for every robot hides the site. The "Discourage search engines" switch does that on purpose.
            if ($field === 'disallow' && $agent === '*' && $value === '/') {
                return "Line {$number} blocks the whole site. Use \"Discourage search engines\" for that.";
            }

            if ($field === 'sitemap' && filter_var($value, FILTER_VALIDATE_URL) === false) {
                return "Line {$number}: the sitemap needs a full URL.";
            }

            if ($field === 'crawl-delay' && ! is_numeric($value)) {
                return "Line {$number}: Crawl-delay needs a number of seconds.";
            }
        }

        return null;
    }
}
