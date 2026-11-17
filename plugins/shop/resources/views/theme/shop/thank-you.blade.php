{{-- The order page after the checkout: thank you, status, how to pay and the order lines. --}}
@extends('theme::layouts.app')

@section('title', 'Order '.$order->number())

@push('head')
    <meta name="robots" content="noindex">
@endpush

@section('content')
    <header class="page-header">
        <p class="eyebrow">Order {{ $order->number() }}</p>
        <h1 class="page-title">
            @if ($order->status->isPaid())
                Thank you, your order is confirmed
            @elseif ($order->status === Verso\Plugins\Shop\Enums\OrderStatus::Pending)
                Thank you for your order
            @else
                Your order is {{ strtolower($order->status->label()) }}
            @endif
        </h1>
        <p class="page-intro">We sent the details to {{ $order->customer_email }}.</p>
    </header>

    @include('theme::shop.partials.notices')

    <div class="shop-layout">
        <div>
            <p class="shop-status">Status: <strong>{{ $order->status->label() }}</strong> · Payment: {{ $paymentLabel }}</p>

            @if ($instructions !== '')
                <section class="shop-instructions">
                    <h2>How to pay</h2>
                    <p>{!! nl2br(e($instructions)) !!}</p>
                    <p>Please use <strong>{{ $order->number() }}</strong> as the payment reference.</p>
                </section>
            @endif

            @if ($canPay)
                <form method="post" action="{{ route('theme.shop.order.pay', ['token' => $order->token]) }}">
                    @csrf
                    <p>Your payment is not finished yet.</p>
                    <button class="shop-button" type="submit">Pay now</button>
                </form>
            @endif

            <h2>Shipping to</h2>
            <address class="shop-address">
                @foreach ($order->addressLines() as $line)
                    {{ $line }}<br>
                @endforeach
            </address>
        </div>

        <aside class="shop-summary" aria-label="Order summary">
            <h2>Your order</h2>
            <ul class="shop-summary__lines">
                @foreach ($order->items as $item)
                    <li>
                        <span>{{ $item->quantity }} × {{ $item->name }}@if ($item->variant_label) <span class="shop-muted">({{ $item->variant_label }})</span>@endif</span>
                        <span>{{ $storefront->format($item->line_total, $order->currency) }}</span>
                    </li>
                @endforeach
            </ul>
            @include('theme::shop.partials.totals', ['totals' => $order->totals(), 'storefront' => $storefront, 'currency' => $order->currency])
        </aside>
    </div>
@endsection
