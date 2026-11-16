{{-- Main layout of the default theme. Every page extends it. --}}
<!DOCTYPE html>
<html lang="{{ $site['locale'] }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@hasSection('title')@yield('title') · {{ $site['name'] }}@else{{ $site['name'] }}@endif</title>
    <meta name="description" content="@yield('description', $site['tagline'])">
    <meta name="color-scheme" content="light dark">
    @hasSection('canonical')
        <link rel="canonical" href="@yield('canonical')">
    @endif
    <link rel="alternate" type="application/rss+xml" title="{{ $site['name'] }}" href="{{ url('/feed') }}">
    @stack('head')
    <style>{!! $themeStyles !!}</style>
</head>
<body>
    <a class="skip-link" href="#content">Skip to content</a>

    <header class="site-header">
        <div class="wrap header-inner">
            <a class="site-title" href="{{ url('/') }}" @if (request()->is('/')) aria-current="page" @endif>{{ $site['name'] }}</a>

            <nav class="site-nav" aria-label="Main">
                <ul>
                    @if (Route::has('theme.archive.post'))
                        <li><a href="{{ route('theme.archive.post') }}" @if (request()->is('blog')) aria-current="page" @endif>Blog</a></li>
                    @endif
                    @foreach ($navigation as $page)
                        <li><a href="{{ $page->url() }}" @if (url()->current() === $page->url()) aria-current="page" @endif>{{ $page->title }}</a></li>
                    @endforeach
                </ul>
            </nav>
        </div>
    </header>

    <main id="content" class="wrap" tabindex="-1">
        @yield('content')
    </main>

    <footer class="site-footer">
        <div class="wrap footer-inner">
            <p>
                <strong>{{ $site['name'] }}</strong>
                @if ($site['tagline'] !== '')
                    · {{ $site['tagline'] }}
                @endif
                · <a href="{{ url('/feed') }}">RSS</a>
            </p>
            @include('theme::partials.search-form', ['search' => '', 'inputId' => 'footer-search'])
        </div>
    </footer>
</body>
</html>
