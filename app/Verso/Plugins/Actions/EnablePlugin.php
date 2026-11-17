<?php

namespace App\Verso\Plugins\Actions;

use App\Verso\Plugins\Events\PluginEnabled;
use App\Verso\Plugins\Plugin;
use App\Verso\Plugins\PluginManager;
use App\Verso\Plugins\PluginMigrations;

// Turns a plugin on, runs its migrations and tells listeners about it.
class EnablePlugin
{
    public function __construct(
        protected PluginManager $plugins,
        protected PluginMigrations $migrations,
    ) {}

    public function handle(string $slug): Plugin
    {
        $wasEnabled = $this->plugins->isEnabled($slug);
        $plugin = $this->plugins->enable($slug);

        $this->migrations->run($plugin);

        if (! $wasEnabled) {
            PluginEnabled::dispatch($plugin);
        }

        return $plugin;
    }
}
