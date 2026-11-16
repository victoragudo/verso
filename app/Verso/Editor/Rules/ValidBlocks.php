<?php

namespace App\Verso\Editor\Rules;

use App\Verso\Editor\BlockRegistry;
use App\Verso\Editor\Contracts\Block;
use Closure;
use Illuminate\Contracts\Auth\Access\Authorizable;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

// Checks a list of blocks: known types, valid attrs, allowed children, limits and user rights.
class ValidBlocks implements ValidationRule
{
    protected int $count = 0;

    /** @var array<string, true> */
    protected array $ids = [];

    /**
     * @param  Authorizable|null  $user  user who saves the blocks (the logged in user when null)
     * @param  bool  $trusted  skip capability checks, for system tasks like imports
     */
    public function __construct(
        protected ?Authorizable $user = null,
        protected bool $trusted = false,
    ) {}

    // A rule that does not check capabilities, for trusted system code.
    public static function trusted(): self
    {
        return new self(trusted: true);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
            return;
        }

        if (! is_array($value) || ! array_is_list($value)) {
            $fail('The content must be a list of blocks.');

            return;
        }

        $this->count = 0;
        $this->ids = [];

        foreach ($value as $index => $block) {
            if (! $this->check($block, (string) ($index + 1), 1, null, $fail)) {
                return;
            }
        }
    }

    // Checks one block and its children. Returns false to stop at the first error.
    protected function check(mixed $block, string $position, int $depth, ?Block $parent, Closure $fail): bool
    {
        $error = is_array($block) ? $this->error($block, $depth, $parent) : 'it is not a block.';

        if ($error !== null || ! is_array($block)) {
            $fail("Block {$position}: {$error}");

            return false;
        }

        $type = app(BlockRegistry::class)->find(is_string($block['type'] ?? null) ? $block['type'] : '');
        $children = is_array($block['children'] ?? null) ? $block['children'] : [];

        foreach ($children as $index => $child) {
            if (! $this->check($child, $position.'.'.((int) $index + 1), $depth + 1, $type, $fail)) {
                return false;
            }
        }

        return true;
    }

    // The first problem with a block, or null when it is fine.
    /** @param array<mixed> $block */
    protected function error(array $block, int $depth, ?Block $parent): ?string
    {
        if (++$this->count > (int) config('verso.editor.max_blocks')) {
            return 'there are too many blocks.';
        }

        if ($depth > (int) config('verso.editor.max_depth')) {
            return 'blocks are nested too deeply.';
        }

        $id = $block['id'] ?? null;

        if (! is_string($id) || $id === '' || strlen($id) > 64) {
            return 'the id must be a text of 1 to 64 characters.';
        }

        if (isset($this->ids[$id])) {
            return "the id \"{$id}\" is used twice.";
        }

        $this->ids[$id] = true;
        $type = is_string($block['type'] ?? null) ? app(BlockRegistry::class)->find($block['type']) : null;

        if ($type === null) {
            return 'the block type is unknown.';
        }

        if ($parent !== null && ! $parent->acceptsChild($type->name())) {
            return "a \"{$type->name()}\" block cannot be placed inside a \"{$parent->name()}\" block.";
        }

        if (! $this->mayUse($type)) {
            return "you are not allowed to add \"{$type->name()}\" blocks.";
        }

        return $this->shapeError($block, $type);
    }

    // Checks the content, children and attrs fields of a block.
    /** @param array<mixed> $block */
    protected function shapeError(array $block, Block $type): ?string
    {
        if (isset($block['content']) && ! is_string($block['content'])) {
            return 'the content must be text.';
        }

        $children = $block['children'] ?? [];

        if (! is_array($children) || ! array_is_list($children)) {
            return 'the children must be a list of blocks.';
        }

        $attrs = $block['attrs'] ?? [];

        if (! is_array($attrs) || ($attrs !== [] && array_is_list($attrs))) {
            return 'the attrs must be an object.';
        }

        $validator = Validator::make($attrs, $type->rules());

        return $validator->fails() ? lcfirst((string) $validator->errors()->first()) : null;
    }

    protected function mayUse(Block $type): bool
    {
        $capability = $type->capability();

        if ($capability === null || $this->trusted) {
            return true;
        }

        $user = $this->user ?? Auth::user();

        return $user instanceof Authorizable && $user->can($capability);
    }
}
