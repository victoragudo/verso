<?php

namespace App\Verso\Editor\Blocks;

use App\Verso\Editor\BlockRenderer;
use App\Verso\Editor\Rules\SafeUrl;
use App\Verso\Editor\Support\BlockData;

// A grid of images. attrs.mediaIds lists the media, attrs.images keeps the data needed to show them.
class GalleryBlock extends BaseBlock
{
    public function __construct(protected ImageBlock $image) {}

    public function name(): string
    {
        return 'gallery';
    }

    public function rules(): array
    {
        return [
            'mediaIds' => ['nullable', 'array'],
            'mediaIds.*' => ['integer', 'min:1'],
            'columns' => ['nullable', 'integer', 'between:1,6'],
            'images' => ['nullable', 'array'],
            'images.*' => ['array'],
            'images.*.mediaId' => ['nullable', 'integer', 'min:1'],
            'images.*.src' => ['required', 'string', 'max:2048', new SafeUrl],
            'images.*.alt' => ['nullable', 'string', 'max:500'],
            'images.*.caption' => ['nullable', 'string', 'max:2000'],
            'images.*.width' => ['nullable', 'integer', 'min:1'],
            'images.*.height' => ['nullable', 'integer', 'min:1'],
            'caption' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function render(BlockData $block, BlockRenderer $renderer): string
    {
        $items = '';

        foreach ($block->list('images') as $image) {
            $tag = is_array($image) ? $this->image->image($image, $renderer, (string) config('verso.media.images.gallery_sizes')) : '';

            if (is_array($image) && $tag !== '') {
                $caption = is_string($image['caption'] ?? null) ? $image['caption'] : '';
                $items .= '<figure class="verso-gallery__item">'.$tag.$this->caption($caption, $renderer).'</figure>';
            }
        }

        if ($items === '') {
            return '';
        }

        $columns = max(1, min(6, $block->int('columns', 3) ?? 3));

        return '<figure class="verso-gallery"'.$this->attribute('data-columns', $columns).'>'
            .$items.$this->caption($block->string('caption'), $renderer).'</figure>';
    }
}
