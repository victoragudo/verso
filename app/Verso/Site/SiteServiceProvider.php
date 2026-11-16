<?php

namespace App\Verso\Site;

use App\Verso\Content\Models\Entry;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use App\Verso\Site\Listeners\NormalizeEntrySeo;
use App\Verso\Site\View\Components\Seo;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;

// Boots the site module: general settings, SEO, sitemap, robots.txt, menus and redirects.
class SiteServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        AdminRoutes::load(base_path('routes/verso/site.php'));

        $this->loadViewsFrom(resource_path('views/verso/site'), 'verso-site');
        Blade::component('verso-seo', Seo::class);

        Entry::saving(fn (Entry $entry) => $this->app->make(NormalizeEntrySeo::class)->handle($entry));

        $this->registerAdminNav();
    }

    protected function registerAdminNav(): void
    {
        AdminNav::add(new NavItem(key: 'site.settings', label: 'Settings', route: 'admin.site.settings.edit', icon: 'settings', order: 90, capability: Capability::ManageSettings));
    }
}
