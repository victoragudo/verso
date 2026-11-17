<?php

namespace App\Verso\Plugins\Listeners;

use App\Verso\Plugins\Events\PluginEnabled;
use Illuminate\Contracts\Console\Kernel;

// Creates the tables of a plugin as soon as it is enabled, so its pages work on the next request.
class RunPluginMigrations
{
    public function __construct(protected Kernel $artisan) {}

    public function handle(PluginEnabled $event): void
    {
        $folder = $this->folder($event->plugin->path);

        if (! is_dir($folder)) {
            return;
        }

        $this->artisan->call('migrate', ['--path' => $folder, '--realpath' => true, '--force' => true]);
    }

    // The migrations folder inside a plugin, from verso.plugins.migrations.
    public function folder(string $pluginPath): string
    {
        return $pluginPath.DIRECTORY_SEPARATOR.trim((string) config('verso.plugins.migrations'), '/\\');
    }
}
