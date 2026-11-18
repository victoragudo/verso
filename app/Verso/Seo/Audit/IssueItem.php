<?php

namespace App\Verso\Seo\Audit;

// One thing to fix in the list of an issue, like a page or an image.
final readonly class IssueItem
{
    public function __construct(
        public string $key,
        public string $title,
        public string $detail = '',
        public ?string $editUrl = null,
        public ?string $viewUrl = null,
        public ?string $type = null,
        public ?string $typeLabel = null,
    ) {}

    /**
     * @return array{key: string, title: string, detail: string, editUrl: string|null, viewUrl: string|null, type: string|null, typeLabel: string|null}
     */
    public function toArray(): array
    {
        return [
            'key' => $this->key,
            'title' => $this->title,
            'detail' => $this->detail,
            'editUrl' => $this->editUrl,
            'viewUrl' => $this->viewUrl,
            'type' => $this->type,
            'typeLabel' => $this->typeLabel,
        ];
    }

    /** @param array<string, mixed> $data */
    public static function fromArray(array $data): self
    {
        $text = fn (string $key): ?string => is_string($data[$key] ?? null) ? $data[$key] : null;

        return new self(
            key: (string) $text('key'),
            title: (string) $text('title'),
            detail: (string) $text('detail'),
            editUrl: $text('editUrl'),
            viewUrl: $text('viewUrl'),
            type: $text('type'),
            typeLabel: $text('typeLabel'),
        );
    }
}
