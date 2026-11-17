<?php

namespace App\Verso\Site\Blocks;

use App\Verso\Editor\Support\UrlSanitizer;
use App\Verso\Plugins\Blocks\BlockField;
use App\Verso\Plugins\Enums\BlockFieldType;
use App\Verso\Theme\Customizer\ThemeCustomizer;
use App\Verso\Theme\Support\ThemeComposer;
use App\Verso\Theme\ThemeManager;

// The site logo from the theme settings, linked to the home page. Shows the site name when there is no logo.
class SiteLogoBlock extends SiteBlock
{
    public function __construct(
        UrlSanitizer $urls,
        protected ThemeCustomizer $customizer,
        protected ThemeManager $themes,
        protected ThemeComposer $composer,
    ) {
        parent::__construct($urls);
    }

    public function name(): string
    {
        return 'site-logo';
    }

    public function label(): string
    {
        return 'Logo';
    }

    public function description(): string
    {
        return 'Your logo, linked to the home page.';
    }

    public function fields(): array
    {
        return [
            new BlockField('height', 'Height', BlockFieldType::Number, 44, help: 'Logo height in pixels.', min: 16, max: 240),
            new BlockField('linkHome', 'Link to the home page', BlockFieldType::Toggle, true),
        ];
    }

    protected function html(array $attrs): string
    {
        $name = $this->composer->site()['name'];
        $logo = $this->customizer->logo($this->themes->active());
        $height = is_numeric($attrs['height'] ?? null) ? max(16, min(240, (int) $attrs['height'])) : 44;

        if ($logo === null) {
            $inner = '<span class="verso-site-logo__name">'.e($name).'</span>';
        } else {
            $src = $logo->isResizable() ? $logo->imageUrl(['h' => $height * 2]) : $logo->url();
            $width = $logo->width && $logo->height ? ' width="'.(int) round($height * $logo->width / $logo->height).'"' : '';
            $inner = '<img src="'.e($src).'" alt="'.e($name).'" height="'.$height.'"'.$width.'>';
        }

        return $this->flag($attrs, 'linkHome', true)
            ? '<a class="verso-site-logo" href="'.e(url('/')).'" rel="home">'.$inner.'</a>'
            : '<div class="verso-site-logo">'.$inner.'</div>';
    }
}
