<?php

namespace App\Verso\Users\Policies;

use App\Models\User;
use App\Verso\Core\Enums\Capability;

// Only users with the manage users capability (admins) can manage users.
class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasCapability(Capability::ManageUsers);
    }

    public function create(User $user): bool
    {
        return $user->hasCapability(Capability::ManageUsers);
    }

    public function update(User $user, User $model): bool
    {
        return $user->hasCapability(Capability::ManageUsers);
    }

    // Admins delete other users here. Their own account is deleted from the profile page.
    public function delete(User $user, User $model): bool
    {
        return $user->hasCapability(Capability::ManageUsers) && ! $user->is($model);
    }
}
