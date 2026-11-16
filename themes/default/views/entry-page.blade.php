{{-- One page, with its parents as breadcrumbs and links to its child pages. --}}
@extends('theme::layouts.app')

@section('title', $entry->isFrontPage() ? $site['tagline'] : $entry->title)
@section('description', $entry->excerpt ?: $site['tagline'])
@section('canonical', $entry->url())

@section('content')
    @php($ancestors = $entry->ancestors())
    @php($children = $entry->children()->published()->get())

    <article class="entry">
        <header class="entry-header">
            @if ($ancestors !== [])
                <nav class="breadcrumbs" aria-label="Breadcrumb">
                    <ol>
                        @foreach ($ancestors as $ancestor)
                            <li><a href="{{ $ancestor->url() }}">{{ $ancestor->title }}</a></li>
                        @endforeach
                        <li><span aria-current="page">{{ $entry->title }}</span></li>
                    </ol>
                </nav>
            @endif
            <h1 class="page-title">{{ $entry->title }}</h1>
        </header>

        <div class="prose">
            {!! $content !!}
        </div>

        @if ($children->isNotEmpty())
            <nav class="child-pages" aria-labelledby="child-pages-title">
                <h2 id="child-pages-title">In this section</h2>
                <ul>
                    @foreach ($children as $child)
                        <li><a href="{{ $child->url() }}">{{ $child->title }}</a></li>
                    @endforeach
                </ul>
            </nav>
        @endif
    </article>
@endsection
