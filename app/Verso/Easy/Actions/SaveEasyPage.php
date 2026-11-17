<?php

namespace App\Verso\Easy\Actions;

use App\Models\User;
use App\Verso\Content\Actions\UpdateEntry;
use App\Verso\Content\Enums\EntryStatus;
use App\Verso\Content\Models\Entry;
use Illuminate\Auth\Access\AuthorizationException;

// Saves the blocks of the visual page editor through UpdateEntry, so revisions, events and caches work as in the entry editor.
class SaveEasyPage
{
    public function __construct(protected UpdateEntry $update) {}

    /**
     * Keeps the status of the entry, or publishes it when asked. Publishing needs the publish right.
     *
     * @param  list<array<string, mixed>>  $blocks
     *
     * @throws AuthorizationException
     */
    public function handle(Entry $entry, User $editor, array $blocks, bool $publish = false): Entry
    {
        if ($publish && ! $editor->can('publish', $entry)) {
            throw new AuthorizationException('You cannot publish this page.');
        }

        $data = ['blocks' => $blocks];

        if ($publish && ! $entry->isPublished()) {
            $data['status'] = EntryStatus::Published->value;
            $data['published_at'] = null;
        }

        return $this->update->handle($entry, $data, $editor);
    }
}
