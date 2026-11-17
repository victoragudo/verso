<?php

namespace App\Verso\Theme\Support;

use App\Verso\Content\ContentType;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Content\Taxonomy;
use App\Verso\Plugins\ContentRenderer;
use App\Verso\Theme\Templates\TemplateCandidates;
use App\Verso\Theme\Templates\TemplateContext;
use App\Verso\Theme\Templates\TemplateHierarchy;
use App\Verso\Theme\Templates\TemplateResolver;
use Illuminate\Contracts\View\Factory as ViewFactory;
use Illuminate\Http\Response;
use InvalidArgumentException;

// Builds HTTP responses from the views of the active theme, following the template hierarchy.
class ThemeResponse
{
    public function __construct(
        protected ViewFactory $views,
        protected ContentRenderer $content,
        protected TemplateHierarchy $hierarchy,
        protected TemplateResolver $resolver,
    ) {}

    /**
     * Render one fixed view, like "shop.cart".
     *
     * @param  array<string, mixed>  $data
     */
    public function view(string $view, array $data = [], int $status = 200): Response
    {
        return $this->render(TemplateCandidates::single(TemplateContext::Custom, $view), $data, $status);
    }

    /**
     * Render the first candidate view that exists. Throws when the theme has none of them.
     *
     * @param  array<string, mixed>  $data
     */
    public function render(TemplateCandidates $candidates, array $data = [], int $status = 200): Response
    {
        $chosen = $this->resolver->resolve($candidates)->chosen;
        $name = $this->resolver->viewName((string) $chosen);

        if ($chosen === null || ! $this->views->exists($name)) {
            throw new InvalidArgumentException('The theme has no ['.implode(', ', $candidates->names).'] view.');
        }

        return new Response($this->views->make($name, $data)->render(), $status);
    }

    // Show one entry with the most specific view: page template, front-page, entry-{type}-{slug} and so on.
    public function entry(Entry $entry): Response
    {
        $entry->loadMissing(['author', 'terms']);

        return $this->render($this->hierarchy->forEntry($entry), [
            'entry' => $entry,
            'content' => $this->content->render($entry),
        ]);
    }

    /**
     * Entries of one term, like "/category/travel".
     *
     * @param  array<string, mixed>  $data
     */
    public function term(Taxonomy $taxonomy, Term $term, array $data): Response
    {
        return $this->render($this->hierarchy->forTerm($taxonomy, $term), ['taxonomy' => $taxonomy, 'term' => $term, ...$data]);
    }

    /**
     * Entries of one content type, like "/blog".
     *
     * @param  array<string, mixed>  $data
     */
    public function archive(ContentType $contentType, array $data): Response
    {
        return $this->render($this->hierarchy->forArchive($contentType), ['contentType' => $contentType, ...$data]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function home(array $data): Response
    {
        return $this->render($this->hierarchy->home(), $data);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function search(array $data): Response
    {
        return $this->render($this->hierarchy->search(), $data);
    }

    public function notFound(): Response
    {
        return $this->render($this->hierarchy->notFound(), [], 404);
    }

    // The most specific entry view that exists for a content type, without slug or id views.
    public function entryView(string $type): string
    {
        return $this->views->exists($this->resolver->viewName('entry-'.$type)) ? 'entry-'.$type : 'entry';
    }
}
