<?php

namespace App\Verso\Content\Policies;

use App\Models\User;
use App\Verso\Content\Models\Entry;
use App\Verso\Core\Enums\Capability;

// Who can see, edit, publish and delete entries. Authors only touch their own.
class EntryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasCapability(Capability::EditOwnEntries) || $user->hasCapability(Capability::EditAnyEntry);
    }

    public function create(User $user): bool
    {
        return $user->hasCapability(Capability::EditOwnEntries) || $user->hasCapability(Capability::EditAnyEntry);
    }

    // Users without the publish capability cannot change live entries.
    public function update(User $user, Entry $entry): bool
    {
        if ($user->hasCapability(Capability::EditAnyEntry)) {
            return true;
        }

        if (! $user->hasCapability(Capability::EditOwnEntries) || ! $entry->isOwnedBy($user)) {
            return false;
        }

        return $user->hasCapability(Capability::PublishEntries) || $entry->status->needsPublishCapability() === false;
    }

    public function publish(User $user, ?Entry $entry = null): bool
    {
        if (! $user->hasCapability(Capability::PublishEntries)) {
            return false;
        }

        return $entry === null || $this->update($user, $entry);
    }

    public function delete(User $user, Entry $entry): bool
    {
        if ($user->hasCapability(Capability::DeleteEntries)) {
            return true;
        }

        return $user->hasCapability(Capability::DeleteOwnEntries) && $entry->isOwnedBy($user);
    }

    public function restore(User $user, Entry $entry): bool
    {
        return $this->delete($user, $entry);
    }
}
