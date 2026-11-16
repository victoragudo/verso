import { Head, router } from '@inertiajs/react';
import { Plug } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { disable, enable, index } from '@/routes/admin/plugins';
import type { PluginInfo, PluginStatus } from '@/types';

type Props = {
    plugins: PluginInfo[];
    capabilities: Record<string, string>;
    versoVersion: string;
};

// Soft colored badges for each plugin state.
const STATUS_STYLES: Record<PluginStatus, string> = {
    enabled: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300',
    disabled: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    invalid: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
    incompatible:
        'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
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

    return (
        <>
            <Head title="Plugins" />
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-xl font-semibold">Plugins</h1>
                    <p className="text-sm text-muted-foreground">
                        Plugins add features to your site. This site runs Verso{' '}
                        {versoVersion}.
                    </p>
                </div>

                {plugins.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
                            <Plug className="size-6 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                No plugins found. Create one with{' '}
                                <code>php artisan verso:make-plugin</code>.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {plugins.map((plugin) => (
                            <Card key={plugin.slug} className="shadow-xs">
                                <CardHeader className="flex flex-row items-start justify-between gap-4">
                                    <div className="grid gap-1">
                                        <CardTitle className="flex flex-wrap items-center gap-2">
                                            {plugin.name}
                                            {plugin.version && (
                                                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                                                    v{plugin.version}
                                                </span>
                                            )}
                                        </CardTitle>
                                        <CardDescription>
                                            {plugin.description ||
                                                'No description.'}
                                        </CardDescription>
                                    </div>
                                    <Badge
                                        variant="outline"
                                        className={`border-transparent capitalize ${STATUS_STYLES[plugin.status]}`}
                                    >
                                        {plugin.status}
                                    </Badge>
                                </CardHeader>
                                <CardContent className="grid gap-4">
                                    <div className="grid gap-1 text-sm">
                                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                            Permissions
                                        </span>
                                        {plugin.permissions.length === 0 ? (
                                            <span className="text-muted-foreground">
                                                This plugin asks for no
                                                permissions.
                                            </span>
                                        ) : (
                                            <div className="flex flex-wrap gap-1">
                                                {plugin.permissions.map(
                                                    (permission) => (
                                                        <Badge
                                                            key={permission}
                                                            variant="secondary"
                                                        >
                                                            {capabilities[
                                                                permission
                                                            ] ?? permission}
                                                        </Badge>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {plugin.problems.length > 0 && (
                                        <ul className="list-disc pl-5 text-sm text-red-700 dark:text-red-300">
                                            {plugin.problems.map((problem) => (
                                                <li key={problem}>{problem}</li>
                                            ))}
                                        </ul>
                                    )}

                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs text-muted-foreground">
                                            {plugin.requires
                                                ? `Needs Verso ${plugin.requires}`
                                                : plugin.slug}
                                        </span>
                                        {(plugin.enabled ||
                                            plugin.status === 'disabled') && (
                                            <Button
                                                size="sm"
                                                className="min-h-10 sm:min-h-8"
                                                variant={
                                                    plugin.enabled
                                                        ? 'outline'
                                                        : 'default'
                                                }
                                                onClick={() => toggle(plugin)}
                                            >
                                                {plugin.enabled
                                                    ? 'Disable'
                                                    : 'Enable'}
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </>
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
