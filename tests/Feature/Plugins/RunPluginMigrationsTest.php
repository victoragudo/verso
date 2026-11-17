<?php

use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\Events\PluginEnabled;
use App\Verso\Plugins\Listeners\RunPluginMigrations;
use Illuminate\Support\Facades\Schema;
use Tests\Support\PluginFixtures;

beforeEach(function () {
    $this->manager = PluginFixtures::use();
});

it('creates the plugin tables when the plugin is enabled', function () {
    expect(Schema::hasTable('event_calendar_venues'))->toBeFalse();

    app(EnablePlugin::class)->handle('event-calendar');

    expect(Schema::hasTable('event_calendar_venues'))->toBeTrue();
});

it('does nothing for a plugin without a migrations folder', function () {
    $plugin = PluginFixtures::use(base_path('plugins'))->get('reading-time');

    app(RunPluginMigrations::class)->handle(new PluginEnabled($plugin));

    expect(Schema::hasTable('event_calendar_venues'))->toBeFalse();
});

it('reads the migrations folder name from config', function () {
    config(['verso.plugins.migrations' => '/schema/']);

    expect(app(RunPluginMigrations::class)->folder('/srv/verso/plugins/event-calendar'))
        ->toBe('/srv/verso/plugins/event-calendar'.DIRECTORY_SEPARATOR.'schema');
});
