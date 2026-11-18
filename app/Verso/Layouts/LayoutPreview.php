<?php

namespace App\Verso\Layouts;

use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Content\TaxonomyRegistry;
use App\Verso\I18n\Translate;
use App\Verso\Theme\Http\Controllers\ArchiveController;
use App\Verso\Theme\Http\Controllers\HomeController;
use App\Verso\Theme\Http\Controllers\SearchController;
use App\Verso\Theme\Http\Controllers\TermController;
use App\Verso\Theme\Support\ThemeResponse;
use App\Verso\Theme\ThemeManager;
use Symfony\Component\HttpFoundation\Response;

// The pages a layout can be previewed on, and the drawing of one of them.
class LayoutPreview
{
    // Sample entries listed per content type.
    public const int SAMPLES = 3;

    public function __construct(
        protected ContentTypeRegistry $types,
        protected TaxonomyRegistry $taxonomies,
        protected ThemeManager $themes,
    ) {}

    /** @return list<array{value: string, label: string}> */
    public function targets(LayoutKind $kind): array
    {
        $targets = [['value' => 'home', 'label' => Translate::text('Home page')]];

        foreach ($this->types->all() as $type) {
            foreach (Entry::query()->ofType($type->name)->published()->latest('published_at')->limit(self::SAMPLES)->get(['id', 'title', 'type']) as $entry) {
                $targets[] = ['value' => 'entry:'.$entry->id, 'label' => $entry->title.' ('.Translate::text($type->label).')'];
            }

            if ($type->hasArchive) {
                $targets[] = ['value' => 'archive:'.$type->name, 'label' => Translate::text(':type archive', ['type' => Translate::text($type->pluralLabel)])];
            }
        }

        $term = Term::query()->orderBy('id')->first();

        if ($term !== null) {
            $targets[] = ['value' => 'term:'.$term->id, 'label' => $term->name];
        }

        $targets[] = ['value' => 'search', 'label' => Translate::text('Search results')];
        $targets[] = ['value' => '404', 'label' => Translate::text('Page not found')];

        return $targets;
    }

    // Draws one target page. Unknown targets show the home page.
    public function render(string $target): Response
    {
        [$kind, $value] = array_pad(explode(':', $target, 2), 2, '');

        // Admin requests only know the fallback theme views, so point "theme::" at the active theme.
        $this->themes->registerViews();

        return match ($kind) {
            'entry' => app(ThemeResponse::class)->entry(Entry::query()->findOrFail((int) $value)),
            'archive' => app()->call([app(ArchiveController::class), '__invoke'], ['contentType' => $this->types->get($value)]),
            'term' => $this->term((int) $value),
            'search' => app()->call([app(SearchController::class), '__invoke']),
            '404' => app(ThemeResponse::class)->notFound(),
            default => app()->call([app(HomeController::class), '__invoke']),
        };
    }

    protected function term(int $id): Response
    {
        $term = Term::query()->findOrFail($id);

        return app()->call([app(TermController::class), '__invoke'], ['taxonomy' => $this->taxonomies->get($term->taxonomy), 'term' => $term]);
    }
}
