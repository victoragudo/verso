<?php

namespace App\Verso\Site\Menus;

// The places where a theme can show a menu, like "primary" or "footer". Themes and plugins can add more.
class MenuLocations
{
    /** @var array<string, string> name => label */
    protected array $locations = [];

    /**
     * @param  array<string, string>  $locations
     */
    public function __construct(array $locations = [])
    {
        foreach ($locations as $name => $label) {
            $this->register($name, $label);
        }
    }

    public function register(string $name, string $label): void
    {
        $this->locations[$name] = $label;
    }

    public function has(string $name): bool
    {
        return isset($this->locations[$name]);
    }

    public function label(string $name): ?string
    {
        return $this->locations[$name] ?? null;
    }

    /**
     * @return array<string, string>
     */
    public function all(): array
    {
        return $this->locations;
    }

    /**
     * For the admin UI.
     *
     * @return list<array{name: string, label: string}>
     */
    public function toList(): array
    {
        $list = [];

        foreach ($this->locations as $name => $label) {
            $list[] = ['name' => $name, 'label' => $label];
        }

        return $list;
    }
}
