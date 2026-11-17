<?php

namespace App\Verso\Site\Menus;

use App\Verso\I18n\Translate;
use Closure;

// The places where a theme can show a menu, like "primary" or "footer". Themes and plugins can add more.
class MenuLocations
{
    /** @var array<string, string> name => label */
    protected array $locations = [];

    /** @var list<Closure(): array<string, string>> lists read the first time locations are needed, like the active theme menus */
    protected array $deferred = [];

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

    // Adds locations later, the first time they are needed. Themes use it, so no database read happens at boot.
    /** @param Closure(): array<string, string> $locations */
    public function defer(Closure $locations): void
    {
        $this->deferred[] = $locations;
    }

    public function has(string $name): bool
    {
        return isset($this->all()[$name]);
    }

    public function label(string $name): ?string
    {
        return $this->all()[$name] ?? null;
    }

    /**
     * @return array<string, string>
     */
    public function all(): array
    {
        while (($next = array_shift($this->deferred)) !== null) {
            foreach ($next() as $name => $label) {
                $this->locations[$name] ??= $label;
            }
        }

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

        foreach ($this->translated() as $name => $label) {
            $list[] = ['name' => $name, 'label' => $label];
        }

        return $list;
    }

    /** @return array<string, string> */
    public function translated(): array
    {
        return array_map(fn (string $label): string => Translate::text($label), $this->all());
    }
}
