<?php

namespace App\Verso\Site\Blocks;

use App\Verso\Editor\Support\UrlSanitizer;
use App\Verso\Plugins\Blocks\BlockField;
use App\Verso\Plugins\Enums\BlockFieldType;
use App\Verso\Site\Menus\MenuLocations;
use App\Verso\Site\Menus\MenuRenderer;

// The menu shown in one place of the site (main menu, footer menu...). On small screens it folds into a "Menu" button.
class NavigationBlock extends SiteBlock
{
    public function __construct(
        UrlSanitizer $urls,
        protected MenuRenderer $menus,
        protected MenuLocations $locations,
    ) {
        parent::__construct($urls);
    }

    public function name(): string
    {
        return 'navigation';
    }

    public function label(): string
    {
        return 'Menu';
    }

    public function description(): string
    {
        return 'Links from one of your menus.';
    }

    public function fields(): array
    {
        $places = $this->locations->all();

        return [
            new BlockField('location', 'Which menu', BlockFieldType::Select, array_key_first($places) ?? 'primary', $places === [] ? ['primary' => 'Primary menu'] : $places, 'Pick the menu to show. Edit its links in Site, Menus.'),
            new BlockField('label', 'Name for screen readers', BlockFieldType::Text, 'Main', max: 60),
            new BlockField('collapse', 'Fold into a "Menu" button on phones', BlockFieldType::Toggle, true),
        ];
    }

    protected function html(array $attrs): string
    {
        $location = $this->text($attrs, 'location', 'primary');

        if (! $this->locations->has($location)) {
            return '';
        }

        $links = $this->menus->links($location, request()->url());

        if ($links === []) {
            return '';
        }

        $id = 'verso-nav-'.$location;
        $list = '<ul id="'.e($id).'" class="verso-nav__list"'.($this->flag($attrs, 'collapse', true) ? ' popover="auto"' : '').'>'.$this->items($links).'</ul>';
        $button = $this->flag($attrs, 'collapse', true)
            ? '<button class="verso-nav__toggle" type="button" popovertarget="'.e($id).'" aria-controls="'.e($id).'">Menu</button>'
            : '';

        return '<nav class="verso-nav" aria-label="'.e($this->text($attrs, 'label', 'Main')).'">'.$button.$list.'</nav>';
    }

    /**
     * @param  list<mixed>  $links
     */
    protected function items(array $links): string
    {
        $html = '';

        foreach ($links as $link) {
            if (! is_array($link) || ! is_string($link['url'] ?? null) || ! is_string($link['label'] ?? null)) {
                continue;
            }

            $children = is_array($link['children'] ?? null) ? $link['children'] : [];
            $current = ($link['active'] ?? false) === true ? ' aria-current="page"' : '';
            $newTab = ($link['new_tab'] ?? false) === true ? ' target="_blank" rel="noopener"' : '';

            $html .= '<li'.($children !== [] ? ' class="has-children"' : '').'><a href="'.e($link['url']).'"'.$current.$newTab.'>'.e($link['label']).'</a>'
                .($children !== [] ? '<ul class="verso-nav__submenu">'.$this->items(array_values($children)).'</ul>' : '')
                .'</li>';
        }

        return $html;
    }
}
