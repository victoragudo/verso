<?php

namespace App\Verso\Content\Policies;

use App\Models\User;
use App\Verso\Content\Enums\EntryAbility;
use App\Verso\Content\Models\Entry;
use App\Verso\Core\Enums\Capability;
use App\Verso\Plugins\Filters\EntryCapabilityFilter;

// Who can see, edit, publish and delete entries. Authors only touch their own. Plugins can change each answer.
class EntryPolicy
{
    public function viewAny(User $user): bool
    {
        return EntryCapabilityFilter::apply($this->canEdit($user), $user, EntryAbility::ViewAny);
    }

    public function create(User $user): bool
    {
        return EntryCapabilityFilter::apply($this->canEdit($user), $user, EntryAbility::Create);
    }

    // Users without the publish capability cannot change live entries.
    public function update(User $user, Entry $entry): bool
    {
        return EntryCapabilityFilter::apply($this->canUpdate($user, $entry), $user, EntryAbility::Update, $entry);
    }

    public function publish(User $user, ?Entry $entry = null): bool
    {
        $allowed = $user->hasCapability(Capability::PublishEntries)
            && ($entry === null || $this->update($user, $entry));

        return EntryCapabilityFilter::apply($allowed, $user, EntryAbility::Publish, $entry);
    }

    public function delete(User $user, Entry $entry): bool
    {
        return EntryCapabilityFilter::apply($this->canDelete($user, $entry), $user, EntryAbility::Delete, $entry);
    }

    public function restore(User $user, Entry $entry): bool
    {
        return EntryCapabilityFilter::apply($this->canDelete($user, $entry), $user, EntryAbility::Restore, $entry);
    }

    protected function canEdit(User $user): bool
    {
        return $user->hasCapability(Capability::EditOwnEntries) || $user->hasCapability(Capability::EditAnyEntry);
    }

    protected function canUpdate(User $user, Entry $entry): bool
    {
        if ($user->hasCapability(Capability::EditAnyEntry)) {
            return true;
        }

        if (! $user->hasCapability(Capability::EditOwnEntries) || ! $entry->isOwnedBy($user)) {
            return false;
        }

        return $user->hasCapability(Capability::PublishEntries) || $entry->status->needsPublishCapability() === false;
    }

    protected function canDelete(User $user, Entry $entry): bool
    {
        if ($user->hasCapability(Capability::DeleteEntries)) {
            return true;
        }

        return $user->hasCapability(Capability::DeleteOwnEntries) && $entry->isOwnedBy($user);
    }
}
