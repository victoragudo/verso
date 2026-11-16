<?php

namespace App\Verso\Install\Actions;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Core\Settings\Settings;
use App\Verso\Install\Exceptions\AlreadyInstalled;
use App\Verso\Install\InstallData;
use App\Verso\Install\InstallState;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

// Installs Verso: runs migrations, creates the admin, saves the site name and locks the installer.
class InstallVerso
{
    public function __construct(
        protected InstallState $state,
        protected Kernel $artisan,
        protected Settings $settings,
    ) {}

    public function handle(InstallData $data, bool $force = false): User
    {
        if (! $force && $this->state->isInstalled()) {
            throw AlreadyInstalled::make();
        }

        $this->artisan->call('migrate', ['--force' => true]);

        $admin = DB::transaction(function () use ($data): User {
            $admin = new User([
                'name' => $data->adminName,
                'email' => $data->adminEmail,
                'password' => $data->adminPassword,
            ]);
            $admin->forceFill(['role' => Role::Admin, 'email_verified_at' => now()])->save();

            $this->settings->set('site.name', $data->siteName);

            return $admin;
        });

        $this->state->lock();

        return $admin;
    }
}
