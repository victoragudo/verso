<?php

namespace Verso\Plugins\Shop\Listeners;

use Illuminate\Support\Facades\Mail;
use Verso\Plugins\Shop\Events\OrderPlaced;
use Verso\Plugins\Shop\Events\OrderStatusChanged;
use Verso\Plugins\Shop\Mail\OrderReceivedMail;
use Verso\Plugins\Shop\Mail\OrderStatusMail;
use Verso\Plugins\Shop\Support\ShopSettings;

// Emails the customer (and the shop owner) about new orders and status changes.
class SendOrderEmails
{
    public function __construct(protected ShopSettings $settings) {}

    public function placed(OrderPlaced $event): void
    {
        Mail::to($event->order->customer_email, $event->order->customer_name)->send(new OrderReceivedMail($event->order));

        $shopEmail = $this->settings->notifyEmail();

        if ($shopEmail !== null) {
            Mail::to($shopEmail)->send(new OrderReceivedMail($event->order, forShop: true));
        }
    }

    public function statusChanged(OrderStatusChanged $event): void
    {
        Mail::to($event->order->customer_email, $event->order->customer_name)->send(new OrderStatusMail($event->order, $event->from));
    }
}
