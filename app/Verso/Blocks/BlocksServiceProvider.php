<?php

namespace App\Verso\Blocks;

use App\Verso\Blocks\Layout\GridBlock;
use App\Verso\Blocks\Layout\ShapeDividerBlock;
use App\Verso\Blocks\Layout\SpacerBlock;
use App\Verso\Blocks\Layout\StackBlock;
use App\Verso\Blocks\Support\ModuleBlock;
use App\Verso\Editor\Assets\BlockAssetRegistry;
use App\Verso\Editor\BlockRegistry;
use App\Verso\Plugins\Blocks\PluginBlockAdapter;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use Illuminate\Support\ServiceProvider;

// Boots the builder blocks: layout (grid, stack, spacer, shape divider) and interactive blocks (tabs, slider,
// counter...). Each block is one class; its CSS and JavaScript live in resources/blocks/<asset> and load only
// on pages that show it. Plugins add blocks the same way, through the plugin block registry.
class BlocksServiceProvider extends ServiceProvider
{
    /** @var list<class-string<ModuleBlock>> */
    public const array BLOCKS = [
        GridBlock::class, StackBlock::class, SpacerBlock::class, ShapeDividerBlock::class,
    ];

    // Folder of the block assets.
    public const string ASSETS = 'resources/blocks';

    // Shared styles of every builder block: hidden text for screen readers and icon sizes.
    public const string BASE = 'base';

    public function register(): void {}

    public function boot(): void
    {
        $plugins = $this->app->make(PluginBlockRegistry::class);
        $blocks = $this->app->make(BlockRegistry::class);
        $assets = $this->app->make(BlockAssetRegistry::class);

        foreach (self::BLOCKS as $class) {
            $block = $this->app->make($class);
            $plugins->register($block);
            $blocks->register(new PluginBlockAdapter($block));

            foreach ([self::BASE, ...$block->assets()] as $key) {
                $this->registerAsset($assets, $key, [$block->name()]);
            }
        }

    }

    /** @param list<string> $blocks */
    protected function registerAsset(BlockAssetRegistry $assets, string $key, array $blocks): void
    {
        $folder = base_path(self::ASSETS.'/'.$key);
        $css = $folder.'/'.$key.'.css';
        $js = $folder.'/'.$key.'.js';

        $assets->register(
            $key,
            css: is_file($css) ? $css : null,
            js: is_file($js) ? $js : null,
            blocks: $blocks,
        );
    }
}
