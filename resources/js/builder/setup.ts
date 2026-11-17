import { applyManifest, registerCore, registerPluginBlocks } from './core';
import { builder } from './index';
import type { BuilderModule, EditorManifest } from './index';
import type { PluginBlockDefinition } from '@/types';

// Builder files of plugins and themes, found when the app is built: plugins/<slug>/resources/js/builder.ts(x)
// and themes/<slug>/resources/js/builder.ts(x).
export function discoverModules(): Record<string, BuilderModule> {
    return import.meta.glob<BuilderModule>(
        [
            '/plugins/*/resources/js/builder.{ts,tsx}',
            '/themes/*/resources/js/builder.{ts,tsx}',
        ],
        { eager: true },
    );
}

let ready = false;

// Registers core once, then runs every plugin and theme module. A broken module is reported and skipped.
export function setupBuilder(
    modules: Record<string, BuilderModule> = discoverModules(),
): void {
    if (ready) {
        return;
    }

    ready = true;
    registerCore(builder);

    Object.entries(modules)
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([path, module]) => {
            try {
                module.default?.(builder);
            } catch (error) {
                console.error(`The builder module ${path} failed.`, error);
            }
        });
}

// Brings the registries in line with one editor page: core, modules, server blocks and settings.
export function prepareBuilder(
    manifest: EditorManifest | undefined,
    pluginBlocks: PluginBlockDefinition[],
): void {
    setupBuilder();
    registerPluginBlocks(builder, pluginBlocks);

    if (manifest) {
        applyManifest(builder, manifest);
    }
}

// Clears every registry, so tests start fresh.
export function resetBuilder(): void {
    Object.values(builder).forEach((value) => {
        if (typeof value === 'object' && 'clear' in value) {
            value.clear();
        }
    });
    ready = false;
}
