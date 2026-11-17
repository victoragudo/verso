<?php

namespace App\Verso\Theme\Support;

use App\Verso\Content\Models\Entry;
use App\Verso\Content\Models\Term;
use App\Verso\Media\ResponsiveImages;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

// Small read-only queries that blog themes use around a post: neighbours, related posts and the category strip.
class BlogQueries
{
    public function __construct(protected ResponsiveImages $images) {}

    // The published entry of the same type just before this one, by date.
    public function previous(Entry $entry): ?Entry
    {
        return $this->neighbour($entry, '<', 'desc');
    }

    // The published entry of the same type just after this one, by date.
    public function next(Entry $entry): ?Entry
    {
        return $this->neighbour($entry, '>', 'asc');
    }

    /**
     * Newest published entries that share a category with this one. Their featured images are loaded in one query.
     *
     * @return Collection<int, Entry>
     */
    public function related(Entry $entry, string $taxonomy, int $limit): Collection
    {
        $termIds = $entry->termsIn($taxonomy)->pluck('id')->all();

        if ($termIds === [] || $limit < 1) {
            return new Collection;
        }

        $related = Entry::query()
            ->ofType($entry->type)
            ->published()
            ->whereKeyNot($entry->id)
            ->whereHas('terms', fn (Builder $query) => $query->whereIn('terms.id', $termIds))
            ->with('terms')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        $this->images->preloadEntries($related->all());

        return $related;
    }

    /**
     * Terms of a taxonomy with the number of published entries, biggest first. Empty terms are left out.
     *
     * @return Collection<int, Term>
     */
    public function popularTerms(string $taxonomy, int $limit): Collection
    {
        return Term::query()
            ->inTaxonomy($taxonomy)
            ->withCount(['entries' => fn (Builder $query) => $query->published()])
            ->orderByDesc('entries_count')
            ->orderBy('name')
            ->orderBy('id')
            ->limit(max(0, $limit))
            ->get()
            ->filter(fn (Term $term): bool => (int) $term->getAttribute('entries_count') > 0)
            ->values();
    }

    protected function neighbour(Entry $entry, string $operator, string $direction): ?Entry
    {
        if ($entry->published_at === null) {
            return null;
        }

        return Entry::query()
            ->ofType($entry->type)
            ->published()
            ->whereKeyNot($entry->id)
            ->where(fn (Builder $query) => $query
                ->where('published_at', $operator, $entry->published_at)
                ->orWhere(fn (Builder $same) => $same->where('published_at', $entry->published_at)->where('id', $operator, $entry->id)))
            ->orderBy('published_at', $direction)
            ->orderBy('id', $direction)
            ->first(['id', 'type', 'title', 'slug', 'parent_id', 'status', 'published_at']);
    }
}
