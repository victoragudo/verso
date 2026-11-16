<?php

namespace App\Verso\Users\Support;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Users\Exceptions\LastAdminException;

// Makes sure the site always keeps at least one admin.
class AdminGuard
{
    // True when the user is stored as an admin and no other admin exists.
    public function isLastAdmin(User $user): bool
    {
        if (! $user->exists || $this->storedRole($user) !== Role::Admin) {
            return false;
        }

        return User::query()->where('role', Role::Admin)->whereKeyNot($user->getKey())->doesntExist();
    }

    // Stops a role change that would remove the last admin.
    public function ensureCanChangeRole(User $user, Role $newRole): void
    {
        if ($newRole !== Role::Admin && $this->isLastAdmin($user)) {
            throw LastAdminException::forRoleChange();
        }
    }

    public function ensureCanDelete(User $user): void
    {
        if ($this->isLastAdmin($user)) {
            throw LastAdminException::forDelete();
        }
    }

    // The role saved in the database, before any unsaved change.
    protected function storedRole(User $user): ?Role
    {
        $role = $user->getOriginal('role');

        return $role instanceof Role ? $role : Role::tryFrom((string) $role);
    }
}
