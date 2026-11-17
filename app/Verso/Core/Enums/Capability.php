<?php

namespace App\Verso\Core\Enums;

// A single permission a user can have through their role.
enum Capability: string
{
    case ManageSettings = 'manage_settings';
    case ManageUsers = 'manage_users';
    case EditAnyEntry = 'edit_any_entry';
    case EditOwnEntries = 'edit_own_entries';
    case PublishEntries = 'publish_entries';
    case DeleteEntries = 'delete_entries';
    case DeleteOwnEntries = 'delete_own_entries';
    case UploadFiles = 'upload_files';
    case ManageTerms = 'manage_terms';
    case ModerateComments = 'moderate_comments';
    case ManagePlugins = 'manage_plugins';
    case ManageThemes = 'manage_themes';
    case ImportContent = 'import_content';
    case UseAi = 'ai.use';
    case ManageShop = 'shop.manage';
    case ManageUpdates = 'manage_updates';

    // Find a capability from an ability name, or null when it is not one.
    public static function fromAbility(string $ability): ?self
    {
        return self::tryFrom($ability);
    }
}
