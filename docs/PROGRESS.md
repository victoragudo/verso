# Verso Progress

Shared state file. Every agent updates its own section when it finishes or stops.
Weekly usage guard: run `.verso-state/usage.sh` (local only). If weekly >= 30, stop, commit work in progress and write state here.

## Phase 1: Foundation
Status: done
- Core: config/verso.php, roles and capabilities, AdminNav, admin dashboard, Settings, redirects.
- Content: content types, taxonomies, entries, revisions, terms, actions, events, publish job, policies, admin UI for entries and terms.
- Stubs for other modules: resources/js/types/verso.ts, block-editor.tsx, media-picker.tsx, App\Verso\Editor\BlockRenderer (paragraph and heading only).
- Seeder: admin@verso.test / password.

## Phase 2: Modules
| Module | Branch | Status | Notes |
|---|---|---|---|
| Editor | feat/editor | pending | |
| Media | feat/media | pending | |
| Theme and cache | feat/theme | pending | |
| Site (SEO, menus, settings) | feat/site | pending | |
| Users and comments | feat/users | pending | |
| Plugins, API, CLI, installer | feat/plugins | pending | |
| WordPress importer | feat/importer | pending | |

## Phase 3: Integration
Status: pending
