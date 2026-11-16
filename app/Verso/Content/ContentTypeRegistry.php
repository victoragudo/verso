<?php

namespace App\Verso\Content;

use InvalidArgumentException;

// Keeps every content type. Core registers "post" and "page". Plugins can add more.
class ContentTypeRegistry
{
    /** @var array<string, ContentType> */
    protected array $types = [];

    public function register(ContentType $type): void
    {
        $this->types[$type->name] = $type;
    }

    public function has(string $name): bool
    {
        return isset($this->types[$name]);
    }

    public function get(string $name): ContentType
    {
        return $this->types[$name] ?? throw new InvalidArgumentException("Unknown content type [{$name}].");
    }

    public function find(string $name): ?ContentType
    {
        return $this->types[$name] ?? null;
    }

    /**
     * @return array<string, ContentType>
     */
    public function all(): array
    {
        $types = $this->types;

        uasort($types, fn (ContentType $a, ContentType $b): int => $a->menuOrder <=> $b->menuOrder);

        return $types;
    }

    /**
     * @return list<string>
     */
    public function names(): array
    {
        return array_keys($this->all());
    }
}
