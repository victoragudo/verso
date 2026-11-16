<?php

namespace App\Verso\Core\Admin;

// The sidebar section a nav item lives in. The order of the cases is the order in the sidebar.
enum NavGroup: string
{
    case Main = 'main';
    case Content = 'content';
    case Site = 'site';
    case Settings = 'settings';
}
