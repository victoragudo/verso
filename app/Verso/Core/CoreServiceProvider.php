<?php

namespace App\Verso\Core;

use App\Models\User;
use App\Verso\Core\Enums\Capability;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

// Boots the core of Verso: config, roles and capabilities.
class CoreServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        $this->registerCapabilityGate();
    }

    // Lets $user->can('publish_entries') work for every capability.
    protected function registerCapabilityGate(): void
    {
        Gate::before(function (User $user, string $ability): ?bool {
            $capability = Capability::fromAbility($ability);

            if ($capability === null) {
                return null;
            }

            return $user->hasCapability($capability);
        });
    }
}
