<x-mail::message>
# Order {{ $order->number() }}: {{ $order->status->label() }}

Hi {{ $order->customer_name }}, {{ lcfirst($message) }}

@include('shop::mail.order-lines')

<x-mail::button :url="$order->url()">
See your order
</x-mail::button>

{{ $siteName }}
</x-mail::message>
