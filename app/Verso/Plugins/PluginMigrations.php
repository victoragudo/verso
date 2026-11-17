<?php

namespace App\Verso\Plugins;

use Illuminate\Contracts\Console\Kernel;

// Finds and runs the database migrations that ship inside a plugin folder.
class PluginMigrations
{
    public function __construct(
        protected Kernel $artisan,
        protected string $folder,
    ) {}

    // The migrations folder of the plugin, or null when it has none.
    public function path(Plugin $plugin): ?string
    {
        $path = $plugin->path.DIRECTORY_SEPARATOR.trim($this->folder, '/\\');

        return is_dir($path) ? $path : null;
    }

    // Run the pending migrations of the plugin. Returns false when there is nothing to run.
    public function run(Plugin $plugin): bool
    {
        $path = $this->path($plugin);

        if ($path === null) {
            return false;
        }

        $this->artisan->call('migrate', ['--path' => $path, '--realpath' => true, '--force' => true]);

        return true;
    }
}
