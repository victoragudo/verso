<?php

namespace App\Verso\Theme\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Content\ContentType;
use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Theme\Support\EntryResolver;
use App\Verso\Theme\Support\ThemeResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response;

// Shows one published entry, like "/blog/my-post" or the nested page "/about/team".
class EntryController extends Controller
{
    public function __construct(
        protected ContentTypeRegistry $types,
        protected EntryResolver $resolver,
        protected ThemeResponse $theme,
    ) {}

    // Entries of a type with a route base, like posts under "/blog". The type comes from the route defaults.
    public function show(string $path, ContentType $contentType): Response|RedirectResponse
    {
        return $this->respond([$contentType->name], $path);
    }

    // The catch-all route: entries of types without a route base, like pages.
    public function page(string $path): Response|RedirectResponse
    {
        $types = array_values(array_map(
            fn (ContentType $type): string => $type->name,
            array_filter($this->types->all(), fn (ContentType $type): bool => trim($type->routeBase, '/') === ''),
        ));

        return $this->respond($types, $path);
    }

    /** @param list<string> $types */
    protected function respond(array $types, string $path): Response|RedirectResponse
    {
        $entry = $this->resolver->resolve($types, $path);

        abort_if($entry === null, 404);

        // The front page lives at "/" only.
        if ($entry->isFrontPage()) {
            return redirect('/', 301);
        }

        return $this->theme->entry($entry);
    }
}
