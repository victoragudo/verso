<?php

namespace App\Verso\Extensions;

use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use App\Verso\Extensions\Actions\DeleteExtensionData;
use App\Verso\Extensions\Packages\PackageExtractor;
use App\Verso\Extensions\Packages\PackageInspector;
use App\Verso\Extensions\Packages\PackageRules;
use App\Verso\Extensions\Registry\RegistryClient;
use App\Verso\Plugins\Actions\DisablePlugin;
use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\PluginManager;
use App\Verso\Theme\Actions\ActivateTheme;
use App\Verso\Theme\ThemeManager;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\ServiceProvider;

// Boots the extensions module: install, update and remove plugins and themes from zips or a registry.
class ExtensionsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PackageRules::class, fn (): PackageRules => PackageRules::fromConfig());

        $this->app->bind(ExtensionInstaller::class, fn (Application $app): ExtensionInstaller => new ExtensionInstaller(
            inspector: $app->make(PackageInspector::class),
            extractor: $app->make(PackageExtractor::class),
            plugins: $app->make(PluginManager::class),
            themes: $app->make(ThemeManager::class),
            enablePlugin: $app->make(EnablePlugin::class),
            disablePlugin: $app->make(DisablePlugin::class),
            activateTheme: $app->make(ActivateTheme::class),
            files: $app->make(Filesystem::class),
            storagePath: rtrim((string) config('verso.extensions.storage_path'), '/\\'),
            stagingTtlMinutes: max(1, (int) config('verso.extensions.staging_ttl_minutes')),
            backupsKept: max(0, (int) config('verso.extensions.backups_kept')),
            deleteData: $app->make(DeleteExtensionData::class),
        ));

        $this->app->bind(RegistryClient::class, fn (Application $app): RegistryClient => new RegistryClient(
            cache: $app->make('cache')->store(),
            files: $app->make(Filesystem::class),
            url: trim((string) config('verso.extensions.registry.url')),
            timeout: max(1, (int) config('verso.extensions.registry.timeout')),
            cacheTtl: max(0, (int) config('verso.extensions.registry.cache_ttl')),
            cacheKey: (string) config('verso.extensions.registry.cache_key'),
            downloadSchemes: array_values(array_map(strval(...), (array) config('verso.extensions.registry.download_schemes'))),
            maxDownloadBytes: max(1, (int) config('verso.extensions.max_upload_kb')) * 1024,
        ));
    }

    public function boot(): void
    {
        AdminRoutes::load(base_path('routes/verso/extensions.php'));

        $this->app->booted(fn () => AdminNav::add(new NavItem(
            key: 'extensions',
            label: 'Extensions',
            route: 'admin.extensions.index',
            icon: 'extensions',
            order: 85,
            capability: Capability::ManagePlugins,
            group: NavGroup::Settings,
        )));
    }
}
