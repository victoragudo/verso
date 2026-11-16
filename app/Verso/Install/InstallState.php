<?php

namespace App\Verso\Install;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use Illuminate\Filesystem\Filesystem;
use Throwable;

// Knows if Verso is installed: the lock file exists or an admin user exists.
class InstallState
{
    public function __construct(
        protected Filesystem $files,
        protected string $lockFile,
    ) {}

    public function isInstalled(): bool
    {
        return $this->isLocked() || $this->adminExists();
    }

    public function isLocked(): bool
    {
        return $this->files->exists($this->lockFile);
    }

    // False when the database is not ready yet.
    public function adminExists(): bool
    {
        try {
            return User::query()->where('role', Role::Admin)->exists();
        } catch (Throwable) {
            return false;
        }
    }

    // Write the lock file so the web installer stays closed.
    public function lock(): void
    {
        $this->files->ensureDirectoryExists(dirname($this->lockFile));
        $this->files->put($this->lockFile, 'Installed at '.now()->toIso8601String().PHP_EOL);
    }

    public function lockFile(): string
    {
        return $this->lockFile;
    }
}
