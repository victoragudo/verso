<?php

namespace App\Verso\Plugins;

use App\Verso\Content\Models\Entry;
use App\Verso\Editor\BlockRenderer;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\Filters\BlockHtmlFilter;
use App\Verso\Plugins\Filters\EntryContentFilter;

// Renders the HTML of an entry: core blocks, plugin blocks, then the EntryContentFilter.
class ContentRenderer
{
    public function __construct(
        protected BlockRenderer $blocks,
        protected PluginBlockRegistry $pluginBlocks,
    ) {}

    public function render(Entry $entry): string
    {
        $html = '';

        foreach ($entry->blocks ?? [] as $block) {
            $html .= $this->renderBlock($block, $entry);
        }

        return EntryContentFilter::apply($html, $entry);
    }

    /**
     * Renders the children of a block, for plugin blocks that hold other blocks.
     *
     * @param  array<mixed>  $block
     */
    public function renderChildren(array $block, ?Entry $entry = null): string
    {
        $html = '';

        foreach ((array) ($block['children'] ?? []) as $child) {
            if (is_array($child)) {
                $html .= $this->renderBlock($child, $entry);
            }
        }

        return $html;
    }

    /**
     * Plugin blocks are rendered by their plugin, all others by the core renderer.
     * Then the BlockHtmlFilter can change the HTML of the block.
     *
     * @param  array<mixed>  $block
     */
    public function renderBlock(array $block, ?Entry $entry = null): string
    {
        $plugin = is_string($block['type'] ?? null) ? $this->pluginBlocks->find($block['type']) : null;
        $html = $plugin !== null ? $plugin->render($block, $entry) : $this->blocks->renderBlock($block);

        return BlockHtmlFilter::apply($html, $block, $entry);
    }
}
