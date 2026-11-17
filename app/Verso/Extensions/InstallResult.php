<?php

namespace App\Verso\Extensions;

use App\Verso\Extensions\Enums\ExtensionKind;

// What an install or update did.
final readonly class InstallResult
{
    public function __construct(
        public ExtensionKind $kind,
        public string $slug,
        public string $name,
        public string $version,
        public ?string $previousVersion,
        public bool $activated,
    ) {}

    public function isUpdate(): bool
    {
        return $this->previousVersion !== null;
    }

    // A short sentence for the admin toast.
    public function message(): string
    {
        $verb = $this->isUpdate() ? "updated to {$this->version}" : "{$this->version} installed";
        $state = match (true) {
            ! $this->activated => '',
            $this->kind === ExtensionKind::Plugin => ' and enabled',
            default => ' and active',
        };

        return "{$this->name} {$verb}{$state}.";
    }
}
