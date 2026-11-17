<?php

namespace App\Verso\Easy\Pages;

use App\Verso\Content\Models\Entry;
use App\Verso\Editor\BlockRenderer;
use App\Verso\Theme\Support\ThemeResponse;
use Symfony\Component\HttpFoundation\Response;

// Draws an entry with the theme from unsaved blocks, in edit mode, for the frame of the visual page editor.
class PageFrame
{
    public function __construct(
        protected ThemeResponse $theme,
        protected BlockRenderer $blocks,
    ) {}

    /**
     * The real page with these blocks for this request only. Nothing is saved and nothing is cached.
     *
     * @param  list<array<string, mixed>>  $blocks
     */
    public function render(Entry $entry, array $blocks): Response
    {
        $copy = clone $entry;
        $copy->blocks = $blocks;
        $this->blocks->showMarkers();

        try {
            $response = $this->theme->entry($copy);
        } finally {
            $this->blocks->showMarkers(false);
        }

        $response->headers->set('Cache-Control', 'no-store, private');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');

        return $response;
    }
}
