<?php

namespace Verso\Plugins\Forms;

use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Plugins\Contracts\SeedsDemoContent;
use App\Verso\Plugins\Filters\PrivatePathsFilter;
use App\Verso\Plugins\PluginServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Verso\Plugins\Forms\Blocks\FormBlock;
use Verso\Plugins\Forms\Console\PruneCommand;
use Verso\Plugins\Forms\Jobs\PruneOldSubmissions;
use Verso\Plugins\Forms\Support\DemoContactForm;
use Verso\Plugins\Forms\Support\FormsSettings;
use Verso\Plugins\Forms\View\FormComponent;
use Verso\Plugins\Forms\View\FormRenderer;

// Boots the Forms plugin: the Form block, the Blade component, public endpoints and the admin pages.
class FormsServiceProvider extends PluginServiceProvider implements SeedsDemoContent
{
    // The block type stored in entries.
    public const BLOCK = 'form';

    public function register(): void
    {
        $this->mergeConfigFrom($this->path('config/forms.php'), 'forms');
        $this->app->singleton(FormsSettings::class);
        $this->app->scoped(FormRenderer::class);
    }

    public function boot(): void
    {
        $this->loadPluginMigrations();
        $this->loadPluginViews('forms');
        $this->loadAdminRoutes('routes/admin.php');

        // A coarse limit per IP on the submit route. SubmitForm adds a finer limit per form.
        RateLimiter::for('forms-submit', fn (Request $request): Limit => Limit::perMinute(max(1, (int) config('forms.spam.rate_limit') * 2))->by((string) $request->ip()));

        if (! $this->app->routesAreCached()) {
            Route::group([], $this->path('routes/public.php'));
        }

        $this->registerBlock(new FormBlock);
        Blade::component('forms-form', FormComponent::class);

        // The token and submit endpoints are not pages, so stats leave them out.
        $this->addFilter(PrivatePathsFilter::class, fn (array $patterns): array => [...$patterns, '/forms']);

        if ($this->app->runningInConsole()) {
            $this->commands([PruneCommand::class]);
        }

        $this->callAfterResolving(Schedule::class, function (Schedule $schedule): void {
            $schedule->job(new PruneOldSubmissions)
                ->cron((string) config('forms.prune_schedule'))
                ->name('forms:prune');
        });

        $this->addNavItem(new NavItem(
            key: 'forms',
            label: 'Forms',
            route: 'admin.forms.index',
            icon: 'forms',
            order: 55,
            capability: Capability::tryFrom((string) config('forms.capability')) ?? Capability::EditAnyEntry,
            group: NavGroup::Site,
        ));
    }

    public function seedDemoContent(): void
    {
        $this->app->make(DemoContactForm::class)->seed();
    }
}
