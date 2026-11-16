<?php

namespace App\Verso\Content;

use App\Verso\Content\Jobs\PublishScheduledEntries;
use App\Verso\Content\Support\SlugGenerator;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

// Boots the content module: content types, taxonomies and the publish job.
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

        $this->callAfterResolving(Schedule::class, function (Schedule $schedule): void {
            $schedule->job(new PublishScheduledEntries)
                ->cron((string) config('verso.content.publish_schedule'))
                ->name('verso:publish-scheduled-entries')
                ->withoutOverlapping();
        });
    }

    protected function registerBuiltInTypes(): void
    {
        $types = $this->app->make(ContentTypeRegistry::class);
        $types->register(new ContentType(
            name: 'post', label: 'Post', pluralLabel: 'Posts', hierarchical: false, hasArchive: true,
            routeBase: 'blog', icon: 'file-text', menuOrder: 10, taxonomies: ['category', 'tag'],
        ));
        $types->register(new ContentType(
            name: 'page', label: 'Page', pluralLabel: 'Pages', hierarchical: true, hasArchive: false,
            routeBase: '', icon: 'file', menuOrder: 20,
        ));

        $taxonomies = $this->app->make(TaxonomyRegistry::class);
        $taxonomies->register(new Taxonomy(
            name: 'category', label: 'Category', pluralLabel: 'Categories', hierarchical: true,
            contentTypes: ['post'], routeBase: 'category', icon: 'folder', menuOrder: 10,
        ));
        $taxonomies->register(new Taxonomy(
            name: 'tag', label: 'Tag', pluralLabel: 'Tags', hierarchical: false,
            contentTypes: ['post'], routeBase: 'tag', icon: 'tag', menuOrder: 20,
        ));
    }

    // Admin URLs use names ("post", "category"). Unknown names give a 404.
    protected function registerRouteBindings(): void
    {
        Route::bind('contentType', fn (string $value): ContentType => $this->app->make(ContentTypeRegistry::class)->find($value) ?? abort(404));
        Route::bind('taxonomy', fn (string $value): Taxonomy => $this->app->make(TaxonomyRegistry::class)->find($value) ?? abort(404));
    }
}
