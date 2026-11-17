<?php

use App\Verso\Plugins\Actions\EnablePlugin;
use App\Verso\Plugins\PluginMigrations;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\Schema;
use Tests\Support\PluginFixtures;

beforeEach(function () {
    $this->manager = PluginFixtures::use();
});

it('finds the migrations folder of a plugin', function () {
    $migrations = app(PluginMigrations::class);

    expect($migrations->path($this->manager->get('event-calendar')))
        ->toBe(PluginFixtures::path().'/event-calendar/database/migrations')
        ->and($migrations->path($this->manager->get('not-a-provider')))->toBeNull();
});

it('runs the plugin migrations when the plugin is enabled', function () {
    expect(Schema::hasTable('event_venues'))->toBeFalse();

    app(EnablePlugin::class)->handle('event-calendar');

    expect(Schema::hasTable('event_venues'))->toBeTrue();
});

it('does nothing for plugins without migrations', function () {
    expect(app(PluginMigrations::class)->run($this->manager->get('not-a-provider')))->toBeFalse();
});

it('can run the plugin migrations twice without errors', function () {
    $migrations = app(PluginMigrations::class);
    $plugin = $this->manager->get('event-calendar');

    expect($migrations->run($plugin))->toBeTrue()
        ->and($migrations->run($plugin))->toBeTrue()
        ->and(Schema::hasTable('event_venues'))->toBeTrue();
});

it('reads the migrations folder name from config', function () {
    config(['verso.plugins.migrations' => 'schema']);

    expect(app(PluginMigrations::class)->path($this->manager->get('event-calendar')))->toBeNull();
});

it('lets the migrate command see the migrations of enabled plugins', function () {
    $this->manager->enable('event-calendar');
    $this->manager->register($this->manager->get('event-calendar'));

    expect(app(Migrator::class)->paths())->toContain(PluginFixtures::path().'/event-calendar/database/migrations');
});
