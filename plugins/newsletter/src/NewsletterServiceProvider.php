<?php

namespace Verso\Plugins\Newsletter;

use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Settings\Settings;
use App\Verso\Plugins\Filters\PrivatePathsFilter;
use App\Verso\Plugins\PluginServiceProvider;
use App\Verso\Shortcodes\Usage\EmbedInvalidator;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Verso\Plugins\Newsletter\Blocks\SignupBlock;
use Verso\Plugins\Newsletter\Jobs\RecordQueueHeartbeat;
use Verso\Plugins\Newsletter\Models\MailingList;
use Verso\Plugins\Newsletter\Support\QueueHeartbeat;

// Boots the Newsletter plugin: signup block, public links, campaigns and admin pages.
class NewsletterServiceProvider extends PluginServiceProvider
{
    // The block type stored in entries.
    public const BLOCK = 'newsletter-signup';

    public function register(): void
    {
        $this->mergeConfigFrom($this->path('config/newsletter.php'), 'newsletter');
        $this->app->singleton(NewsletterSettings::class);
        $this->app->bind(QueueHeartbeat::class, fn ($app): QueueHeartbeat => new QueueHeartbeat(
            settings: $app->make(Settings::class),
            staleMinutes: (int) config('newsletter.heartbeat_stale_minutes'),
        ));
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

        // A renamed list changes the signup forms that point to it.
        $listChanged = fn (MailingList $list) => $this->app->make(EmbedInvalidator::class)->changed(
            NewsletterServiceProvider::BLOCK,
            (string) $list->getOriginal('slug'),
            $list->slug,
        );
        MailingList::saved($listChanged);
        MailingList::deleted($listChanged);

        // Confirm, unsubscribe and tracking links belong to one subscriber, so stats leave them out.
        $this->addFilter(PrivatePathsFilter::class, fn (array $patterns): array => [...$patterns, '/newsletter']);

        $this->registerHeartbeat();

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

    // Puts a heartbeat job on the newsletter queue on a schedule. Nothing is needed with the sync driver.
    protected function registerHeartbeat(): void
    {
        $this->callAfterResolving(Schedule::class, function (Schedule $schedule): void {
            $job = new RecordQueueHeartbeat;
            $queue = (string) config('newsletter.queue');

            if ($queue !== '') {
                $job->onQueue($queue);
            }

            $schedule->job($job)
                ->cron((string) config('newsletter.heartbeat_schedule'))
                ->name('newsletter:queue-heartbeat');
        });
    }
}
