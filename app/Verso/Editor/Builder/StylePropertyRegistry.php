<?php

namespace App\Verso\Editor\Builder;

/**
 * Keeps the style options of the Styles panel. The style schema and compiler read them.
 *
 * @extends Registry<StyleProperty>
 */
class StylePropertyRegistry extends Registry
{
    public function register(StyleProperty $property): void
    {
        $this->put($property->path, $property);
    }

    /** @return list<StyleProperty> */
    public function all(): array
    {
        return array_values($this->items);
    }

    /**
     * Path => [CSS property, value kind], the shape the style schema uses.
     *
     * @return array<string, array{0: string, 1: string}>
     */
    public function options(): array
    {
        return array_map(fn (StyleProperty $property): array => [$property->cssProperty, $property->kind], $this->items);
    }

    /** @return list<array{path: string, kind: string, css: string, label: string, group: string, control: string, options: list<string>}> */
    public function toArray(): array
    {
        return array_map(fn (StyleProperty $property): array => $property->toArray(), $this->all());
    }
}
