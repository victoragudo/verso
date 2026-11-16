{{-- One entry in a list: title, meta and excerpt. --}}
<li class="entry-card">
    <article>
        <h2><a href="{{ $entry->url() }}">{{ $entry->title }}</a></h2>
        @include('theme::partials.entry-meta', ['entry' => $entry])
        @if ($entry->excerpt)
            <p>{{ $entry->excerpt }}</p>
        @endif
    </article>
</li>
