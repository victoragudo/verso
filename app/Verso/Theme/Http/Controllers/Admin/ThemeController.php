<?php

namespace App\Verso\Theme\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Verso\Core\Enums\Capability;
use App\Verso\Extensions\Enums\ExtensionKind;
use App\Verso\Extensions\ExtensionInstaller;
use App\Verso\Theme\Actions\ActivateTheme;
use App\Verso\Theme\Cache\PageCache;
use App\Verso\Theme\Theme;
use App\Verso\Theme\ThemeManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

// Admin page to see the installed themes and choose the active one.
class ThemeController extends Controller
{
    public function index(ThemeManager $themes, PageCache $cache, ExtensionInstaller $installer): Response
    {
        Gate::authorize(Capability::ManageThemes->value);

        $active = $themes->active()->slug;

        return Inertia::render('admin/theme/index', [
            'themes' => array_values(array_map(fn (Theme $theme): array => [
                ...$theme->toArray(),
                'active' => $theme->slug === $active,
                'removable' => $installer->removalProblem(ExtensionKind::Theme, $theme->slug) === null,
                'customizable' => $theme->settings !== [],
            ], $themes->all())),
            'pageCache' => [
                'enabled' => $cache->enabled(),
                'ttl' => (int) config('verso.page_cache.ttl'),
            ],
        ]);
    }

    public function activate(ThemeManager $themes, ActivateTheme $activateTheme, string $theme): RedirectResponse
    {
        Gate::authorize(Capability::ManageThemes->value);

        abort_unless($themes->exists($theme), 404);

        $activated = $activateTheme->handle($theme);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$activated->name} is now the active theme."]);

        return back();
    }

    public function clearCache(PageCache $cache): RedirectResponse
    {
        Gate::authorize(Capability::ManageThemes->value);

        $cache->flush();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Page cache cleared.']);

        return back();
    }
}
