<?php

namespace App\Verso\Install;

// What the installer needs: the site name and the first admin account.
final readonly class InstallData
{
    public function __construct(
        public string $siteName,
        public string $adminName,
        public string $adminEmail,
        public string $adminPassword,
    ) {}
}
