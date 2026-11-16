<?php

namespace App\Verso\Core\Admin;

use App\Models\User;
use App\Verso\Core\Enums\Capability;

// One link in the admin sidebar.
final readonly class NavItem
{
    /**
     * @param  array<string, mixed>  $parameters
     */
    public function __construct(
        public string $key,
        public string $label,
        public string $route,
        public string $icon = 'dot',
        public int $order = 100,
        public ?Capability $capability = null,
        public array $parameters = [],
        public NavGroup $group = NavGroup::Content,
    ) {}

    // True when the user may see this item.
    public function visibleTo(?User $user): bool
    {
        if ($user === null) {
            return false;
        }

        return $this->capability === null || $user->hasCapability($this->capability);
    }

    /**
     * The data sent to the admin UI.
     *
     * @return array{key: string, label: string, href: string, icon: string, group: string}
     */
    public function toArray(): array
    {
        return [
            'key' => $this->key,
            'label' => $this->label,
            'href' => route($this->route, $this->parameters, false),
            'icon' => $this->icon,
            'group' => $this->group->value,
        ];
    }
}
