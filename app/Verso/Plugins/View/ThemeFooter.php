<?php

namespace App\Verso\Plugins\View;

use App\Verso\Plugins\Filters\ThemeFooterFilter;
use Illuminate\Http\Request;
use Illuminate\Support\HtmlString;
use Illuminate\View\Component;

// Blade component <x-verso-footer /> that prints the HTML plugins add at the end of public pages.
class ThemeFooter extends Component
{
    public function __construct(protected Request $request) {}

    // The plugin HTML is printed as it is, never compiled as Blade.
    public function render(): HtmlString
    {
        return new HtmlString(ThemeFooterFilter::apply('', $this->request));
    }
}
