<?php

namespace App\Verso\Plugins\Enums;

// Kinds of inputs the editor can show for a plugin block attr.
enum BlockFieldType: string
{
    case Text = 'text';
    case Textarea = 'textarea';
    case Number = 'number';
    case Url = 'url';
    case Toggle = 'toggle';
    case Select = 'select';
}
