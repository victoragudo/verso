<?php

namespace App\Verso\Editor\Builder;

use App\Models\User;
use App\Verso\Editor\Support\ElementPolicy;

// Everything the client editor needs to know about the builder, sent as the "editor" prop.
class EditorManifest
{
    /**
     * @param  array<string, int>  $breakpoints  device => largest screen width in pixels
     */
    public function __construct(
        protected BlockCategoryRegistry $categories,
        protected StylePropertyRegistry $styles,
        protected EditorAccess $access,
        protected ThemeEditorLimits $theme,
        protected array $breakpoints,
        protected int $recentLimit = 6,
        protected int $undoSteps = 100,
        protected int $undoMergeMs = 800,
    ) {}

    /**
     * @return array{version: int, categories: list<array<string, mixed>>, styleProperties: list<array<string, mixed>>, breakpoints: list<array{key: string, maxWidth: int|null}>, features: list<string>, allowedBlocks: list<string>|null, recentLimit: int, undoSteps: int, undoMergeMs: int, elementTags: list<array{value: string, label: string}>, limits: array<string, list<string>|null>}
     */
    public function for(?User $user, ?string $type = null): array
    {
        $breakpoints = [['key' => 'base', 'maxWidth' => null]];

        foreach ($this->breakpoints as $key => $width) {
            $breakpoints[] = ['key' => $key, 'maxWidth' => $width];
        }

        $limits = $this->theme->toArray();
        unset($limits['blocks']);

        return [
            'version' => Registry::CONTRACT_VERSION,
            'categories' => $this->categories->toArray(),
            'styleProperties' => $this->styles->toArray(),
            'breakpoints' => $breakpoints,
            'features' => $this->access->enabledFeatures($user, $type),
            'allowedBlocks' => $this->access->allowedBlocks($type),
            'recentLimit' => $this->recentLimit,
            'undoSteps' => $this->undoSteps,
            'undoMergeMs' => $this->undoMergeMs,
            'elementTags' => app(ElementPolicy::class)->tagOptions(),
            'limits' => $limits,
        ];
    }
}
