<?php

namespace App\Verso\Editor\Styles;

// Turns attrs.design (and the admin only attrs.customCss) of a block into one scoped CSS class.
// Same styles give the same class, so a page prints each rule once. No style attributes are written.
class BlockStyleCompiler
{
    // Prefix of the generated class names.
    public const CLASS_PREFIX = 'vs-';

    // Words that are never allowed in custom CSS, because they load things or break out of the rule.
    protected const BLOCKED_CSS = ['{', '}', '<', '>', '@', '\\', 'url(', 'expression(', 'javascript:', 'behavior', '-moz-binding'];

    /**
     * @param  array<string, int>  $breakpoints  largest width in pixels of each screen size, like ["tablet" => 1024, "mobile" => 640]
     */
    public function __construct(
        protected BlockStyleSchema $schema,
        protected array $breakpoints,
        protected int $maxCustomCss,
    ) {}

    /**
     * The class and the CSS rules for a block, or null when the block has no valid styles.
     *
     * @param  array<mixed>  $attrs
     */
    public function compile(array $attrs): ?CompiledStyle
    {
        $style = is_array($attrs[BlockStyleSchema::ATTR] ?? null) ? $attrs[BlockStyleSchema::ATTR] : [];
        $declarations = $this->declarations($style);
        $custom = $this->sanitizeCustomCss($attrs[BlockStyleSchema::CUSTOM_CSS_ATTR] ?? null);

        if ($custom !== '') {
            $declarations['base'][] = $custom;
        }

        $declarations = array_filter($declarations);

        if ($declarations === []) {
            return null;
        }

        $class = self::CLASS_PREFIX.substr(hash('xxh128', (string) json_encode($declarations)), 0, 10);

        return new CompiledStyle($class, $this->rules($class, $declarations));
    }

    // Keeps only "property: value;" lines with safe text. Returns an empty text when nothing is left.
    public function sanitizeCustomCss(mixed $css): string
    {
        if (! is_string($css) || trim($css) === '') {
            return '';
        }

        $css = mb_substr(str_replace(["\r", "\n"], ' ', $css), 0, $this->maxCustomCss);
        $kept = [];

        foreach (explode(';', $css) as $line) {
            if (preg_match('/^\s*(-?[a-z][a-z-]{0,40})\s*:\s*([^;]{1,300})$/i', $line, $match) !== 1) {
                continue;
            }

            if ($this->containsBlocked($match[2]) || $this->containsBlocked($match[1])) {
                continue;
            }

            $kept[] = strtolower($match[1]).':'.trim($match[2]);
        }

        return implode(';', $kept);
    }

    /**
     * CSS declarations grouped by screen size, in the order base, tablet, mobile.
     *
     * @param  array<mixed>  $style
     * @return array<string, list<string>>
     */
    protected function declarations(array $style): array
    {
        $declarations = array_fill_keys(BlockStyleSchema::DEVICES, []);

        if ($this->schema->errors($style) !== []) {
            return $declarations;
        }

        foreach ($this->schema->options() as $path => [$property, $kind, $rule]) {
            $value = data_get($style, $path);

            if ($value === null) {
                continue;
            }

            foreach ($this->schema->byDevice($value) as $device => $single) {
                $css = $this->schema->css($kind, $single, $rule);

                if ($device !== '' && $css !== null && $css !== '') {
                    $declarations[$device][] = $property.':'.($kind === 'overlay' ? 'inset 0 0 0 100vmax '.$css : $css);
                }
            }
        }

        return $declarations;
    }

    /**
     * @param  array<string, list<string>>  $declarations
     */
    protected function rules(string $class, array $declarations): string
    {
        $css = '';

        foreach ($declarations as $device => $lines) {
            $rule = '.'.$class.'{'.implode(';', $lines).'}';
            $width = $this->breakpoints[$device] ?? null;
            $css .= $device === 'base' || $width === null ? $rule : '@media (max-width:'.$width.'px){'.$rule.'}';
        }

        return $css;
    }

    protected function containsBlocked(string $text): bool
    {
        $text = strtolower($text);

        foreach (self::BLOCKED_CSS as $word) {
            if (str_contains($text, $word)) {
                return true;
            }
        }

        return false;
    }
}
