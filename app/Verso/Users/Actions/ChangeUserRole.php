<?php

namespace App\Verso\Users\Actions;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use App\Verso\Users\Support\AdminGuard;

// Gives a user a new role. The last admin cannot lose the admin role.
class ChangeUserRole
{
    public function __construct(protected AdminGuard $guard) {}

    public function handle(User $user, Role $role): User
    {
        $this->guard->ensureCanChangeRole($user, $role);

        $user->role = $role;
        $user->save();

        return $user;
    }
}
