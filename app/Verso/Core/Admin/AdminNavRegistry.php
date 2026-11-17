<?php

namespace App\Verso\Core\Admin;

use App\Models\User;
use App\Verso\Plugins\Filters\AdminNavFilter;

// Keeps the list of admin sidebar items that modules register.
class AdminNavRegistry
{
    /** @var array<string, NavItem> */
    protected array $items = [];

    // Add an item. An item with the same key replaces the old one.
    public function add(NavItem $item): void
    {
        $this->items[$item->key] = $item;
    }

    public function remove(string $key): void
    {
        unset($this->items[$key]);
    }

    public function has(string $key): bool
    {
        return isset($this->items[$key]);
    }

    /**
     * All items sorted by order, then by label.
     *
     * @return list<NavItem>
     */
    public function all(): array
    {
        $items = array_values($this->items);

        usort($items, fn (NavItem $a, NavItem $b): int => [$a->order, $a->label] <=> [$b->order, $b->label]);

        return $items;
    }

    /**
     * The items this user can see, ready for the UI. Plugins can change them with the AdminNavFilter.
     *
     * @return list<array{key: string, label: string, href: string, icon: string, group: string}>
     */
    public function forUser(?User $user): array
    {
        $visible = AdminNavFilter::apply(
            array_values(array_filter($this->all(), fn (NavItem $item): bool => $item->visibleTo($user))),
            $user,
        );

        return array_map(fn (NavItem $item): array => $item->toArray(), $visible);
    }
}
