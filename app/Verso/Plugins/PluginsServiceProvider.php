<?php

namespace App\Verso\Plugins;

use App\Verso\Api\ApiServiceProvider;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use App\Verso\Core\Settings\Settings;
use App\Verso\Install\InstallServiceProvider;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\Console\MakeBlockCommand;
use App\Verso\Plugins\Console\MakePluginCommand;
use App\Verso\Plugins\Console\MakeThemeCommand;
use App\Verso\Plugins\EntryPanels\EntryPanelRegistry;
use App\Verso\Plugins\Support\PluginConfig;
use App\Verso\Plugins\Support\PluginMigrator;
use App\Verso\Plugins\View\ThemeFooter;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use Throwable;

// Boots plugins, the public API and the installer. Enabled plugin providers are registered here.
class PluginsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(FilterRegistry::class);
        $this->app->singleton(PluginBlockRegistry::class);
        $this->app->singleton(EntryPanelRegistry::class);
        $this->app->singleton(PluginDiscovery::class, fn (): PluginDiscovery => new PluginDiscovery(
            paths: array_values(array_map(strval(...), (array) config('verso.plugins.paths'))),
            manifestName: (string) config('verso.plugins.manifest'),
            versoVersion: (string) config('verso.version'),
            composerInstalled: config('verso.plugins.composer_installed') !== null ? (string) config('verso.plugins.composer_installed') : null,
        ));
        $this->app->singleton(PluginManager::class, fn (Application $app): PluginManager => new PluginManager(
            app: $app,
            discovery: $app->make(PluginDiscovery::class),
            settings: $app->make(Settings::class),
        ));

        $this->app->singleton(PluginMigrator::class, fn (Application $app): PluginMigrator => new PluginMigrator(
            migrator: $app->make('migrator'),
            relativePath: (string) config('verso.plugins.migrations_path'),
            runOnEnable: (bool) config('verso.plugins.migrate_on_enable'),
        ));

        $this->app->singleton(PluginConfig::class, fn (Application $app): PluginConfig => new PluginConfig(
            app: $app,
            config: $app->make('config'),
            relativePath: (string) config('verso.plugins.config_path'),
        ));

        $this->app->register(ApiServiceProvider::class);
        $this->app->register(InstallServiceProvider::class);

        // Other providers (like the cache) must be registered before plugins read their settings.
        if ($this->app->isBooted()) {
            $this->registerEnabledPlugins();
        } else {
            $this->app->booting(fn () => $this->registerEnabledPlugins());
        }
    }

    public function boot(): void
    {
        AdminRoutes::load(base_path('routes/verso/plugins.php'));

        Blade::component('verso-footer', ThemeFooter::class);

        $this->app->booted(fn () => AdminNav::add(new NavItem(
            key: 'plugins',
            label: 'Plugins',
            route: 'admin.plugins.index',
            icon: 'plugins',
            order: 80,
            capability: Capability::ManagePlugins,
            group: NavGroup::Settings,
        )));

        if ($this->app->runningInConsole()) {
            $this->commands([MakePluginCommand::class, MakeBlockCommand::class, MakeThemeCommand::class]);
        }
    }

    // The settings table may not exist yet (fresh install), so a failure means "no plugins".
    public function registerEnabledPlugins(): void
    {
        $this->prepareEloquent();
        $this->loadAllPluginConfig();

        try {
            $this->app->make(PluginManager::class)->registerEnabled();
        } catch (Throwable) {
            return;
        }
    }

    // In the console (where "config:cache" runs) every plugin config is loaded, so the cache holds them all.
    protected function loadAllPluginConfig(): void
    {
        if (! $this->app->runningInConsole()) {
            return;
        }

        try {
            $this->app->make(PluginConfig::class)->mergeAll($this->app->make(PluginManager::class)->all());
        } catch (Throwable) {
            return;
        }
    }

    // Plugins load before the database provider boots. Settings use Eloquent when the cache is cold, so connect it early.
    protected function prepareEloquent(): void
    {
        if (Model::getConnectionResolver() === null && $this->app->bound('db')) {
            Model::setConnectionResolver($this->app->make('db'));
            Model::setEventDispatcher($this->app->make('events'));
        }
    }
}
