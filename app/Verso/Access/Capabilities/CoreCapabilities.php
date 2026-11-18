<?php

namespace App\Verso\Access\Capabilities;

use App\Verso\Access\Enums\RiskLevel;
use App\Verso\Core\Enums\Capability;

// The capabilities of Verso itself, with their group, help text and risk.
final class CoreCapabilities
{
    /** @return list<CapabilityDefinition> */
    public static function all(): array
    {
        $content = CapabilityGroup::CONTENT;
        $design = CapabilityGroup::DESIGN;
        $tools = CapabilityGroup::TOOLS;
        $administration = CapabilityGroup::ADMINISTRATION;
        $settings = CapabilityGroup::SETTINGS;

        return [
            self::make(Capability::EditOwnEntries, 'Create and edit own entries', 'Write new entries of every content type and change their own drafts.', $content, RiskLevel::Low, 'All content types'),
            self::make(Capability::EditAnyEntry, 'Edit entries of others', 'Change entries written by anyone, of every content type.', $content, RiskLevel::High, 'All content types'),
            self::make(Capability::PublishEntries, 'Publish entries', 'Make entries live or schedule them.', $content, RiskLevel::Medium, 'All content types'),
            self::make(Capability::DeleteOwnEntries, 'Delete own entries', 'Move their own entries to the trash and restore them.', $content, RiskLevel::Medium, 'All content types'),
            self::make(Capability::DeleteEntries, 'Delete entries of others', 'Move anyone\'s entries to the trash and restore them.', $content, RiskLevel::High, 'All content types'),
            self::make(Capability::ReadPrivateEntries, 'See unpublished entries of others', 'See drafts, scheduled and trashed entries of other people in the lists.', $content, RiskLevel::Low, 'All content types'),
            self::make(Capability::UploadFiles, 'Upload and use media', 'Upload files and change their own media.', $content, RiskLevel::Low, 'Media'),
            self::make(Capability::EditOthersMedia, 'Edit and delete media of others', 'Change or delete files that other people uploaded.', $content, RiskLevel::Medium, 'Media'),
            self::make(Capability::ManageTerms, 'Manage categories and tags', 'Create, rename and delete terms of every taxonomy.', $content, RiskLevel::Low, 'Taxonomies'),
            self::make(Capability::ModerateComments, 'Moderate comments', 'Approve, mark as spam, trash and delete comments.', $content, RiskLevel::Medium, 'Comments'),
            self::make(Capability::UseAi, 'Use the AI assistant', 'Ask the AI assistant for outlines, rewrites and alt text in the editor.', $content, RiskLevel::Low, 'Editor tools'),

            self::make(Capability::EditSite, 'Edit the site design', 'Change headers, footers and templates in the Site Editor.', $design, RiskLevel::High),
            self::make(Capability::ManageThemes, 'Manage themes', 'Switch, customize and check themes, and clear the page cache.', $design, RiskLevel::High, implies: [Capability::EditSite, Capability::ManageMenus]),
            self::make(Capability::ManageMenus, 'Manage menus', 'Create menus and change their links.', $design, RiskLevel::Medium),

            self::make(Capability::ImportContent, 'Import content', 'Import a WordPress export file with its posts, media and users.', $tools, RiskLevel::High),
            self::make(Capability::ManageShop, 'Manage the shop', 'See orders, change their status and edit products and shop settings.', $tools, RiskLevel::Medium, 'Shop'),

            self::make(Capability::ListUsers, 'See the list of users', 'Open the users list with names and email addresses.', $administration, RiskLevel::Medium, 'Users'),
            self::make(Capability::CreateUsers, 'Add and invite users', 'Create accounts and send invitations.', $administration, RiskLevel::High, 'Users'),
            self::make(Capability::EditUsers, 'Edit users', 'Change other people\'s accounts.', $administration, RiskLevel::High, 'Users'),
            self::make(Capability::PromoteUsers, 'Change user roles', 'Give and take roles and single capabilities. Only capabilities they have themselves.', $administration, RiskLevel::Critical, 'Users'),
            self::make(Capability::DeleteUsers, 'Delete users', 'Delete accounts and move their content to someone else.', $administration, RiskLevel::Critical, 'Users'),
            self::make(Capability::ManageUsers, 'Manage users', 'Everything on the users page: list, add, edit, change roles and delete.', $administration, RiskLevel::Critical, 'Users', [Capability::ListUsers, Capability::CreateUsers, Capability::EditUsers, Capability::PromoteUsers, Capability::DeleteUsers]),
            self::make(Capability::ManageRoles, 'Manage roles', 'Create, change and delete roles, and preview the admin as another role.', $administration, RiskLevel::Critical, 'Users'),
            self::make(Capability::InstallPlugins, 'Install plugins and themes', 'Upload or download new plugins and themes, and remove them.', $administration, RiskLevel::Critical, 'Plugins'),
            self::make(Capability::ActivatePlugins, 'Turn plugins on and off', 'Enable, disable and check installed plugins.', $administration, RiskLevel::Critical, 'Plugins'),
            self::make(Capability::ManagePlugins, 'Manage plugins', 'Everything on the plugins page: install, turn on and off, check.', $administration, RiskLevel::Critical, 'Plugins', [Capability::InstallPlugins, Capability::ActivatePlugins]),
            self::make(Capability::ManageUpdates, 'Update Verso', 'Check for and install new versions of Verso.', $administration, RiskLevel::Critical, 'System'),
            self::make(Capability::ManageSystem, 'Manage system settings and server health', 'Change limits, PHP files and folder permissions on the server.', $administration, RiskLevel::Critical, 'System'),

            self::make(Capability::ManageGeneralSettings, 'Change general settings', 'Site name, tagline, time zone, reading and comments settings.', $settings, RiskLevel::Medium),
            self::make(Capability::ManagePermalinks, 'Change permalinks, SEO and redirects', 'URL structure, sitemaps, search engines and redirects.', $settings, RiskLevel::High),
            self::make(Capability::ManageEditorSettings, 'Change editor settings', 'Which blocks and editor tools each role may use.', $settings, RiskLevel::High),
            self::make(Capability::ViewSeo, 'See the SEO overview', 'See the site SEO score, the list of issues and the 404 monitor.', $settings, RiskLevel::Low, 'SEO'),
            self::make(Capability::ManageSeo, 'Fix SEO issues', 'Run the link check, apply one click fixes, add alt text and turn 404 addresses into redirects.', $settings, RiskLevel::Medium, 'SEO', [Capability::ViewSeo]),
            self::make(Capability::ManageFields, 'Manage custom fields', 'Create, import and export field groups.', $settings, RiskLevel::Medium),
            self::make(Capability::ManageSettings, 'Manage all settings', 'Every settings page, also plugin settings and custom code.', $settings, RiskLevel::High, null, [Capability::ManageGeneralSettings, Capability::ManagePermalinks, Capability::ManageEditorSettings, Capability::ManageFields]),
            self::make(Capability::ViewAdminBar, 'See the admin bar on the site', 'Show the admin bar on public pages while signed in.', $settings, RiskLevel::Low, 'Profile'),
        ];
    }

    /** @param  list<Capability>  $implies */
    protected static function make(Capability $capability, string $label, string $description, string $group, RiskLevel $risk, ?string $section = null, array $implies = []): CapabilityDefinition
    {
        return new CapabilityDefinition(
            key: $capability->value,
            label: $label,
            description: $description,
            group: $group,
            risk: $risk,
            section: $section,
            implies: array_map(fn (Capability $implied): string => $implied->value, $implies),
        );
    }
}
