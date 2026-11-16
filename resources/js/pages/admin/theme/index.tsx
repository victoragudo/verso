import { Head, router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { activate } from '@/routes/admin/themes';
import { clear } from '@/routes/admin/themes/cache';
import type { PageCacheInfo, ThemeInfo } from '@/types';

type Props = {
    themes: ThemeInfo[];
    pageCache: PageCacheInfo;
};

// Lists the installed themes, lets admins activate one and clear the page cache.
export default function ThemesIndex({ themes, pageCache }: Props) {
    const activateTheme = (theme: ThemeInfo) =>
        router.post(activate.url(theme.slug), {}, { preserveScroll: true });

    const clearCache = () =>
        router.post(clear.url(), {}, { preserveScroll: true });

    return (
        <>
            <Head title="Themes" />
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold text-foreground">
                            Themes
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Choose how your public site looks. Themes live in
                            the themes folder.
                        </p>
                    </div>
                    <Button variant="outline" onClick={clearCache}>
                        Clear page cache
                    </Button>
                </div>

                <p className="text-sm text-muted-foreground">
                    {pageCache.enabled
                        ? `Page cache is on. Pages are kept for ${pageCache.ttl} seconds and refresh when content changes.`
                        : 'Page cache is off.'}
                </p>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {themes.map((theme) => (
                        <Card key={theme.slug} className="shadow-xs">
                            <CardHeader>
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle>{theme.name}</CardTitle>
                                    {theme.active && (
                                        <Badge
                                            variant="secondary"
                                            className="bg-green-50 text-green-700"
                                        >
                                            Active
                                        </Badge>
                                    )}
                                </div>
                                <CardDescription className="tabular-nums">
                                    Version {theme.version}
                                    {theme.author !== '' &&
                                        ` · ${theme.author}`}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 text-sm text-muted-foreground">
                                {theme.description || 'No description.'}
                            </CardContent>
                            <CardFooter>
                                {theme.active ? (
                                    <Button variant="ghost" disabled>
                                        <Check />
                                        In use
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={() => activateTheme(theme)}
                                    >
                                        Activate
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            </div>
        </>
    );
}
