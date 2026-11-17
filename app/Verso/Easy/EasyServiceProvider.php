<?php

namespace App\Verso\Easy;

use App\Models\User;
use App\Verso\Core\Admin\AdminNav;
use App\Verso\Core\Admin\Dashboard;
use App\Verso\Core\Admin\DashboardNotice;
use App\Verso\Core\Admin\NavGroup;
use App\Verso\Core\Admin\NavItem;
use App\Verso\Core\Enums\Capability;
use App\Verso\Core\Routing\AdminRoutes;
use App\Verso\Easy\Blocks\MapBlock;
use App\Verso\Easy\Sections\CoreSections;
use App\Verso\Easy\Sections\SectionKit;
use App\Verso\Easy\Sections\SectionLibrary;
use App\Verso\Easy\Sections\SectionPictures;
use App\Verso\Easy\Starters\Core\CoreStarterSites;
use App\Verso\Easy\Starters\StarterImages;
use App\Verso\Easy\Starters\StarterSiteRegistry;
use App\Verso\Easy\Styles\Core\CoreFontPairs;
use App\Verso\Easy\Styles\Core\CoreStylePresets;
use App\Verso\Easy\Styles\FontPairRegistry;
use App\Verso\Easy\Styles\StylePresetRegistry;
use App\Verso\Easy\Support\EasyState;
use App\Verso\Editor\BlockRegistry;
use App\Verso\Plugins\Blocks\PluginBlockAdapter;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\PluginManager;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

// Boots Easy mode: ready sections, starter sites, style presets, font pairs, the map block, the guided start and "Make it yours".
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
        $this->app->singleton(StylePresetRegistry::class, function (): StylePresetRegistry {
            $registry = new StylePresetRegistry;
            (new CoreStylePresets)->register($registry);

            return $registry;
        });
        $this->app->singleton(FontPairRegistry::class, function (): FontPairRegistry {
            $registry = new FontPairRegistry;
            (new CoreFontPairs)->register($registry);

            return $registry;
        });
        $this->app->bind(SectionKit::class, fn (Application $app): SectionKit => new SectionKit($app->make(PluginManager::class)));
        $this->app->bind(SectionPictures::class, fn (): SectionPictures => new SectionPictures((int) config('verso.easy.section_pictures')));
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
        AdminRoutes::load(base_path('routes/verso/easy.php'));

        $map = $this->app->make(MapBlock::class);
        $this->app->make(PluginBlockRegistry::class)->register($map);
        $this->app->make(BlockRegistry::class)->register(new PluginBlockAdapter($map));

        $this->app->booted(function (): void {
            AdminNav::add(new NavItem(
                key: 'easy-start',
                label: 'Guided start',
                route: 'admin.easy.start',
                icon: 'starter',
                order: 5,
                capability: Capability::ManageSettings,
                group: NavGroup::Design,
                keywords: ['starter site', 'ready made site', 'template', 'wizard', 'setup', 'plantilla', 'asistente'],
            ));
            AdminNav::add(new NavItem(
                key: 'easy-style',
                label: 'Make it yours',
                route: 'admin.easy.style',
                icon: 'palette',
                order: 6,
                capability: Capability::ManageThemes,
                group: NavGroup::Design,
                keywords: ['logo', 'colors', 'colours', 'palette', 'fonts', 'style', 'brand', 'look', 'colores', 'fuentes', 'estilo'],
            ));

            $this->app->make(Dashboard::class)->addNotice(new DashboardNotice(
                key: 'easy-start',
                resolve: fn (User $user): array => $this->startNotice(),
                capability: Capability::ManageSettings,
                order: 20,
                icon: 'starter',
            ));

            $this->app->make(Dashboard::class)->addNotice(new DashboardNotice(
                key: 'easy-style',
                resolve: fn (User $user): ?array => $this->styleNotice(),
                capability: Capability::ManageThemes,
                order: 21,
                icon: 'palette',
            ));
        });
    }

    /**
     * The dashboard notice: an invitation before a starter site is chosen, a quiet link after.
     *
     * @return array{title: string, description: string|null, href: string|null, action: string|null, tone: string}
     */
    protected function startNotice(): array
    {
        $href = route('admin.easy.start', absolute: false);

        if ($this->app->make(EasyState::class)->hasStarter()) {
            return [
                'title' => 'Want to try another ready made site?',
                'description' => 'Pick a different kind of site any time. Your own pages stay.',
                'href' => $href,
                'action' => 'Open the guided start',
                'tone' => 'neutral',
            ];
        }

        return [
            'title' => 'Start with a ready made site',
            'description' => 'Tell us what your site is for and get pages, menus and sample text in one click.',
            'href' => $href,
            'action' => 'Choose a site',
            'tone' => 'info',
        ];
    }

    /**
     * The "Make it yours" notice: shown after a starter site is chosen, until the style is saved once.
     *
     * @return array{title: string, description: string, href: string, action: string, tone: string}|null
     */
    protected function styleNotice(): ?array
    {
        $state = $this->app->make(EasyState::class);

        if (! $state->hasStarter() || $state->hasStyled()) {
            return null;
        }

        return [
            'title' => 'Make it yours',
            'description' => 'Add your logo, take colors from it and pick fonts. You see the site change as you go.',
            'href' => route('admin.easy.style', absolute: false),
            'action' => 'Choose colors and fonts',
            'tone' => 'info',
        ];
    }
}
