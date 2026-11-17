<?php

namespace App\Verso\Content;

use App\Verso\Content\Admin\RecentEntriesPanel;
use App\Verso\Content\Enums\EntryStatus;
use App\Verso\Content\Jobs\PublishScheduledEntries;
use App\Verso\Content\Models\Entry;
use App\Verso\Content\Support\SlugGenerator;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\Dashboard;
use App\Verso\Core\Admin\DashboardPanel;
use App\Verso\Core\Admin\DashboardStat;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

// Boots the content module: content types, taxonomies, admin pages and the publish job.
class ContentServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(ContentTypeRegistry::class);
        $this->app->singleton(TaxonomyRegistry::class);
        $this->app->singleton(SlugGenerator::class, fn (): SlugGenerator => new SlugGenerator(
            maxLength: (int) config('verso.content.slug_max_length'),
            reserved: array_values(array_map(strval(...), (array) config('verso.content.reserved_slugs'))),
        ));
    }

    public function boot(): void
    {
        $this->registerBuiltInTypes();
        $this->registerRouteBindings();

        AdminRoutes::load(base_path('routes/verso/content.php'));

        $this->callAfterResolving(Schedule::class, function (Schedule $schedule): void {
            $schedule->job(new PublishScheduledEntries)
                ->cron((string) config('verso.content.publish_schedule'))
                ->name('verso:publish-scheduled-entries')
                ->withoutOverlapping();
        });

        // Wait until plugins have registered their types too.
        $this->app->booted(function (): void {
            $this->registerAdminNav();
            $this->registerDashboardStats();
        });
    }

    protected function registerBuiltInTypes(): void
    {
        $types = $this->app->make(ContentTypeRegistry::class);
        $types->register(new ContentType(
            name: 'post', label: 'Post', pluralLabel: 'Posts', hierarchical: false, hasArchive: true,
            routeBase: 'blog', icon: 'posts', menuOrder: 10, taxonomies: ['category', 'tag'],
        ));
        $types->register(new ContentType(
            name: 'page', label: 'Page', pluralLabel: 'Pages', hierarchical: true, hasArchive: false,
            routeBase: '', icon: 'pages', menuOrder: 20,
        ));

        $taxonomies = $this->app->make(TaxonomyRegistry::class);
        $taxonomies->register(new Taxonomy(
            name: 'category', label: 'Category', pluralLabel: 'Categories', hierarchical: true,
            contentTypes: ['post'], routeBase: 'category', icon: 'categories', menuOrder: 10,
        ));
        $taxonomies->register(new Taxonomy(
            name: 'tag', label: 'Tag', pluralLabel: 'Tags', hierarchical: false,
            contentTypes: ['post'], routeBase: 'tag', icon: 'tags', menuOrder: 20,
        ));
    }

    // Admin URLs use names ("post", "category"). Unknown names give a 404.
    protected function registerRouteBindings(): void
    {
        Route::bind('contentType', fn (string $value): ContentType => $this->app->make(ContentTypeRegistry::class)->find($value) ?? abort(404));
        Route::bind('taxonomy', fn (string $value): Taxonomy => $this->app->make(TaxonomyRegistry::class)->find($value) ?? abort(404));
    }

    protected function registerAdminNav(): void
    {
        foreach ($this->app->make(ContentTypeRegistry::class)->all() as $type) {
            AdminNav::add(new NavItem(
                key: 'entries.'.$type->name,
                label: $type->pluralLabel,
                route: 'admin.entries.index',
                icon: $type->icon,
                order: $type->menuOrder,
                capability: Capability::EditOwnEntries,
                parameters: ['contentType' => $type->name],
            ));
        }

        foreach ($this->app->make(TaxonomyRegistry::class)->all() as $taxonomy) {
            AdminNav::add(new NavItem(
                key: 'terms.'.$taxonomy->name,
                label: $taxonomy->pluralLabel,
                route: 'admin.terms.index',
                icon: $taxonomy->icon,
                order: 40 + $taxonomy->menuOrder,
                capability: Capability::ManageTerms,
                parameters: ['taxonomy' => $taxonomy->name],
            ));
        }
    }

    protected function registerDashboardStats(): void
    {
        $dashboard = $this->app->make(Dashboard::class);

        foreach ($this->app->make(ContentTypeRegistry::class)->all() as $type) {
            $dashboard->addStat(new DashboardStat(
                key: 'published.'.$type->name,
                label: 'Published '.strtolower($type->pluralLabel),
                count: fn (): int => Entry::query()->ofType($type->name)->published()->count(),
                order: $type->menuOrder,
                capability: Capability::EditOwnEntries,
                route: 'admin.entries.index',
                parameters: ['contentType' => $type->name, 'status' => EntryStatus::Published->value],
                icon: $type->icon,
            ));
        }

        $dashboard->addStat(new DashboardStat(
            key: 'drafts',
            label: 'Drafts',
            count: fn (): int => Entry::query()->where('status', EntryStatus::Draft)->count(),
            order: 50,
            capability: Capability::EditOwnEntries,
            icon: 'entries',
        ));

        $dashboard->addPanel(new DashboardPanel(
            key: 'recent-entries',
            label: 'Recent entries',
            items: (new RecentEntriesPanel($this->app->make(ContentTypeRegistry::class), (int) config('verso.admin.dashboard_items')))(...),
            icon: 'entries',
            emptyText: 'No entries yet. Write your first post to see it here.',
            order: 10,
            capability: Capability::EditOwnEntries,
        ));

        $dashboard->addStat(new DashboardStat(
            key: 'scheduled',
            label: 'Scheduled',
            count: fn (): int => Entry::query()->where('status', EntryStatus::Scheduled)->count(),
            order: 60,
            capability: Capability::EditOwnEntries,
            icon: 'calendar',
        ));
    }
}
