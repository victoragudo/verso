<?php

namespace App\Verso\Editor\Blocks;

use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Support\BlockData;

// A paragraph of text with inline marks.
class ParagraphBlock extends BaseBlock
{
    public function name(): string
    {
        return 'paragraph';
    }

    public function render(BlockData $block, BlockRenderer $renderer): string
    {
        $html = $renderer->sanitizeInline($block->content);

        return trim($html) === '' ? '' : '<p>'.$html.'</p>';
    }
}
