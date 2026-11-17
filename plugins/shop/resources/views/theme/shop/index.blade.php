{{-- The shop page: every product for sale. --}}
@extends('theme::layouts.app')

@section('title', 'Shop')

@section('content')
    <header class="page-header shop-header">
        <h1 class="page-title">Shop</h1>
        @include('theme::shop.partials.nav')
    </header>

    @if ($categories->isNotEmpty())
        <nav class="shop-categories" aria-label="Product categories">
            @foreach ($categories as $category)
                <a href="{{ $category->path() }}">{{ $category->name }}</a>
            @endforeach
        </nav>
    @endif

    @if ($products->isEmpty())
        <p class="empty">There are no products for sale yet.</p>
    @else
        <form class="shop-sort" method="get" action="{{ route('theme.shop.index') }}">
            <label for="shop-sort">Sort by</label>
            <select id="shop-sort" name="sort">
                @foreach ($sorts as $value => $label)
                    <option value="{{ $value }}" @selected($sort === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <button type="submit">Sort</button>
        </form>

        <div class="shop-grid shop-grid--3">
            @foreach ($products as $product)
                @include('theme::shop.partials.product-card', ['product' => $product, 'storefront' => $storefront])
            @endforeach
        </div>

        @if ($products->hasPages())
            <nav class="pagination" aria-label="Pages">
                @if ($products->previousPageUrl())
                    <a href="{{ $products->previousPageUrl() }}" rel="prev">Newer products</a>
                @else
                    <span></span>
                @endif
                <span>Page {{ $products->currentPage() }} of {{ $products->lastPage() }}</span>
                @if ($products->nextPageUrl())
                    <a href="{{ $products->nextPageUrl() }}" rel="next">More products</a>
                @endif
            </nav>
        @endif
    @endif
@endsection
