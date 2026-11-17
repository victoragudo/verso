<?php

namespace App\Verso\Plugins\Listeners;

use App\Verso\Plugins\Events\PluginEnabled;
use Illuminate\Contracts\Console\Kernel;

// Creates the database tables of a plugin as soon as it is enabled.
class RunPluginMigrations
{
    public function __construct(protected Kernel $artisan) {}

    public function handle(PluginEnabled $event): void
    {
        $path = $event->plugin->migrationsPath();

        if (! (bool) config('verso.plugins.migrate_on_enable') || ! is_dir($path)) {
            return;
        }

        $this->artisan->call('migrate', ['--path' => $path, '--realpath' => true, '--force' => true]);
    }
}
