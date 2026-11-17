<?php

namespace Database\Seeders;

use App\Verso\Plugins\Contracts\SeedsDemoContent;
use App\Verso\Plugins\PluginManager;
use Illuminate\Database\Seeder;

// Lets enabled plugins add their demo content (like the demo contact form) after the core demo content.
class PluginDemoSeeder extends Seeder
{
    public function run(PluginManager $plugins): void
    {
        foreach ($plugins->all() as $plugin) {
            if (! $plugins->isEnabled($plugin->slug) || ! $plugin->canBeEnabled()) {
                continue;
            }

            $provider = $plugins->register($plugin);

            if ($provider instanceof SeedsDemoContent) {
                $provider->seedDemoContent();
            }
        }
    }
}
