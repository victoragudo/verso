<?php

namespace App\Verso\Easy;

use App\Verso\Easy\Blocks\MapBlock;
use App\Verso\Easy\Sections\CoreSections;
use App\Verso\Easy\Sections\SectionKit;
use App\Verso\Easy\Sections\SectionLibrary;
use App\Verso\Easy\Starters\Core\CoreStarterSites;
use App\Verso\Easy\Starters\StarterImages;
use App\Verso\Easy\Starters\StarterSiteRegistry;
use App\Verso\Editor\BlockRegistry;
use App\Verso\Plugins\Blocks\PluginBlockAdapter;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\PluginManager;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

// Boots Easy mode: ready sections, starter sites and the map block.
class EasyServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(SectionLibrary::class, function (Application $app): SectionLibrary {
            $library = new SectionLibrary($app->make(PluginManager::class));
            (new CoreSections)->register($library);

            return $library;
        });
        $this->app->singleton(StarterSiteRegistry::class, function (): StarterSiteRegistry {
            $registry = new StarterSiteRegistry;
            (new CoreStarterSites)->register($registry);

            return $registry;
        });
        $this->app->bind(SectionKit::class, fn (Application $app): SectionKit => new SectionKit($app->make(PluginManager::class)));
        $this->app->bind(StarterImages::class, fn (): StarterImages => new StarterImages(
            width: (int) config('verso.easy.image_width'),
            height: (int) config('verso.easy.image_height'),
            quality: (int) config('verso.easy.image_quality'),
            portraitSize: (int) config('verso.easy.portrait_size'),
            disk: (string) config('verso.media.disk'),
            folder: (string) config('verso.easy.media_folder'),
        ));
    }

    public function boot(): void
    {
        $map = $this->app->make(MapBlock::class);
        $this->app->make(PluginBlockRegistry::class)->register($map);
        $this->app->make(BlockRegistry::class)->register(new PluginBlockAdapter($map));
    }
}
