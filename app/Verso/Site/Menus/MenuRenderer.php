<?php

namespace App\Verso\Site\Menus;

use App\Verso\Site\Models\Menu;
use App\Verso\Site\Models\MenuItem;
use Illuminate\Database\Eloquent\Collection;

/**
 * Turns the menu of a theme location into plain links for the public site.
 *
 * @phpstan-type MenuLink array{label: string, url: string, new_tab: bool, active: bool, children: list<mixed>}
 */
class MenuRenderer
{
    /** @var list<string> */
    public const RELATIONS = ['entry.parent', 'term'];

    /**
     * Visible links of the location, with nested children. Items whose target is gone are left out with their children.
     *
     * @return list<MenuLink>
     */
    public function links(string $location, ?string $currentUrl = null): array
    {
        $menu = Menu::forLocation($location);

        if ($menu === null) {
            return [];
        }

        return $this->build($menu->tree(self::RELATIONS), $currentUrl === null ? null : rtrim($currentUrl, '/'));
    }

    /**
     * @param  Collection<int, MenuItem>  $items
     * @return list<MenuLink>
     */
    protected function build(Collection $items, ?string $currentUrl): array
    {
        $links = [];

        foreach ($items as $item) {
            $url = $item->resolvedUrl();

            if ($url === null) {
                continue;
            }

            $links[] = [
                'label' => $item->resolvedLabel(),
                'url' => $url,
                'new_tab' => $item->open_in_new_tab,
                'active' => $currentUrl !== null && rtrim($url, '/') === $currentUrl,
                'children' => $this->build($item->children, $currentUrl),
            ];
        }

        return $links;
    }
}
