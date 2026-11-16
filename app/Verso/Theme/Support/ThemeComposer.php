<?php

namespace App\Verso\Theme\Support;

use App\Verso\Content\Models\Entry;
use App\Verso\Core\Settings\Settings;
use App\Verso\Theme\ThemeManager;
use Illuminate\Support\Collection;
use Illuminate\View\View;

// Gives every theme view the site details, and the layout its navigation and styles.
class ThemeComposer
{
    public function __construct(
        protected Settings $settings,
        protected ThemeManager $themes,
    ) {}

    public function compose(View $view): void
    {
        $view->with('site', $this->site());
    }

    public function composeLayout(View $view): void
    {
        $view->with([
            'navigation' => $this->navigation(),
            'themeStyles' => $this->themes->styles(),
        ]);
    }

    /**
     * @return array{name: string, tagline: string, locale: string}
     */
    public function site(): array
    {
        return [
            'name' => $this->text('site.name'),
            'tagline' => $this->text('site.tagline'),
            'locale' => str_replace('_', '-', $this->text('site.locale') ?: 'en'),
        ];
    }

    /**
     * Top level published pages, in menu order.
     *
     * @return Collection<int, Entry>
     */
    public function navigation(): Collection
    {
        return Entry::query()
            ->ofType('page')
            ->whereNull('parent_id')
            ->published()
            ->orderBy('menu_order')
            ->orderBy('title')
            ->limit(max(0, (int) config('verso.themes.nav_pages')))
            ->get(['id', 'type', 'title', 'slug', 'parent_id', 'status', 'published_at'])
            ->toBase();
    }

    protected function text(string $key): string
    {
        $value = $this->settings->get($key);

        return is_scalar($value) ? (string) $value : '';
    }
}
