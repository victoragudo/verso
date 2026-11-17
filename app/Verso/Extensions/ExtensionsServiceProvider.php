<?php

namespace App\Verso\Extensions;

use App\Verso\Extensions\Packages\PackageRules;
use Illuminate\Support\ServiceProvider;

// Boots the extensions module: install, update and remove plugins and themes from zips or a registry.
class ExtensionsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PackageRules::class, fn (): PackageRules => PackageRules::fromConfig());
    }
}
