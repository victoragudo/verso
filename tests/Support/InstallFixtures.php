<?php

namespace Tests\Support;

use App\Verso\Install\InstallState;
use Illuminate\Support\Str;

// Gives each installer test its own lock file.
class InstallFixtures
{
    public static function useFreshLockFile(): string
    {
        $lockFile = storage_path('framework/testing/install-'.Str::lower(Str::random(10)).'/verso-installed.lock');

        config(['verso.install.lock_file' => $lockFile]);
        app()->forgetInstance(InstallState::class);

        return $lockFile;
    }
}
