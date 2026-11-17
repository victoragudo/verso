<?php

namespace Verso\Plugins\Newsletter\Enums;

// Where a subscriber stands: waiting for the confirm click, subscribed or gone.
enum SubscriberStatus: string
{
    case Pending = 'pending';
    case Subscribed = 'subscribed';
    case Unsubscribed = 'unsubscribed';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
