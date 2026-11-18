import type { RequestPayload } from '@inertiajs/core';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import type { EditorManifest } from '@/builder';
import type { LibraryItem } from '@/builder/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BlockEditor } from '@/components/verso/editor/block-editor';
import { PageHeader, SectionCard } from '@/components/verso/ui';
import { t } from '@/lib/i18n';
import { destroy, index, update } from '@/routes/admin/library';
import type { Block, PluginBlockDefinition } from '@/types';

type Props = {
    item: LibraryItem;
    siteBlocks: PluginBlockDefinition[];
    editor?: EditorManifest;
    usedIn: { id: number; title: string; type: string; edit_url: string }[];
};

// One library item: its name, group, search words and blocks. Saving a synced block changes every page that uses it.
export default function LibraryEdit({
    item,
    siteBlocks,
    editor,
    usedIn,
}: Props) {
    const id = useId();
    const [data, setData] = useState({
        title: item.title,
        category: item.category,
        keywords: item.keywords.join(', '),
        blocks: item.blocks as Block[],
    });
    const [processing, setProcessing] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const errors =
        usePage<{ errors?: Record<string, string> }>().props.errors ?? {};
    const set = (patch: Partial<typeof data>) => setData({ ...data, ...patch });
    const form = { data, errors, processing };

    return (
        <>
            <Head title={t('Edit {name}', { name: item.title })} />
            <PageHeader
                title={item.title}
                icon="patterns"
                description={
                    item.kind === 'synced'
                        ? t(
                              'A synced block: every page that uses it shows these blocks.',
                          )
                        : t(
                              'A pattern: pages get their own copy when it is added.',
                          )
                }
                actions={
                    <Button asChild variant="outline">
                        <Link href={index().url}>
                            <ArrowLeft />
                            {t('Back to the library')}
                        </Link>
                    </Button>
                }
            />
            <form
                className="grid gap-6 @5xl/page:grid-cols-[minmax(0,1fr)_22rem]"
                onSubmit={(event) => {
                    event.preventDefault();
                    setProcessing(true);
                    router.put(
                        update(item.id).url,
                        {
                            ...data,
                            keywords: data.keywords
                                .split(',')
                                .map((word) => word.trim())
                                .filter(Boolean),
                        } as unknown as RequestPayload,
                        {
                            preserveScroll: true,
                            preserveState: true,
                            onFinish: () => setProcessing(false),
                        },
                    );
                }}
            >
                <SectionCard title={t('Blocks')}>
                    <BlockEditor
                        value={form.data.blocks}
                        onChange={(blocks) => set({ blocks })}
                        pluginBlocks={siteBlocks}
                        editor={editor}
                    />
                    {form.errors.blocks && (
                        <p
                            role="alert"
                            className="mt-2 text-sm text-destructive"
                        >
                            {form.errors.blocks}
                        </p>
                    )}
                </SectionCard>
                <div className="grid content-start gap-4">
                    <SectionCard title={t('Details')}>
                        <div className="grid gap-3">
                            <div className="grid gap-1">
                                <Label htmlFor={`${id}-title`}>
                                    {t('Name')}
                                </Label>
                                <Input
                                    id={`${id}-title`}
                                    value={form.data.title}
                                    maxLength={120}
                                    required
                                    onChange={(event) =>
                                        set({ title: event.target.value })
                                    }
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label htmlFor={`${id}-category`}>
                                    {t('Group')}
                                </Label>
                                <Input
                                    id={`${id}-category`}
                                    value={form.data.category}
                                    maxLength={60}
                                    onChange={(event) =>
                                        set({ category: event.target.value })
                                    }
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label htmlFor={`${id}-keywords`}>
                                    {t('Search words, split by commas')}
                                </Label>
                                <Input
                                    id={`${id}-keywords`}
                                    value={form.data.keywords}
                                    onChange={(event) =>
                                        set({ keywords: event.target.value })
                                    }
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    {t('Save')}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setConfirm(true)}
                                >
                                    <Trash2 />
                                    {t('Delete')}
                                </Button>
                            </div>
                            {confirm && (
                                <div
                                    role="alert"
                                    className="grid gap-2 rounded-md bg-danger-soft p-3 text-sm text-danger-text"
                                >
                                    <p>
                                        {item.kind === 'synced'
                                            ? t(
                                                  'Pages that use it will show nothing in its place. Delete it?',
                                              )
                                            : t(
                                                  'Delete this pattern? Pages that already use it keep their copy.',
                                              )}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="destructive"
                                            onClick={() =>
                                                router.delete(
                                                    destroy(item.id).url,
                                                )
                                            }
                                        >
                                            {t('Delete')}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setConfirm(false)}
                                        >
                                            {t('Cancel')}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </SectionCard>
                    {item.kind === 'synced' && (
                        <SectionCard title={t('Used in')}>
                            {usedIn.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    {t('No page uses it yet.')}
                                </p>
                            ) : (
                                <ul className="grid gap-1 text-sm">
                                    {usedIn.map((entry) => (
                                        <li key={entry.id}>
                                            <Link
                                                href={entry.edit_url}
                                                className="underline underline-offset-2 hover:decoration-2"
                                            >
                                                {entry.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionCard>
                    )}
                </div>
            </form>
        </>
    );
}
