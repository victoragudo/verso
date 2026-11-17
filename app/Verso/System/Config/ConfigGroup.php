<?php

namespace App\Verso\System\Config;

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
        return ['key' => $this->key, 'label' => $this->label, 'description' => $this->description, 'icon' => $this->icon, 'plugin' => $this->plugin];
    }
}
