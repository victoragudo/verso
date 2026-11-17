<?php

namespace App\Verso\Shortcodes\Enums;

// How an entry embeds a plugin item.
enum UsageKind: string
{
    case Block = 'block';
    case Shortcode = 'shortcode';
}
