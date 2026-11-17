<?php

namespace App\Verso\Theme\Support;

use App\Verso\Content\Models\Entry;
use App\Verso\Plugins\ContentRenderer;
use App\Verso\Theme\ThemeManager;
use Illuminate\Contracts\View\Factory as ViewFactory;
use Illuminate\Http\Response;
use InvalidArgumentException;

// Builds HTTP responses from the views of the active theme.
class ThemeResponse
{
    public function __construct(
        protected ViewFactory $views,
        protected ContentRenderer $content,
    ) {}

    /**
     * Render "theme::<view>" with the given data.
     *
     * @param  array<string, mixed>  $data
     */
    public function view(string $view, array $data = [], int $status = 200): Response
    {
        $name = $this->name($view);

        if (! $this->views->exists($name)) {
            throw new InvalidArgumentException("The theme has no [{$view}] view.");
        }

        return new Response($this->views->make($name, $data)->render(), $status);
    }

    // Show one entry. A theme can add "entry-<type>" (like "entry-page") to style a type.
    public function entry(Entry $entry): Response
    {
        $entry->loadMissing(['author', 'terms']);

        return $this->view($this->entryView($entry->type), [
            'entry' => $entry,
            'content' => $this->content->render($entry),
        ]);
    }

    public function notFound(): Response
    {
        return $this->view('404', [], 404);
    }

    // The most specific entry view that exists for a content type.
    public function entryView(string $type): string
    {
        return $this->views->exists($this->name('entry-'.$type)) ? 'entry-'.$type : 'entry';
    }

    // The most specific term archive view: a theme or plugin can add "taxonomy-<name>" (like "taxonomy-product_category").
    public function taxonomyView(string $taxonomy): string
    {
        return $this->views->exists($this->name('taxonomy-'.$taxonomy)) ? 'taxonomy-'.$taxonomy : 'taxonomy';
    }

    protected function name(string $view): string
    {
        return ThemeManager::NAMESPACE.'::'.$view;
    }
}
