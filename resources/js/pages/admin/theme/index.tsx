import { Head, Link, router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RemoveExtensionDialog } from '@/components/verso/extensions/remove-extension-dialog';
import { RiskBadge } from '@/components/verso/extensions/verification-report';
import type { RemovableExtension } from '@/components/verso/extensions/remove-extension-dialog';
import {
    EmptyState,
    PageHeader,
    SectionCard,
    StatusBadge,
} from '@/components/verso/ui';
import { index as extensionsIndex } from '@/routes/admin/extensions';
import { activate, customize, index, show } from '@/routes/admin/themes';
import { clear } from '@/routes/admin/themes/cache';
import { themeFeatures } from '@/lib/theme-features';
import type { PageCacheInfo, ThemeInfo } from '@/types';

type Props = {
    themes: ThemeInfo[];
    pageCache: PageCacheInfo;
};

// Lists the installed themes, lets admins activate one and clear the page cache.
export default function ThemesIndex({ themes, pageCache }: Props) {
    const activateTheme = (theme: ThemeInfo) =>
        router.post(activate.url(theme.slug), {}, { preserveScroll: true });

    const [removing, setRemoving] = useState<RemovableExtension | null>(null);

    const removeTheme = (theme: ThemeInfo) =>
        setRemoving({ kind: 'theme', slug: theme.slug, name: theme.name });

    const clearCache = () =>
        router.post(clear.url(), {}, { preserveScroll: true });

    return (
        <>
            <Head title="Themes" />
            <PageHeader
                icon="themes"
                title="Themes"
                description="Choose how your public site looks. Themes live in the themes folder."
                actions={
                    <>
                        <Button
                            variant="outline"
                            onClick={clearCache}
                            className="min-h-10 md:min-h-9"
                        >
                            Clear page cache
                        </Button>
                        <Button asChild className="min-h-10 md:min-h-9">
                            <Link href={extensionsIndex.url()}>Add theme</Link>
                        </Button>
                    </>
                }
            />

            <div className="mb-4 flex flex-col gap-2 rounded-lg border bg-card px-4 py-3 text-sm shadow-xs sm:flex-row sm:items-center sm:gap-3">
                <StatusBadge
                    tone={pageCache.enabled ? 'success' : 'neutral'}
                    className="self-start sm:self-auto"
                >
                    {pageCache.enabled ? 'Cache on' : 'Cache off'}
                </StatusBadge>
                <p className="text-muted-foreground">
                    {pageCache.enabled
                        ? `Page cache is on. Pages are kept for ${pageCache.ttl} seconds and refresh when content changes.`
                        : 'Page cache is off.'}
                </p>
            </div>

            {themes.length === 0 ? (
                <SectionCard>
                    <EmptyState
                        icon="themes"
                        title="No themes found."
                        description="Add a theme to the themes folder to see it here."
                    />
                </SectionCard>
            ) : (
                <div className="auto-grid gap-4 [--grid-min:20rem]">
                    {themes.map((theme) => (
                        <ThemeCard
                            key={theme.slug}
                            theme={theme}
                            onActivate={() => activateTheme(theme)}
                            onRemove={() => removeTheme(theme)}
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

// One theme with its details and the activate button.
function ThemeCard({
    theme,
    onActivate,
    onRemove,
}: {
    theme: ThemeInfo;
    onActivate: () => void;
    onRemove: () => void;
}) {
    return (
        <article className="flex min-w-0 flex-col rounded-lg border bg-card shadow-xs">
            <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                    <h2 className="min-w-0 text-sm font-semibold break-words text-foreground">
                        {theme.name}
                    </h2>
                    <div className="flex flex-wrap justify-end gap-1.5">
                        {theme.risk !== null && <RiskBadge risk={theme.risk} />}
                        {theme.active && (
                            <StatusBadge tone="success">Active</StatusBadge>
                        )}
                    </div>
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                    Version {theme.version}
                    {theme.author !== '' && ` · ${theme.author}`}
                </p>
                <p className="text-sm text-body">
                    {theme.description || 'No description.'}
                </p>
                {theme.parent !== null && (
                    <p
                        className="text-xs text-muted-foreground"
                        data-test="theme-parent"
                    >
                        Child of{' '}
                        <span className="font-medium text-foreground">
                            {theme.parentName ?? theme.parent}
                        </span>
                    </p>
                )}
                {theme.missingParent !== null && (
                    <StatusBadge tone="danger" className="self-start">
                        Parent theme {theme.missingParent} is missing
                    </StatusBadge>
                )}
                {themeFeatures(theme) !== '' && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                        {themeFeatures(theme)}
                    </p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-b-lg border-t bg-muted/40 px-4 py-3 sm:px-5">
                {theme.active ? (
                    <Button
                        variant="ghost"
                        disabled
                        className="min-h-10 md:min-h-9"
                    >
                        <Check />
                        In use
                    </Button>
                ) : (
                    <Button
                        onClick={onActivate}
                        disabled={theme.missingParent !== null}
                        className="min-h-10 md:min-h-9"
                    >
                        Activate
                    </Button>
                )}
                {theme.customizable && (
                    <Button
                        asChild
                        variant="outline"
                        className="min-h-10 md:min-h-9"
                    >
                        <Link href={customize.url(theme.slug)}>Customize</Link>
                    </Button>
                )}
                <Button asChild variant="ghost" className="min-h-10 md:min-h-9">
                    <Link href={show.url(theme.slug)}>
                        {theme.risk === null ? 'Check' : 'Details'}
                    </Link>
                </Button>
                {theme.removable && (
                    <Button
                        variant="ghost"
                        onClick={onRemove}
                        className="ml-auto min-h-10 md:min-h-9"
                    >
                        Remove
                    </Button>
                )}
            </div>
        </article>
    );
}

ThemesIndex.layout = {
    breadcrumbs: [{ title: 'Themes', href: index() }],
};
