<?php

namespace App\Verso\Core\Admin;

use App\Models\User;

// Keeps the stats that modules show on the admin dashboard.
class Dashboard
{
    /** @var array<string, DashboardStat> */
    protected array $stats = [];

    public function addStat(DashboardStat $stat): void
    {
        $this->stats[$stat->key] = $stat;
    }

    /**
     * The stats this user can see, sorted and counted.
     *
     * @return list<array{key: string, label: string, value: int, href: string|null}>
     */
    public function statsFor(User $user): array
    {
        $stats = array_filter($this->stats, fn (DashboardStat $stat): bool => $stat->visibleTo($user));

        usort($stats, fn (DashboardStat $a, DashboardStat $b): int => $a->order <=> $b->order);

        return array_map(fn (DashboardStat $stat): array => $stat->toArray(), $stats);
    }
}
