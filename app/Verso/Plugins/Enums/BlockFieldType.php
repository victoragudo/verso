<?php

namespace App\Verso\Plugins\Enums;

// Kinds of inputs the editor can show for a plugin block attr.
enum BlockFieldType: string
{
    case Text = 'text';
    case Textarea = 'textarea';
    case Number = 'number';
    // A CSS size like "1.5rem" or "clamp(1rem, 2vw, 2rem)", edited with the length input.
    case Length = 'length';
    case Url = 'url';
    case Toggle = 'toggle';
    case Select = 'select';
}
