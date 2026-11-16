<?php

namespace App\Verso\Core\Admin;

use App\Models\User;
use App\Verso\Core\Enums\Capability;
use Closure;

// A number shown on the admin dashboard, like "Published posts".
final readonly class DashboardStat
{
    /**
     * @param  Closure(): int  $count
     * @param  array<string, mixed>  $parameters
     */
    public function __construct(
        public string $key,
        public string $label,
        public Closure $count,
        public int $order = 100,
        public ?Capability $capability = null,
        public ?string $route = null,
        public array $parameters = [],
    ) {}

    public function visibleTo(User $user): bool
    {
        return $this->capability === null || $user->hasCapability($this->capability);
    }

    /**
     * @return array{key: string, label: string, value: int, href: string|null}
     */
    public function toArray(): array
    {
        return [
            'key' => $this->key,
            'label' => $this->label,
            'value' => ($this->count)(),
            'href' => $this->route === null ? null : route($this->route, $this->parameters, false),
        ];
    }
}
