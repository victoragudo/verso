<?php

namespace App\Verso\Editor;

use App\Verso\Editor\Builder\DropRuleRegistry;
use App\Verso\Editor\Contracts\InlineExpander;
use App\Verso\Editor\Styles\BlockStyleCompiler;
use App\Verso\Editor\Support\BlockData;
use App\Verso\Editor\Support\HtmlSanitizer;
use App\Verso\Editor\Support\UrlSanitizer;
use Closure;

// Turns entry blocks into safe HTML using the renderers in the block registry.
class BlockRenderer
{
    protected ?InlineExpander $expander = null;

    // How many render() calls are running. Styles are printed by the outermost one.
    protected int $rendering = 0;

    /** @var array<string, string> CSS of the styled blocks of the running render, by class */
    protected array $collected = [];

    public function __construct(
        protected BlockRegistry $registry,
        protected HtmlSanitizer $sanitizer,
        protected UrlSanitizer $urls,
        protected int $maxDepth,
        protected ?BlockStyleCompiler $styles = null,
        protected ?DropRuleRegistry $dropRules = null,
    ) {}

    /**
     * @param  array<int, mixed>  $blocks
     */
    public function render(array $blocks): string
    {
        return $this->withStyles(fn (): string => $this->renderList($blocks, 0));
    }

    // Runs a render (also one that calls renderBlock() block by block, like entry content)
    // and puts the CSS of its styled blocks in front, once.
    public function withStyles(Closure $render): string
    {
        if ($this->rendering++ === 0) {
            $this->collected = [];
        }

        try {
            $html = $render();
        } finally {
            $this->rendering--;
        }

        if ($this->rendering > 0 || $this->collected === []) {
            return $html;
        }

        $css = implode('', $this->collected);
        $this->collected = [];

        return '<style data-verso-block-styles>'.$css.'</style>'.$html;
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

        return $this->applyStyle($type->render($data, $this), $data->attrs);
    }

    // Adds the scoped style class of a block to its first HTML tag and keeps its CSS for the page.
    /** @param array<mixed> $attrs */
    protected function applyStyle(string $html, array $attrs): string
    {
        $style = $this->styles?->compile($attrs);

        if ($style === null || preg_match('/^(\s*<[a-z][a-z0-9-]*)(\s[^>]*)?>/i', $html, $tag) !== 1) {
            return $html;
        }

        $this->collected[$style->class] = $style->css;
        $attributes = $tag[2] ?? '';

        $attributes = preg_match('/\sclass="([^"]*)"/', $attributes) === 1
            ? (string) preg_replace('/\sclass="([^"]*)"/', ' class="$1 '.$style->class.'"', $attributes, 1)
            : $attributes.' class="'.$style->class.'"';

        return $tag[1].$attributes.'>'.substr($html, strlen($tag[0]));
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
            fn (array $child): bool => is_string($child['type'] ?? null)
                && ($this->dropRules?->accepts($type, $child['type']) ?? $type->acceptsChild($child['type'])),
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
