{{-- Order lines and totals, shared by the shop emails. --}}
<x-mail::table>
| Product | Qty | Total |
|:--------|:---:|------:|
@foreach ($order->items as $item)
| {{ $item->name }}@if ($item->variant_label) ({{ $item->variant_label }})@endif | {{ $item->quantity }} | {{ $money->format($item->line_total, $order->currency) }} |
@endforeach
| Subtotal | | {{ $money->format($order->subtotal, $order->currency) }} |
| Shipping | | {{ $money->format($order->shipping_total, $order->currency) }} |
| Tax | | {{ $money->format($order->tax_total, $order->currency) }} |
| **Total** | | **{{ $money->format($order->total, $order->currency) }}** |
</x-mail::table>
