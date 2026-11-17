<?php

namespace App\Verso\Editor;

use App\Verso\Editor\Contracts\InlineExpander;
use App\Verso\Editor\Support\BlockData;
use App\Verso\Editor\Support\HtmlSanitizer;
use App\Verso\Editor\Support\UrlSanitizer;

// Turns entry blocks into safe HTML using the renderers in the block registry.
class BlockRenderer
{
    protected ?InlineExpander $expander = null;

    public function __construct(
        protected BlockRegistry $registry,
        protected HtmlSanitizer $sanitizer,
        protected UrlSanitizer $urls,
        protected int $maxDepth,
    ) {}

    /**
     * @param  array<int, mixed>  $blocks
     */
    public function render(array $blocks): string
    {
        return $this->renderList($blocks, 0);
    }

    // Unknown block types render nothing.
    /** @param array<mixed> $block */
    public function renderBlock(array $block, int $depth = 0): string
    {
        $data = BlockData::from($block, $depth);
        $type = $this->registry->find($data->type);

        if ($type === null || $depth >= $this->maxDepth) {
            return '';
        }

        return $type->render($data, $this);
    }

    // Renders the children a block accepts. Other children are skipped.
    public function renderChildren(BlockData $parent): string
    {
        $type = $this->registry->find($parent->type);

        if ($type === null) {
            return '';
        }

        $children = array_filter(
            $parent->children,
            fn (array $child): bool => is_string($child['type'] ?? null) && $type->acceptsChild($child['type']),
        );

        return $this->renderList($children, $parent->depth + 1);
    }

    // Keeps only allowed inline tags and safe links. Everything else is removed.
    public function sanitizeInline(string $html): string
    {
        return $this->sanitizer->inline($html);
    }

    // Shortcodes (or other inline tokens) are expanded by this, when set.
    public function setInlineExpander(?InlineExpander $expander): void
    {
        $this->expander = $expander;
    }

    /**
     * Text parts and block parts of sanitized inline HTML. Without an expander it is one text part.
     *
     * @return list<array{html: string, block: bool}>
     */
    public function inlineSegments(string $html): array
    {
        return $this->expander?->segments($html) ?? [['html' => $html, 'block' => false]];
    }

    /**
     * @return list<string>
     */
    public function inlineNames(string $html): array
    {
        return $this->expander?->names($html) ?? [];
    }

    public function sanitizer(): HtmlSanitizer
    {
        return $this->sanitizer;
    }

    public function urls(): UrlSanitizer
    {
        return $this->urls;
    }

    /**
     * @param  array<int, mixed>  $blocks
     */
    protected function renderList(array $blocks, int $depth): string
    {
        $html = '';

        foreach ($blocks as $block) {
            if (is_array($block)) {
                $html .= $this->renderBlock($block, $depth);
            }
        }

        return $html;
    }
}
