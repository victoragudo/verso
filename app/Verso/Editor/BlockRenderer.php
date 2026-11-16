<?php

namespace App\Verso\Editor;

// Turns entry blocks into safe HTML. This first version knows paragraphs and headings only.
class BlockRenderer
{
    // Inline tags allowed inside text blocks.
    protected const INLINE_TAGS = ['strong', 'b', 'em', 'i', 'u', 's', 'code', 'a', 'br', 'sub', 'sup', 'mark'];

    /**
     * @param  array<int, mixed>  $blocks
     */
    public function render(array $blocks): string
    {
        $html = '';

        foreach ($blocks as $block) {
            if (is_array($block)) {
                $html .= $this->renderBlock($block);
            }
        }

        return $html;
    }

    // Unknown block types render nothing.
    /** @param array<mixed> $block */
    public function renderBlock(array $block): string
    {
        $type = $block['type'] ?? null;
        $content = is_string($block['content'] ?? null) ? $block['content'] : '';
        $attrs = is_array($block['attrs'] ?? null) ? $block['attrs'] : [];

        return match ($type) {
            'paragraph' => '<p>'.$this->sanitizeInline($content).'</p>',
            'heading' => $this->heading($content, $attrs),
            default => '',
        };
    }

    // Keep only allowed inline tags and safe links. Everything else is removed.
    public function sanitizeInline(string $html): string
    {
        $allowed = '<'.implode('><', self::INLINE_TAGS).'>';
        $html = strip_tags($html, $allowed);

        return (string) preg_replace_callback(
            '#<(/?)([a-z0-9]+)([^>]*)>#i',
            fn (array $match): string => $this->cleanTag($match[1], strtolower($match[2]), $match[3]),
            $html,
        );
    }

    /** @param array<mixed> $attrs */
    protected function heading(string $content, array $attrs): string
    {
        $level = is_numeric($attrs['level'] ?? null) ? (int) $attrs['level'] : 2;
        $level = max(1, min(6, $level));

        return "<h{$level}>".$this->sanitizeInline($content)."</h{$level}>";
    }

    // Drop every attribute, except a safe href on links.
    protected function cleanTag(string $closing, string $tag, string $attributes): string
    {
        if ($closing !== '' || $tag !== 'a') {
            return $tag === 'br' ? '<br>' : "<{$closing}{$tag}>";
        }

        if (preg_match('#href\s*=\s*(["\'])(.*?)\1#i', $attributes, $href) !== 1) {
            return '<a>';
        }

        $url = html_entity_decode($href[2], ENT_QUOTES | ENT_HTML5);

        if (preg_match('#^(https?:|mailto:|/|\#)#i', $url) !== 1) {
            return '<a>';
        }

        return '<a href="'.e($url).'">';
    }
}
