<?php

namespace App\Verso\Install;

use App\Verso\Install\Console\InstallCommand;
use App\Verso\Install\Http\Middleware\EnsureNotInstalled;
use App\Verso\Install\Support\InstallerSession;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

// Boots the web installer at /install and the verso:install command.
class InstallServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(InstallState::class, fn (Application $app): InstallState => new InstallState(
            files: $app->make(Filesystem::class),
            lockFile: (string) config('verso.install.lock_file'),
        ));

        $this->app->bind(Requirements::class, fn (Application $app): Requirements => new Requirements(
            phpVersion: (string) config('verso.install.php_version'),
            extensions: array_values(array_map(strval(...), (array) config('verso.install.extensions'))),
            writable: array_values(array_map(strval(...), (array) config('verso.install.writable'))),
            basePath: $app->basePath(),
        ));
    }

    public function boot(): void
    {
        if (! $this->app->runningInConsole() && $this->app->make('request')->is('install', 'install/*')) {
            $this->app->make(InstallerSession::class)->useFallbackWhenTableIsMissing();
        }

        Route::middleware(['web', EnsureNotInstalled::class])
            ->prefix('install')
            ->name('install.')
            ->group(base_path('routes/verso/install.php'));

        if ($this->app->runningInConsole()) {
            $this->commands([InstallCommand::class]);
        }
    }
}
