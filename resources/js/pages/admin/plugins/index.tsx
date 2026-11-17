import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RemoveExtensionDialog } from '@/components/verso/extensions/remove-extension-dialog';
import type { RemovableExtension } from '@/components/verso/extensions/remove-extension-dialog';
import {
    EmptyState,
    PageHeader,
    SectionCard,
    StatusBadge,
} from '@/components/verso/ui';
import type { StatusTone } from '@/components/verso/ui';
import { RiskBadge } from '@/components/verso/extensions/verification-report';
import { index as extensionsIndex } from '@/routes/admin/extensions';
import { disable, enable, index, show } from '@/routes/admin/plugins';
import type { PluginInfo, PluginStatus } from '@/types';

type Props = {
    plugins: PluginInfo[];
    capabilities: Record<string, string>;
    versoVersion: string;
};

// Badge tone for each plugin state.
export const STATUS_TONES: Record<PluginStatus, StatusTone> = {
    enabled: 'success',
    disabled: 'neutral',
    invalid: 'danger',
    incompatible: 'warning',
};

// Lists the plugins on disk, with buttons to enable or disable them.
export default function PluginsIndex({
    plugins,
    capabilities,
    versoVersion,
}: Props) {
    const toggle = (plugin: PluginInfo) => {
        const action = plugin.enabled ? disable : enable;
        router.post(action.url(plugin.slug), {}, { preserveScroll: true });
    };

    const [removing, setRemoving] = useState<RemovableExtension | null>(null);

    const removePlugin = (plugin: PluginInfo) =>
        setRemoving({ kind: 'plugin', slug: plugin.slug, name: plugin.name });

    return (
        <>
            <Head title="Plugins" />
            <PageHeader
                icon="plugins"
                title="Plugins"
                description={`Plugins add features to your site. This site runs Verso ${versoVersion}.`}
                actions={
                    <Button asChild className="min-h-10 md:min-h-9">
                        <Link href={extensionsIndex.url()}>Add plugin</Link>
                    </Button>
                }
            />

            {plugins.length === 0 ? (
                <SectionCard>
                    <EmptyState
                        icon="plugins"
                        title="No plugins found."
                        description={
                            <>
                                Create one with{' '}
                                <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                                    php artisan verso:make-plugin
                                </code>
                                .
                            </>
                        }
                    />
                </SectionCard>
            ) : (
                <div className="auto-grid gap-4 [--grid-min:24rem]">
                    {plugins.map((plugin) => (
                        <PluginCard
                            key={plugin.slug}
                            plugin={plugin}
                            capabilities={capabilities}
                            onToggle={() => toggle(plugin)}
                            onRemove={() => removePlugin(plugin)}
                        />
                    ))}
                </div>
            )}

            <RemoveExtensionDialog
                extension={removing}
                onClose={() => setRemoving(null)}
            />
        </>
    );
}

// One plugin: name, version, status, permissions and the toggle button.
function PluginCard({
    plugin,
    capabilities,
    onToggle,
    onRemove,
}: {
    plugin: PluginInfo;
    capabilities: Record<string, string>;
    onToggle: () => void;
    onRemove: () => void;
}) {
    const canToggle = plugin.enabled || plugin.status === 'disabled';

    return (
        <SectionCard
            className="flex flex-col"
            contentClassName="flex-1"
            title={
                <span className="flex flex-wrap items-baseline gap-x-2">
                    <Link
                        href={show.url(plugin.slug)}
                        className="hover:underline focus-visible:underline"
                    >
                        {plugin.name}
                    </Link>
                    {plugin.version && (
                        <span className="text-xs font-normal text-muted-foreground tabular-nums">
                            v{plugin.version}
                        </span>
                    )}
                </span>
            }
            description={plugin.description || 'No description.'}
            actions={
                <div className="flex flex-wrap items-center gap-1.5">
                    {plugin.risk && <RiskBadge risk={plugin.risk} />}
                    <StatusBadge
                        tone={STATUS_TONES[plugin.status]}
                        className="capitalize"
                    >
                        {plugin.status}
                    </StatusBadge>
                </div>
            }
            footer={
                <>
                    <span className="mr-auto min-w-0 truncate text-xs text-muted-foreground">
                        {plugin.requires
                            ? `Needs Verso ${plugin.requires}`
                            : plugin.slug}
                    </span>
                    {plugin.removable && (
                        <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-10 md:min-h-8"
                            onClick={onRemove}
                        >
                            Remove
                        </Button>
                    )}
                    {canToggle && (
                        <Button
                            size="sm"
                            className="min-h-10 md:min-h-8"
                            variant={plugin.enabled ? 'outline' : 'default'}
                            onClick={onToggle}
                        >
                            {plugin.enabled ? 'Disable' : 'Enable'}
                        </Button>
                    )}
                </>
            }
        >
            <div className="grid gap-4">
                <div className="grid gap-2 text-sm">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Permissions
                    </span>
                    {plugin.permissions.length === 0 ? (
                        <span className="text-muted-foreground">
                            This plugin asks for no permissions.
                        </span>
                    ) : (
                        <div className="flex flex-wrap gap-1.5">
                            {plugin.permissions.map((permission) => (
                                <span
                                    key={permission}
                                    className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs text-body"
                                >
                                    {capabilities[permission] ?? permission}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {plugin.problems.length > 0 && (
                    <ul className="list-disc rounded-md bg-danger-soft py-2 pr-3 pl-7 text-sm text-danger-text">
                        {plugin.problems.map((problem) => (
                            <li key={problem}>{problem}</li>
                        ))}
                    </ul>
                )}
            </div>
        </SectionCard>
    );
}

PluginsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Plugins',
            href: index(),
        },
    ],
};
