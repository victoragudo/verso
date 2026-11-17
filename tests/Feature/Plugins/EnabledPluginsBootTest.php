<?php

use App\Verso\Core\Settings\Settings;
use App\Verso\Plugins\Blocks\PluginBlockRegistry;
use App\Verso\Plugins\PluginsServiceProvider;
use Tests\Support\PluginFixtures;

it('registers the blocks of enabled plugins when the app boots', function () {
    PluginFixtures::use(base_path('plugins'));
    app(Settings::class)->set('plugins.enabled', ['reading-time']);
    app()->forgetInstance(PluginBlockRegistry::class);

    (new PluginsServiceProvider(app()))->registerEnabledPlugins();

    expect(app(PluginBlockRegistry::class)->has('reading-time'))->toBeTrue();
});
