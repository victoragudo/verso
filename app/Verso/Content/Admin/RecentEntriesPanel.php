<?php

namespace App\Verso\Content\Admin;

use App\Models\User;
use App\Verso\Content\ContentTypeRegistry;
use App\Verso\Content\Enums\EntryStatus;
use App\Verso\Content\Models\Entry;
use App\Verso\Core\Enums\Capability;

// The latest edited entries for the dashboard. Authors only see their own.
class RecentEntriesPanel
{
    public function __construct(
        protected ContentTypeRegistry $types,
        protected int $limit,
    ) {}

    /**
     * @return list<array{key: string, title: string, meta: string|null, href: string|null, status: string|null}>
     */
    public function __invoke(User $user): array
    {
        $entries = Entry::query()
            ->whereIn('type', $this->types->names())
            ->where('status', '!=', EntryStatus::Trash)
            ->when(! $user->hasCapability(Capability::EditAnyEntry), fn ($query) => $query->where('author_id', $user->id))
            ->latest('updated_at')
            ->latest('id')
            ->limit($this->limit)
            ->get(['id', 'type', 'title', 'status', 'updated_at']);

        return array_values($entries->map(fn (Entry $entry): array => [
            'key' => 'entry-'.$entry->id,
            'title' => $entry->title === '' ? 'Untitled' : $entry->title,
            'meta' => $this->types->get($entry->type)->label.', edited '.$entry->updated_at?->diffForHumans(),
            'href' => route('admin.entries.edit', ['contentType' => $entry->type, 'entry' => $entry->id], false),
            'status' => $entry->status->value,
        ])->all());
    }
}
