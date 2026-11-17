<?php

namespace App\Verso\Editor\Blocks;

use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Support\BlockData;
use Illuminate\Validation\Rule;

// A box that holds other blocks, sections too. With attrs.style it becomes a flex or grid layout.
// It is the main layout block of headers, footers and landing pages.
class SectionBlock extends BaseBlock
{
    // HTML elements a section can be.
    public const TAGS = ['div', 'section', 'header', 'footer', 'aside', 'nav', 'main', 'article'];

    // Plain names of the elements for the editor.
    public const TAG_LABELS = [
        'div' => 'Plain box', 'section' => 'Section', 'header' => 'Header area', 'footer' => 'Footer area',
        'aside' => 'Side note', 'nav' => 'Navigation', 'main' => 'Main content', 'article' => 'Article',
    ];

    public function name(): string
    {
        return 'section';
    }

    public function rules(): array
    {
        return [
            'tag' => ['sometimes', 'string', Rule::in(self::TAGS)],
            'label' => ['sometimes', 'nullable', 'string', 'max:120'],
        ];
    }

    // Any block fits inside, except a single column (that one belongs in "columns").
    public function acceptsChild(string $type): bool
    {
        return $type !== 'column';
    }

    public function render(BlockData $block, BlockRenderer $renderer): string
    {
        $tag = in_array($block->attrs['tag'] ?? null, self::TAGS, true) ? $block->attrs['tag'] : 'div';
        $label = is_string($block->attrs['label'] ?? null) && $block->attrs['label'] !== '' ? $block->attrs['label'] : null;

        return '<'.$tag.' class="verso-section"'.$this->attribute('aria-label', $label).'>'.$renderer->renderChildren($block).'</'.$tag.'>';
    }

    /**
     * How the editor shows the section: a box with a "Kind of area" field that holds other blocks.
     *
     * @return array<string, mixed>
     */
    public static function editorDefinition(): array
    {
        return [
            'name' => 'section',
            'label' => 'Section',
            'description' => 'A box that groups blocks side by side or stacked.',
            'fields' => [[
                'name' => 'tag', 'label' => 'Kind of area', 'type' => 'select', 'default' => 'div',
                'options' => array_map(fn (string $tag): array => ['value' => $tag, 'label' => self::TAG_LABELS[$tag]], self::TAGS),
                'help' => 'Helps screen readers. "Plain box" fits most cases.', 'required' => false, 'min' => null, 'max' => null,
            ]],
            'children' => true,
            'shortcode' => false,
            'aliases' => [],
        ];
    }
}
