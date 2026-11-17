<x-mail::message>
@if ($forShop)
# New order {{ $order->number() }}

{{ $order->customer_name }} ({{ $order->customer_email }}) placed an order paid with {{ $paymentLabel }}.
@else
# Thank you for your order

Hi {{ $order->customer_name }}, we received your order **{{ $order->number() }}**.
@endif

@include('shop::mail.order-lines')

@if (! $forShop && $instructions !== '')
## How to pay

{{ $instructions }}

Use **{{ $order->number() }}** as the payment reference.
@endif

**Ship to**<br>
@foreach ($order->addressLines() as $line)
{{ $line }}<br>
@endforeach

@unless ($forShop)
<x-mail::button :url="$order->url()">
See your order
</x-mail::button>
@endunless

{{ $siteName }}
</x-mail::message>
