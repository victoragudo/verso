<?php

namespace App\Verso\Install\Pipeline\Steps;

use App\Verso\Install\Pipeline\Contracts\InstallStep;
use App\Verso\Install\Plan\InstallPlan;
use App\Verso\Plugins\Actions\EnablePlugin;

// Turns on the chosen plugins. Plugins that are on already stay on.
class EnablePlugins implements InstallStep
{
    public function __construct(protected EnablePlugin $enablePlugin) {}

    public function key(): string
    {
        return 'plugins';
    }

    public function label(): string
    {
        return 'Turn on the plugins';
    }

    public function shouldRun(InstallPlan $plan): bool
    {
        return $plan->content->plugins !== [];
    }

    public function handle(InstallPlan $plan): void
    {
        foreach ($plan->content->plugins as $slug) {
            $this->enablePlugin->handle($slug);
        }
    }
}
