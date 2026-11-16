<?php

namespace App\Verso\Install\Console;

use App\Verso\Install\Actions\InstallVerso;
use App\Verso\Install\Exceptions\AlreadyInstalled;
use App\Verso\Install\Http\Requests\InstallRequest;
use App\Verso\Install\InstallData;
use App\Verso\Install\InstallState;
use App\Verso\Install\Requirement;
use App\Verso\Install\Requirements;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

// The command line version of the web installer.
class InstallCommand extends Command
{
    protected $signature = 'verso:install
        {--site-name= : Name of the site}
        {--name= : Name of the admin user}
        {--email= : Email of the admin user}
        {--password= : Password of the admin user}
        {--force : Install even when Verso looks installed already}';

    protected $description = 'Install Verso: check the server, run migrations and create the admin user';

    public function handle(Requirements $requirements, InstallState $state, InstallVerso $installVerso): int
    {
        if (! (bool) $this->option('force') && $state->isInstalled()) {
            $this->components->error('Verso is already installed. Use --force to install again.');

            return self::FAILURE;
        }

        if (! $this->checkRequirements($requirements)) {
            return self::FAILURE;
        }

        $input = [
            'site_name' => $this->option('site-name') ?? $this->ask('Site name', (string) config('app.name')),
            'name' => $this->option('name') ?? $this->ask('Admin name'),
            'email' => $this->option('email') ?? $this->ask('Admin email'),
            'password' => $this->option('password') ?? $this->secret('Admin password'),
        ];

        $validator = Validator::make($input, InstallRequest::installRules());

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        try {
            $admin = $installVerso->handle(new InstallData(
                siteName: (string) $input['site_name'],
                adminName: (string) $input['name'],
                adminEmail: (string) $input['email'],
                adminPassword: (string) $input['password'],
            ), force: (bool) $this->option('force'));
        } catch (AlreadyInstalled $exception) {
            $this->components->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->components->info("Verso is installed. Sign in as {$admin->email}.");

        return self::SUCCESS;
    }

    protected function checkRequirements(Requirements $requirements): bool
    {
        foreach ($requirements->check() as $requirement) {
            $this->components->twoColumnDetail($requirement->label, $requirement->passed ? '<fg=green>OK</>' : '<fg=red>FAIL</>');
        }

        $failures = $requirements->failures();

        if ($failures !== []) {
            $this->components->error('Fix these checks first: '.implode(', ', array_map(fn (Requirement $requirement): string => $requirement->label, $failures)).'.');

            return false;
        }

        return true;
    }
}
