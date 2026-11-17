<?php

namespace App\Verso\Plugins\Blocks;

use App\Verso\Plugins\Contracts\EmbeddableBlock;
use App\Verso\Plugins\Contracts\HasBlockCategory;
use App\Verso\Plugins\Contracts\HasBlockFields;
use App\Verso\Plugins\Contracts\HasChildBlocks;
use App\Verso\Plugins\Contracts\PluginBlock;

// Keeps the block types that plugins add.
class PluginBlockRegistry
{
    /** @var array<string, PluginBlock> */
    protected array $blocks = [];

    /** @var array<string, string> block name => plugin slug */
    protected array $plugins = [];

    public function register(PluginBlock $block, string $plugin = ''): void
    {
        $this->blocks[$block->name()] = $block;
        $this->plugins[$block->name()] = $plugin;
    }

    // Slug of the plugin that added the block, or an empty text.
    public function pluginOf(string $name): string
    {
        return $this->plugins[$name] ?? '';
    }

    public function has(string $name): bool
    {
        return isset($this->blocks[$name]);
    }

    public function find(string $name): ?PluginBlock
    {
        return $this->blocks[$name] ?? null;
    }

    /**
     * @return array<string, PluginBlock>
     */
    public function all(): array
    {
        return $this->blocks;
    }

    /**
     * Name, label, description, fields and children flag of each block, for the editor.
     *
     * The shortcode flag and attr aliases let the editor turn shortcodes into blocks and chips.
     *
     * @return list<array{name: string, label: string, description: string, fields: list<array<string, mixed>>, children: bool, shortcode: bool, aliases: array<string, string>, category?: string}>
     */
    public function toArray(): array
    {
        return array_values(array_map(
            fn (PluginBlock $block): array => [
                'name' => $block->name(),
                'label' => $block->label(),
                'description' => $block instanceof HasBlockFields ? $block->description() : '',
                'fields' => $block instanceof HasBlockFields
                    ? array_map(fn (BlockField $field): array => $field->toArray(), $block->fields())
                    : [],
                'children' => $block instanceof HasChildBlocks,
                'shortcode' => $block instanceof HasBlockFields && (! $block instanceof EmbeddableBlock || $block->shortcode()),
                'aliases' => $block instanceof EmbeddableBlock ? $block->attributeAliases() : [],
                ...($block instanceof HasBlockCategory ? ['category' => $block->category()] : []),
            ],
            $this->blocks,
        ));
    }
}
