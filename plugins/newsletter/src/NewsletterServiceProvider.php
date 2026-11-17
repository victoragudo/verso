<?php

namespace Verso\Plugins\Newsletter;

use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Plugins\Filters\PrivatePathsFilter;
use App\Verso\Plugins\PluginServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Verso\Plugins\Newsletter\Blocks\SignupBlock;

// Boots the Newsletter plugin: signup block, public links, campaigns and admin pages.
class NewsletterServiceProvider extends PluginServiceProvider
{
    // The block type stored in entries.
    public const BLOCK = 'newsletter-signup';

    public function register(): void
    {
        $this->mergeConfigFrom($this->path('config/newsletter.php'), 'newsletter');
        $this->app->singleton(NewsletterSettings::class);
    }

    public function boot(): void
    {
        $this->loadPluginMigrations();
        $this->loadPluginViews('newsletter');
        $this->loadThemeViews();
        $this->loadAdminRoutes('routes/admin.php');

        RateLimiter::for('newsletter-signup', fn (Request $request): Limit => Limit::perMinute(max(1, (int) config('newsletter.signup_rate_limit')))->by((string) $request->ip()));

        if (! $this->app->routesAreCached()) {
            Route::group([], $this->path('routes/public.php'));
        }

        $this->registerBlock(new SignupBlock);

        // Confirm, unsubscribe and tracking links belong to one subscriber, so stats leave them out.
        $this->addFilter(PrivatePathsFilter::class, fn (array $patterns): array => [...$patterns, '/newsletter']);

        $this->addNavItem(new NavItem(
            key: 'newsletter',
            label: 'Newsletter',
            route: 'admin.newsletter.campaigns.index',
            icon: 'newsletter',
            order: 60,
            capability: Capability::EditAnyEntry,
            group: NavGroup::Site,
        ));
    }
}
