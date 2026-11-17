<?php

namespace App\Verso\System\Config;

use App\Verso\I18n\Translate;

// One page of the System settings area, like "Uploads and media" or a plugin.
final readonly class ConfigGroup
{
    public function __construct(
        public string $key,
        public string $label,
        public string $description = '',
        public string $icon = 'settings',
        public int $order = 100,
        public ?string $plugin = null,
    ) {}

    /**
     * @return array{key: string, label: string, description: string, icon: string, plugin: string|null}
     */
    public function toArray(): array
    {
        return [
            'key' => $this->key,
            'label' => Translate::text($this->label, plugin: $this->plugin),
            'description' => $this->description === '' ? '' : Translate::text($this->description, plugin: $this->plugin),
            'icon' => $this->icon,
            'plugin' => $this->plugin,
        ];
    }
}
