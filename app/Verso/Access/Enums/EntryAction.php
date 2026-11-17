<?php

namespace App\Verso\Access\Enums;

use App\Verso\Core\Enums\Capability;

// One thing a user can do with the entries of a content type. Each one is a capability per type.
enum EntryAction: string
{
    case Create = 'create';
    case EditOwn = 'edit_own';
    case EditOthers = 'edit_others';
    case Publish = 'publish';
    case DeleteOwn = 'delete_own';
    case DeleteOthers = 'delete_others';
    case ReadPrivate = 'read_private';

    // The capability for one content type, like "entries.post.publish".
    public function capabilityFor(string $type): string
    {
        return 'entries.'.$type.'.'.$this->value;
    }

    // The older capability that gives this action for every content type.
    public function legacy(): Capability
    {
        return match ($this) {
            self::Create, self::EditOwn => Capability::EditOwnEntries,
            self::EditOthers => Capability::EditAnyEntry,
            self::Publish => Capability::PublishEntries,
            self::DeleteOwn => Capability::DeleteOwnEntries,
            self::DeleteOthers => Capability::DeleteEntries,
            self::ReadPrivate => Capability::ReadPrivateEntries,
        };
    }

    public function label(string $plural): string
    {
        $plural = strtolower($plural);

        return match ($this) {
            self::Create => "Create {$plural}",
            self::EditOwn => "Edit own {$plural}",
            self::EditOthers => "Edit others' {$plural}",
            self::Publish => "Publish {$plural}",
            self::DeleteOwn => "Delete own {$plural}",
            self::DeleteOthers => "Delete others' {$plural}",
            self::ReadPrivate => "See unpublished {$plural} of others",
        };
    }

    public function risk(): RiskLevel
    {
        return match ($this) {
            self::Create, self::EditOwn, self::ReadPrivate => RiskLevel::Low,
            self::Publish, self::DeleteOwn => RiskLevel::Medium,
            self::EditOthers, self::DeleteOthers => RiskLevel::High,
        };
    }

    // Parse "entries.<type>.<action>" into the type and the action, or null.
    /** @return array{0: string, 1: self}|null */
    public static function parse(string $capability): ?array
    {
        if (preg_match('/^entries\.([a-z0-9_\-]+)\.([a-z_]+)$/', $capability, $match) !== 1) {
            return null;
        }

        $action = self::tryFrom($match[2]);

        return $action === null ? null : [$match[1], $action];
    }
}
