{{-- One level of a menu. Calls itself for sub items. --}}
<ul class="verso-menu__list verso-menu__list--depth-{{ $depth }}">
    @foreach ($links as $link)
        <li @class(['verso-menu__item', 'verso-menu__item--active' => $link['active'], 'verso-menu__item--has-children' => $link['children'] !== []])>
            <a href="{{ $link['url'] }}"{!! $link['active'] ? ' aria-current="page"' : '' !!}{!! $link['new_tab'] ? ' target="_blank" rel="noopener"' : '' !!}>{{ $link['label'] }}</a>
            @if ($link['children'] !== [])
                @include('verso-site::menu-items', ['links' => $link['children'], 'depth' => $depth + 1])
            @endif
        </li>
    @endforeach
</ul>
