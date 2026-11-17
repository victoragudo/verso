<?php

namespace App\Verso\Editor\Builder;

use App\Verso\Editor\Styles\BlockStyleSchema;

// The builder items of core. They use the same register() calls that plugins and themes use.
class CoreBuilderItems
{
    // Block groups of the "Add" panel. Plugin blocks without a group go to "plugins".
    public const array CATEGORIES = [
        'text' => ['Text', 10],
        'media' => ['Media', 20],
        'layout' => ['Layout', 30],
        'site' => ['Site', 40],
        'advanced' => ['Advanced', 50],
        'plugins' => ['From plugins', 60],
    ];

    // Features with a plain name and a short help text for the "Editor settings" page.
    public const array FEATURES = [
        'add_panel' => ['Add panel and drag and drop', 'Drag blocks, sections and patterns from a side panel into the page.'],
        'list_view' => ['Outline', 'A tree of every block on the page, to select and move blocks.'],
        'styles_panel' => ['Styles', 'Change spacing, colors, fonts, borders and more for each block.'],
        'element_block' => ['HTML elements', 'Add any safe HTML element, like a div, nav or details, with its own attributes.'],
        'code_editor' => ['Code view', 'Edit the whole page as HTML code.'],
        'custom_css' => ['Custom CSS', 'Add your own CSS to a page or to the whole site.'],
        'custom_js' => ['Custom JavaScript', 'Add your own JavaScript to a page or to the whole site.'],
    ];

    public function registerCategories(BlockCategoryRegistry $categories): void
    {
        foreach (self::CATEGORIES as $key => [$label, $order]) {
            $categories->register(new BlockCategory($key, $label, $order));
        }
    }

    public function registerStyles(StylePropertyRegistry $styles): void
    {
        foreach (BlockStyleSchema::OPTIONS as $path => [$property, $kind]) {
            $styles->register(StyleProperty::core($path, $property, $kind));
        }
    }

    /** @param  array<string, list<string>>  $roles  feature => roles that have it by default */
    public function registerFeatures(EditorFeatureRegistry $features, array $roles): void
    {
        foreach (self::FEATURES as $key => [$label, $description]) {
            $features->register(new EditorFeature($key, $label, $description, $roles[$key] ?? []));
        }
    }
}
