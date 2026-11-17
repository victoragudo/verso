<?php

namespace App\Verso\Theme\Customizer;

// The kinds of fields a theme can declare in the "settings" part of theme.json.
enum ThemeSettingType: string
{
    case Color = 'color';
    case Font = 'font';
    case Media = 'media';
    case Size = 'size';
    case Text = 'text';
    case Toggle = 'toggle';
}
