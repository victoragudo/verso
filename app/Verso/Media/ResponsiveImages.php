<?php

namespace App\Verso\Media;

use App\Verso\Media\Models\Media;

// Finds the media of an image block and gives its responsive img attributes.
class ResponsiveImages
{
    /** @var array<int, Media|null> */
    protected array $found = [];

    public function __construct(protected ImageUrl $urls) {}

    /**
     * Attributes with a srcset for a resizable image, or null when the media is missing.
     *
     * @return array{src: string, srcset: string, sizes: string, width: int|null, height: int|null, alt: string}|null
     */
    public function attributes(mixed $mediaId, string $sizes): ?array
    {
        $media = $this->find($mediaId);

        if ($media === null || ! $media->isResizable()) {
            return null;
        }

        return $this->urls->attributes($media, $sizes);
    }

    // Loads each media once per request, so a gallery does not repeat queries for the same file.
    protected function find(mixed $mediaId): ?Media
    {
        $id = is_numeric($mediaId) ? (int) $mediaId : 0;

        if ($id < 1) {
            return null;
        }

        if (! array_key_exists($id, $this->found)) {
            $this->found[$id] = Media::query()->find($id);
        }

        return $this->found[$id];
    }
}
