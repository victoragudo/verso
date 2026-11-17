<?php

namespace App\Verso\Theme\Customizer;

use App\Verso\Media\Models\Media;
use Illuminate\Validation\Rule;
use InvalidArgumentException;

// One customizer field from theme.json, like an accent color or the layout width.
final readonly class ThemeSettingField
{
    // Setting keys and CSS variable names a theme may use.
    public const KEY_PATTERN = '/^[a-z][a-z0-9_]{0,59}$/';

    public const CSS_PATTERN = '/^--[a-z][a-z0-9-]{0,59}$/';

    protected const COLOR_PATTERN = '/^#[0-9a-f]{6}$/i';

    // Units a size field may use.
    protected const UNITS = ['px', 'rem', 'em', '%', 'ch'];

    /**
     * @param  list<string>  $options  font keys the field offers
     */
    public function __construct(
        public string $key,
        public ThemeSettingType $type,
        public string $label,
        public mixed $default,
        public ?string $css = null,
        public string $help = '',
        public array $options = [],
        public int $min = 0,
        public int $max = 0,
        public string $unit = '',
        public int $maxLength = 0,
    ) {}

    /**
     * Build a field from theme.json data. Throws with a plain message when the data is wrong.
     *
     * @param  array<mixed>  $data
     * @param  list<string>  $fonts  keys of the safe font list
     */
    public static function fromArray(string $key, array $data, array $fonts, int $textMax): self
    {
        if (preg_match(self::KEY_PATTERN, $key) !== 1) {
            throw new InvalidArgumentException("The setting key \"{$key}\" must be lowercase letters, digits and underscores.");
        }

        $type = ThemeSettingType::tryFrom((string) ($data['type'] ?? ''))
            ?? throw new InvalidArgumentException("The setting \"{$key}\" has an unknown type. Use color, font, media, size, text or toggle.");

        $css = $data['css'] ?? null;

        if ($css !== null && (! is_string($css) || preg_match(self::CSS_PATTERN, $css) !== 1)) {
            throw new InvalidArgumentException("The setting \"{$key}\" has a CSS variable name that is not valid, like \"--accent\".");
        }

        if ($css !== null && in_array($type, [ThemeSettingType::Media, ThemeSettingType::Text, ThemeSettingType::Toggle], true)) {
            throw new InvalidArgumentException("The setting \"{$key}\" cannot be a CSS variable.");
        }

        $options = $type === ThemeSettingType::Font ? array_values(array_map(strval(...), (array) ($data['options'] ?? $fonts))) : [];

        if (array_diff($options, $fonts) !== []) {
            throw new InvalidArgumentException("The setting \"{$key}\" offers fonts that are not in the safe font list.");
        }

        $unit = (string) ($data['unit'] ?? 'px');

        if ($type === ThemeSettingType::Size && ! in_array($unit, self::UNITS, true)) {
            throw new InvalidArgumentException("The setting \"{$key}\" has an unknown unit. Use ".implode(', ', self::UNITS).'.');
        }

        $field = new self(
            key: $key,
            type: $type,
            label: is_string($data['label'] ?? null) && $data['label'] !== '' ? mb_substr($data['label'], 0, 80) : ucfirst(str_replace('_', ' ', $key)),
            default: $data['default'] ?? null,
            css: $css,
            help: is_string($data['help'] ?? null) ? mb_substr($data['help'], 0, 200) : '',
            options: $options,
            min: (int) ($data['min'] ?? 0),
            max: (int) ($data['max'] ?? 0),
            unit: $type === ThemeSettingType::Size ? $unit : '',
            maxLength: $type === ThemeSettingType::Text ? min($textMax, max(1, (int) ($data['max_length'] ?? $textMax))) : 0,
        );

        if ($type === ThemeSettingType::Size && $field->min >= $field->max) {
            throw new InvalidArgumentException("The setting \"{$key}\" needs a min lower than its max.");
        }

        if ($field->default !== null && ! $field->accepts($field->default)) {
            throw new InvalidArgumentException("The default value of the setting \"{$key}\" is not valid.");
        }

        return $field;
    }

    /**
     * Validation rules for a value sent from the customizer form.
     *
     * @return list<mixed>
     */
    public function rules(): array
    {
        return match ($this->type) {
            ThemeSettingType::Color => ['nullable', 'string', 'regex:'.self::COLOR_PATTERN],
            ThemeSettingType::Font => ['nullable', 'string', Rule::in($this->options)],
            ThemeSettingType::Media => ['nullable', 'integer', Rule::exists('media', 'id')],
            ThemeSettingType::Size => ['nullable', 'integer', 'min:'.$this->min, 'max:'.$this->max],
            ThemeSettingType::Text => ['nullable', 'string', 'max:'.$this->maxLength],
            ThemeSettingType::Toggle => ['nullable', 'boolean'],
        };
    }

    // True when a stored or default value is safe to use for this field.
    public function accepts(mixed $value): bool
    {
        return match ($this->type) {
            ThemeSettingType::Color => is_string($value) && preg_match(self::COLOR_PATTERN, $value) === 1,
            ThemeSettingType::Font => is_string($value) && in_array($value, $this->options, true),
            ThemeSettingType::Media => is_int($value) && $value > 0,
            ThemeSettingType::Size => is_int($value) && $value >= $this->min && $value <= $this->max,
            ThemeSettingType::Text => is_string($value) && mb_strlen($value) <= $this->maxLength,
            ThemeSettingType::Toggle => is_bool($value),
        };
    }

    // Turn a form value into the stored type, like "70" into 70.
    public function cast(mixed $value): mixed
    {
        if ($value === null || $value === '') {
            return null;
        }

        return match ($this->type) {
            ThemeSettingType::Media, ThemeSettingType::Size => is_numeric($value) ? (int) $value : $value,
            ThemeSettingType::Color => is_string($value) ? strtolower($value) : $value,
            ThemeSettingType::Toggle => filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? $value,
            default => $value,
        };
    }

    /**
     * The CSS value of the field, like "#9a3412" or "62rem". Null when the field has no CSS variable.
     *
     * @param  array<string, string>  $fontStacks
     */
    public function cssValue(mixed $value, array $fontStacks): ?string
    {
        if ($this->css === null || ! $this->accepts($value)) {
            return null;
        }

        return match ($this->type) {
            ThemeSettingType::Color => strtolower((string) $value),
            ThemeSettingType::Font => $fontStacks[(string) $value] ?? null,
            ThemeSettingType::Size => ((int) $value).$this->unit,
            default => null,
        };
    }

    // True when the value points at an existing media item.
    public function mediaExists(mixed $value): bool
    {
        return $this->type === ThemeSettingType::Media && is_int($value) && Media::query()->whereKey($value)->exists();
    }

    /**
     * Data for the admin customizer form.
     *
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'key' => $this->key,
            'type' => $this->type->value,
            'label' => $this->label,
            'help' => $this->help,
            'default' => $this->default,
            'options' => $this->options,
            'min' => $this->min,
            'max' => $this->max,
            'unit' => $this->unit,
            'maxLength' => $this->maxLength,
        ];
    }
}
