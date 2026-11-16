<?php

namespace App\Verso\Plugins\Actions;

use App\Verso\Plugins\Events\PluginEnabled;
use App\Verso\Plugins\Plugin;
use App\Verso\Plugins\PluginManager;

// Turns a plugin on and tells listeners about it.
class EnablePlugin
{
    public function __construct(protected PluginManager $plugins) {}

    public function handle(string $slug): Plugin
    {
        $wasEnabled = $this->plugins->isEnabled($slug);
        $plugin = $this->plugins->enable($slug);

        if (! $wasEnabled) {
            PluginEnabled::dispatch($plugin);
        }

        return $plugin;
    }
}
