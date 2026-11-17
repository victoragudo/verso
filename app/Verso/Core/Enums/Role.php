<?php

namespace App\Verso\Core\Enums;

// The role of a user. Each role gives a fixed list of capabilities.
enum Role: string
{
    case Admin = 'admin';
    case Editor = 'editor';
    case Author = 'author';
    case Contributor = 'contributor';
    case Subscriber = 'subscriber';

    // The capabilities this role gives.
    /** @return list<Capability> */
    public function capabilities(): array
    {
        return match ($this) {
            self::Admin => Capability::cases(),
            self::Editor => [
                Capability::EditAnyEntry,
                Capability::EditOwnEntries,
                Capability::PublishEntries,
                Capability::DeleteEntries,
                Capability::DeleteOwnEntries,
                Capability::UploadFiles,
                Capability::ManageTerms,
                Capability::ModerateComments,
                Capability::UseAi,
            ],
            self::Author => [
                Capability::EditOwnEntries,
                Capability::PublishEntries,
                Capability::DeleteOwnEntries,
                Capability::UploadFiles,
            ],
            self::Contributor => [
                Capability::EditOwnEntries,
            ],
            self::Subscriber => [],
        };
    }

    public function has(Capability $capability): bool
    {
        return in_array($capability, $this->capabilities(), true);
    }

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
