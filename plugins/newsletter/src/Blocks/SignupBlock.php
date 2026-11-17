<?php

namespace Verso\Plugins\Newsletter\Blocks;

use App\Verso\Content\Models\Entry;
use App\Verso\Plugins\Blocks\BlockField;
use App\Verso\Plugins\Contracts\EmbeddableBlock;
use App\Verso\Plugins\Contracts\HasBlockFields;
use App\Verso\Plugins\Contracts\PluginBlock;
use App\Verso\Plugins\Enums\BlockFieldType;
use Verso\Plugins\Newsletter\Models\MailingList;
use Verso\Plugins\Newsletter\NewsletterServiceProvider;

// A newsletter signup form that editors can drop into any entry.
class SignupBlock implements EmbeddableBlock, HasBlockFields, PluginBlock
{
    // Select value for "do not add to a list". Empty values are not allowed in selects.
    public const NO_LIST = 'none';

    public function name(): string
    {
        return NewsletterServiceProvider::BLOCK;
    }

    public function label(): string
    {
        return 'Newsletter signup';
    }

    public function description(): string
    {
        return 'A form where visitors join the newsletter. They confirm by email.';
    }

    public function shortcode(): bool
    {
        return true;
    }

    public function keyAttribute(): ?string
    {
        return 'list';
    }

    public function attributeAliases(): array
    {
        return ['slug' => 'list'];
    }

    public function capability(): ?string
    {
        return null;
    }

    public function fields(): array
    {
        return [
            new BlockField(name: 'title', label: 'Title', default: 'Get the newsletter', max: 120),
            new BlockField(name: 'text', label: 'Text', type: BlockFieldType::Textarea, max: 500),
            new BlockField(name: 'button', label: 'Button label', default: 'Subscribe', max: 40),
            new BlockField(
                name: 'list',
                label: 'List',
                type: BlockFieldType::Select,
                default: self::NO_LIST,
                options: [self::NO_LIST => 'No list', ...MailingList::query()->orderBy('name')->pluck('name', 'slug')->all()],
            ),
            new BlockField(name: 'askName', label: 'Ask for a name', type: BlockFieldType::Toggle, default: false),
        ];
    }

    public function render(array $block, ?Entry $entry = null): string
    {
        $attrs = is_array($block['attrs'] ?? null) ? $block['attrs'] : [];
        $text = fn (string $key, string $default = ''): string => is_string($attrs[$key] ?? null) && $attrs[$key] !== '' ? $attrs[$key] : $default;

        return view('newsletter::signup', [
            'title' => $text('title'),
            'text' => $text('text'),
            'button' => $text('button', 'Subscribe'),
            'list' => $text('list') === self::NO_LIST ? '' : $text('list'),
            'askName' => (bool) ($attrs['askName'] ?? false),
            'formId' => 'newsletter-'.preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($block['id'] ?? 'signup')),
        ])->render();
    }
}
