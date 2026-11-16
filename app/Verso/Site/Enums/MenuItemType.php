<?php

namespace App\Verso\Site\Enums;

// What a menu item links to.
enum MenuItemType: string
{
    case Entry = 'entry';
    case Term = 'term';
    case Custom = 'custom';

    public function label(): string
    {
        return match ($this) {
            self::Entry => 'Entry',
            self::Term => 'Term',
            self::Custom => 'Custom link',
        };
    }
}
