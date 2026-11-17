{{-- Main layout of the default theme. Every page extends it. --}}
<!DOCTYPE html>
<html lang="{{ $site['locale'] }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @hasSection('seo')
        @yield('seo')
    @else
        <x-verso-seo :title="View::hasSection('title') ? trim(View::yieldContent('title')) : null" :description="View::hasSection('description') ? trim(View::yieldContent('description')) : null" />
    @endif
    <meta name="color-scheme" content="light dark">
    <link rel="alternate" type="application/rss+xml" title="{{ $site['name'] }}" href="{{ url('/feed') }}">
    @stack('head')
    <x-verso-head />
    <style>{!! $themeStyles !!}</style>
</head>
<body class="{{ $bodyClass ?? '' }}">
    <a class="skip-link" href="#content">Skip to content</a>

    <header class="site-header">
        <div class="wrap header-inner">
            <a class="site-title" href="{{ url('/') }}" @if (request()->is('/')) aria-current="page" @endif>
                @if ($themeLogo)
                    <img class="site-logo" src="{{ $themeLogo->isResizable() ? $themeLogo->imageUrl(['h' => 96]) : $themeLogo->url() }}" alt="" height="32" @if ($themeLogo->width && $themeLogo->height) width="{{ (int) round(32 * $themeLogo->width / $themeLogo->height) }}" @endif>
                @endif
                {{ $site['name'] }}
            </a>

            @if ($hasPrimaryMenu)
                <x-verso-menu :location="App\Verso\Theme\Support\ThemeComposer::PRIMARY_MENU" label="Main" class="site-nav" />
            @else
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
            @endif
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
            @if (($themeSettings['footer_text'] ?? '') !== '')
                <p class="footer-text">{{ $themeSettings['footer_text'] }}</p>
            @endif
            <x-verso-menu location="footer" label="Footer" class="footer-nav" />
            @include('theme::partials.search-form', ['search' => '', 'inputId' => 'footer-search'])
        </div>
    </footer>
    <x-verso-footer />
</body>
</html>
