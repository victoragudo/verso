<?php

namespace App\Verso\Site;

use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\Events\EntryDeleted;
use App\Verso\Content\Events\EntryPublished;
use App\Verso\Content\Events\EntrySaved;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Content\TaxonomyRegistry;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use App\Verso\Core\Support\SiteTime;
use App\Verso\Plugins\Slots\AdminSlot;
use App\Verso\Plugins\Slots\AdminSlotRegistry;
use App\Verso\Plugins\Slots\SlotItem;
use App\Verso\Site\Actions\SyncMenuItems;
use App\Verso\Site\Events\SiteSettingsUpdated;
use App\Verso\Site\Listeners\InvalidateSitemap;
use App\Verso\Site\Listeners\NormalizeEntrySeo;
use App\Verso\Site\Menus\MenuLocations;
use App\Verso\Site\Sitemap\SitemapBuilder;
use App\Verso\Site\Sitemap\SitemapCache;
use App\Verso\Site\View\Components\Menu;
use App\Verso\Site\View\Components\Seo;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

// Boots the site module: general settings, SEO, sitemap, robots.txt, menus and redirects.
class SiteServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(MenuLocations::class, fn (): MenuLocations => new MenuLocations(
            array_map(strval(...), (array) config('verso.menus.locations')),
        ));
        $this->app->bind(SyncMenuItems::class, fn (): SyncMenuItems => new SyncMenuItems(
            maxDepth: (int) config('verso.menus.max_depth'),
        ));
        $this->app->singleton(SitemapCache::class, fn (Application $app): SitemapCache => new SitemapCache(
            cache: $app->make('cache.store'),
            prefix: (string) config('verso.sitemap.cache_prefix'),
            ttl: (int) config('verso.sitemap.cache_ttl'),
        ));
        $this->app->bind(SitemapBuilder::class, fn (Application $app): SitemapBuilder => new SitemapBuilder(
            types: $app->make(ContentTypeRegistry::class),
            time: $app->make(SiteTime::class),
            maxUrls: (int) config('verso.sitemap.max_urls'),
            excludedTypes: array_values(array_map(strval(...), (array) config('verso.sitemap.exclude_types'))),
            taxonomies: $app->make(TaxonomyRegistry::class),
            excludedTaxonomies: array_values(array_map(strval(...), (array) config('verso.sitemap.exclude_taxonomies'))),
        ));
    }

    public function boot(): void
    {
        AdminRoutes::load(base_path('routes/verso/site.php'));
        Route::group([], base_path('routes/verso/site-public.php'));

        $this->loadViewsFrom(resource_path('views/verso/site'), 'verso-site');
        Blade::component('verso-seo', Seo::class);
        Blade::component('verso-menu', Menu::class);

        Entry::saving(fn (Entry $entry) => $this->app->make(NormalizeEntrySeo::class)->handle($entry));
        Event::listen([EntrySaved::class, EntryPublished::class, EntryDeleted::class, SiteSettingsUpdated::class], InvalidateSitemap::class);
        Term::saved(fn () => $this->app->make(SitemapCache::class)->flush());
        Term::deleted(fn () => $this->app->make(SitemapCache::class)->flush());

        $this->registerAdminNav();

        // The SEO card of the entry editor (component "site.seo"), after plugin panels.
        $this->app->make(AdminSlotRegistry::class)->add(new SlotItem(
            slot: AdminSlot::EntrySidebar,
            key: 'seo',
            component: 'site.seo',
            order: 50,
        ));
    }

    protected function registerAdminNav(): void
    {
        AdminNav::add(new NavItem(key: 'site.settings', label: 'Settings', route: 'admin.site.settings.edit', icon: 'settings', order: 90, capability: Capability::ManageSettings, group: NavGroup::Settings));
        AdminNav::add(new NavItem(key: 'site.menus', label: 'Menus', route: 'admin.site.menus.index', icon: 'menus', order: 91, capability: Capability::ManageThemes, group: NavGroup::Site));
        AdminNav::add(new NavItem(key: 'site.redirects', label: 'Redirects', route: 'admin.site.redirects.index', icon: 'redirects', order: 92, capability: Capability::ManageSettings, group: NavGroup::Site));
    }
}
