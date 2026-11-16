<?php

namespace App\Verso\Plugins\Blocks;

use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Blocks\BaseBlock;
use App\Verso\Editor\Support\BlockData;
use App\Verso\Plugins\Contracts\PluginBlock;

// Lets the core block registry validate and render a plugin block.
class PluginBlockAdapter extends BaseBlock
{
    public function __construct(protected PluginBlock $block) {}

    public function name(): string
    {
        return $this->block->name();
    }

    public function render(BlockData $block, BlockRenderer $renderer): string
    {
        return $this->block->render([
            'id' => $block->id,
            'type' => $block->type,
            'attrs' => $block->attrs,
            'content' => $block->content,
            'children' => $block->children,
        ]);
    }
}
