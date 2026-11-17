<?php

namespace App\Verso\Install\Pipeline\Steps;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Install\Pipeline\Contracts\InstallStep;
use App\Verso\Install\Plan\InstallPlan;

// Creates the first admin account, or updates it when a retry finds it.
class CreateAdmin implements InstallStep
{
    public function key(): string
    {
        return 'admin';
    }

    public function label(): string
    {
        return 'Create the admin account';
    }

    public function shouldRun(InstallPlan $plan): bool
    {
        return true;
    }

    public function handle(InstallPlan $plan): void
    {
        $admin = User::query()->firstOrNew(['email' => $plan->admin->email]);
        $admin->fill(['name' => $plan->admin->name, 'password' => $plan->admin->password]);
        $admin->forceFill(['role' => Role::Admin, 'email_verified_at' => $admin->email_verified_at ?? now()])->save();
    }
}
