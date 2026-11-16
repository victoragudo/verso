<?php

namespace Tests\Support;

use App\Verso\Plugins\PluginDiscovery;
use App\Verso\Plugins\PluginManager;

// Points the plugin system at the test plugins in tests/Fixtures/plugins.
class PluginFixtures
{
    public static function path(): string
    {
        return dirname(__DIR__).'/Fixtures/plugins';
    }

    public static function use(?string $path = null): PluginManager
    {
        config(['verso.plugins.paths' => [$path ?? self::path()]]);

        app()->forgetInstance(PluginDiscovery::class);
        app()->forgetInstance(PluginManager::class);

        return app(PluginManager::class);
    }
}
