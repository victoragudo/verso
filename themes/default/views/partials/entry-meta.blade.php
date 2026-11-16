{{-- Date and author of an entry. --}}
<p class="meta">
    @if ($entry->published_at)
        <time datetime="{{ $entry->published_at->toAtomString() }}">{{ $entry->published_at->format('F j, Y') }}</time>
    @endif
    @if ($entry->author)
        <span>· by {{ $entry->author->name }}</span>
    @endif
</p>
