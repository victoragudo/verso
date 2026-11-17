{{-- The cart: change quantities, remove products and go to the checkout. --}}
@extends('theme::layouts.app')

@section('title', 'Cart')

@push('head')
    <meta name="robots" content="noindex">
@endpush

@section('content')
    <header class="page-header shop-header">
        <h1 class="page-title">Your cart</h1>
        @include('theme::shop.partials.nav')
    </header>

    @include('theme::shop.partials.notices')

    @if ($lines->isEmpty())
        <p class="empty">Your cart is empty. <a href="{{ route('theme.shop.index') }}">Visit the shop</a> to find something you like.</p>
    @else
        <div class="shop-layout">
            <form id="shop-cart" method="post" action="{{ route('theme.shop.cart.update') }}">
                @csrf
                @method('PATCH')
                <table class="shop-table">
                    <caption class="visually-hidden">Products in your cart</caption>
                    <thead>
                        <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Price</th>
                            <th scope="col">Quantity</th>
                            <th scope="col" class="shop-table__amount">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($lines as $line)
                            <tr>
                                <th scope="row" data-label="Product">
                                    <a href="{{ $line->url() }}">{{ $line->name() }}</a>
                                    @if ($line->variantLabel())
                                        <span class="shop-muted">{{ $line->variantLabel() }}</span>
                                    @endif
                                    <button class="shop-link-button" type="submit" form="shop-remove-{{ $line->key }}">Remove</button>
                                </th>
                                <td data-label="Price">{{ $storefront->format($line->unitPrice()) }}</td>
                                <td data-label="Quantity">
                                    <label class="visually-hidden" for="quantity-{{ $line->key }}">Quantity of {{ $line->name() }}</label>
                                    <input class="shop-quantity" id="quantity-{{ $line->key }}" type="number" name="quantities[{{ $line->key }}]" value="{{ $line->quantity }}" min="0" max="{{ $line->maxQuantity() }}" inputmode="numeric">
                                </td>
                                <td data-label="Total" class="shop-table__amount">{{ $storefront->format($line->total()) }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
                <button class="shop-button shop-button--quiet" type="submit">Update cart</button>
            </form>

            @foreach ($lines as $line)
                <form id="shop-remove-{{ $line->key }}" method="post" action="{{ route('theme.shop.cart.remove', ['line' => $line->key]) }}" hidden>
                    @csrf
                    @method('DELETE')
                </form>
            @endforeach

            <aside class="shop-summary" aria-label="Order summary">
                @include('theme::shop.partials.totals', ['totals' => $totals, 'storefront' => $storefront])
                <a class="shop-button" href="{{ route('theme.shop.checkout') }}">Go to checkout</a>
            </aside>
        </div>
    @endif
@endsection
