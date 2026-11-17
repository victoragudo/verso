<?php

namespace App\Verso\Site\Blocks;

use App\Verso\Plugins\Blocks\BlockField;
use App\Verso\Plugins\Enums\BlockFieldType;

// A thin bar with a short message and an optional link, usually at the top of the header.
class AnnouncementBarBlock extends SiteBlock
{
    // Color choices the themes style.
    public const TONES = ['accent' => 'Accent color', 'dark' => 'Dark', 'light' => 'Light'];

    public function name(): string
    {
        return 'announcement-bar';
    }

    public function label(): string
    {
        return 'Announcement bar';
    }

    public function description(): string
    {
        return 'A short message across the top of the page.';
    }

    public function fields(): array
    {
        return [
            new BlockField('text', 'Message', BlockFieldType::Text, '', help: 'Keep it short, one line on phones.', required: true, max: 200),
            new BlockField('linkLabel', 'Link text', BlockFieldType::Text, '', max: 60),
            new BlockField('url', 'Link address', BlockFieldType::Url, ''),
            new BlockField('tone', 'Color', BlockFieldType::Select, 'accent', self::TONES),
        ];
    }

    protected function html(array $attrs): string
    {
        $text = $this->text($attrs, 'text');

        if ($text === '') {
            return '';
        }

        $tone = array_key_exists($this->text($attrs, 'tone'), self::TONES) ? $this->text($attrs, 'tone') : 'accent';
        $url = $this->url($this->text($attrs, 'url'));
        $label = $this->text($attrs, 'linkLabel');
        $link = $url !== null && $label !== '' ? ' '.$this->link($url, $label) : '';

        return '<div class="verso-announcement verso-announcement--'.$tone.'" role="region" aria-label="Announcement"><p>'.e($text).$link.'</p></div>';
    }
}
