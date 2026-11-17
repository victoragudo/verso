<?php

namespace App\Verso\Core\Admin;

use App\Models\User;
use App\Verso\Access\Support\Ability;
use App\Verso\Core\Enums\Capability;
use Closure;

// A short list on the admin dashboard, like "Recent entries".
final readonly class DashboardPanel
{
    /**
     * @param  Closure(User): list<array{key: string, title: string, meta: string|null, href: string|null, status: string|null}>  $items
     * @param  array<string, mixed>  $parameters
     */
    public function __construct(
        public string $key,
        public string $label,
        public Closure $items,
        public string $icon = 'dot',
        public string $emptyText = 'Nothing here yet.',
        public int $order = 100,
        public Capability|string|Closure|null $capability = null,
        public ?string $route = null,
        public array $parameters = [],
    ) {}

    public function visibleTo(User $user): bool
    {
        return Ability::allows($user, $this->capability);
    }

    /**
     * The data sent to the dashboard page.
     *
     * @return array{key: string, label: string, icon: string, emptyText: string, href: string|null, items: list<array{key: string, title: string, meta: string|null, href: string|null, status: string|null}>}
     */
    public function toArray(User $user): array
    {
        return [
            'key' => $this->key,
            'label' => $this->label,
            'icon' => $this->icon,
            'emptyText' => $this->emptyText,
            'href' => $this->route === null ? null : route($this->route, $this->parameters, false),
            'items' => ($this->items)($user),
        ];
    }
}
