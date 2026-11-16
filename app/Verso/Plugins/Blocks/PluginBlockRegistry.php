<?php

namespace App\Verso\Plugins\Blocks;

use App\Verso\Plugins\Contracts\PluginBlock;

// Keeps the block types that plugins add.
class PluginBlockRegistry
{
    /** @var array<string, PluginBlock> */
    protected array $blocks = [];

    public function register(PluginBlock $block): void
    {
        $this->blocks[$block->name()] = $block;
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
     * Name and label of each block, for the editor.
     *
     * @return list<array{name: string, label: string}>
     */
    public function toArray(): array
    {
        return array_values(array_map(
            fn (PluginBlock $block): array => ['name' => $block->name(), 'label' => $block->label()],
            $this->blocks,
        ));
    }
}
