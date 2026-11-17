<?php

namespace App\Verso\Easy;

use App\Verso\Easy\Blocks\MapBlock;
use App\Verso\Easy\Sections\CoreSections;
use App\Verso\Easy\Sections\SectionKit;
use App\Verso\Easy\Sections\SectionLibrary;
use App\Verso\Editor\BlockRegistry;
use App\Verso\Plugins\Blocks\PluginBlockAdapter;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\PluginManager;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

// Boots Easy mode: ready sections and the map block.
class EasyServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(SectionLibrary::class, function (Application $app): SectionLibrary {
            $library = new SectionLibrary($app->make(PluginManager::class));
            (new CoreSections)->register($library);

            return $library;
        });
        $this->app->bind(SectionKit::class, fn (Application $app): SectionKit => new SectionKit($app->make(PluginManager::class)));
    }

    public function boot(): void
    {
        $map = $this->app->make(MapBlock::class);
        $this->app->make(PluginBlockRegistry::class)->register($map);
        $this->app->make(BlockRegistry::class)->register(new PluginBlockAdapter($map));
    }
}
