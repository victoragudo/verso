import { Head, Link, router, useForm } from '@inertiajs/react';
import { ExternalLink, History, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EntryStatusBadge } from '@/components/verso/content/status-badge';
import { BlockEditor } from '@/components/verso/editor/block-editor';
import { SeoPanel, seoFromMeta } from '@/components/verso/site/seo-panel';
import { formatDate, fromLocalInput, toLocalInput } from '@/lib/dates';
import {
    create,
    destroy,
    edit,
    index,
    store,
    update,
} from '@/routes/admin/entries';
import { restore as restoreRevision } from '@/routes/admin/entries/revisions';
import type {
    Block,
    ContentTypeInfo,
    Entry,
    EntryStatus,
    RevisionSummary,
    TaxonomyInfo,
} from '@/types';

type TermOption = { id: number; name: string; parent_id: number | null };

type Props = {
    contentType: ContentTypeInfo;
    entry: Entry | null;
    taxonomies: (TaxonomyInfo & { terms: TermOption[] })[];
    parents: { id: number; title: string; parent_id: number | null }[];
    statuses: { value: EntryStatus; label: string }[];
    revisions: RevisionSummary[];
    commentsOpen: boolean;
    can: { publish: boolean; delete: boolean };
};

type EntryForm = {
    title: string;
    slug: string;
    status: EntryStatus;
    published_at: string;
    excerpt: string;
    parent_id: string;
    menu_order: number;
    terms: Record<string, number[]>;
};

const NO_PARENT = 'none';

// Creates or edits one entry: content, status, terms, parent and revisions.
export default function EntryEdit({
    contentType,
    entry,
    taxonomies,
    parents,
    statuses,
    revisions,
    commentsOpen: initialCommentsOpen,
    can,
}: Props) {
    const type = contentType.name;
    const form = useForm<EntryForm>({
        title: entry?.title ?? '',
        slug: entry?.slug ?? '',
        status: entry?.status ?? 'draft',
        published_at: toLocalInput(entry?.published_at ?? null),
        excerpt: entry?.excerpt ?? '',
        parent_id: entry?.parent_id ? String(entry.parent_id) : NO_PARENT,
        menu_order: entry?.menu_order ?? 0,
        terms: Object.fromEntries(
            taxonomies.map((taxonomy) => [
                taxonomy.name,
                entry?.terms?.[taxonomy.name] ?? [],
            ]),
        ),
    });
    const { data, setData, errors, processing } = form;
    // Blocks live outside useForm because their attrs are free-form JSON.
    const [blocks, setBlocks] = useState<Block[]>(entry?.blocks ?? []);
    const blockError = (errors as Record<string, string | undefined>).blocks;
    const [seo, setSeo] = useState(() => seoFromMeta(entry?.meta));
    const [commentsOpen, setCommentsOpen] = useState(initialCommentsOpen);

    form.transform((values) => ({
        ...values,
        blocks,
        meta: { ...entry?.meta, seo, comments_open: commentsOpen },
        published_at: fromLocalInput(values.published_at),
        parent_id:
            values.parent_id === NO_PARENT ? null : Number(values.parent_id),
    }));

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (entry) {
            form.put(update.url({ contentType: type, entry: entry.id }), {
                preserveScroll: true,
            });
        } else {
            form.post(store.url(type));
        }
    };

    const toggleTerm = (taxonomy: string, id: number, checked: boolean) => {
        const current = data.terms[taxonomy] ?? [];
        setData('terms', {
            ...data.terms,
            [taxonomy]: checked
                ? [...current, id]
                : current.filter((value) => value !== id),
        });
    };

    const title = entry
        ? `Edit ${contentType.label.toLowerCase()}`
        : `New ${contentType.label.toLowerCase()}`;

    return (
        <>
            <Head title={title} />
            <form
                onSubmit={submit}
                className="flex flex-1 flex-col gap-4 p-4 lg:flex-row lg:items-start"
            >
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                        <h1 className="text-xl font-semibold">{title}</h1>
                        {entry && entry.status === 'published' && (
                            <Button variant="ghost" size="sm" asChild>
                                <a
                                    href={entry.url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <ExternalLink />
                                    View
                                </a>
                            </Button>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(event) =>
                                setData('title', event.target.value)
                            }
                            className="text-lg"
                            required
                        />
                        <InputError message={errors.title} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="slug">Slug</Label>
                        <Input
                            id="slug"
                            value={data.slug}
                            onChange={(event) =>
                                setData('slug', event.target.value)
                            }
                            placeholder="Made from the title when empty"
                        />
                        <InputError message={errors.slug} />
                    </div>

                    <div className="grid gap-2">
                        <Label>Content</Label>
                        <BlockEditor value={blocks} onChange={setBlocks} />
                        <InputError message={blockError} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="excerpt">Excerpt</Label>
                        <Textarea
                            id="excerpt"
                            value={data.excerpt}
                            onChange={(event) =>
                                setData('excerpt', event.target.value)
                            }
                            rows={3}
                        />
                        <InputError message={errors.excerpt} />
                    </div>
                </div>

                <aside className="flex w-full flex-col gap-4 lg:w-80">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                Publish
                                {entry && (
                                    <EntryStatusBadge status={entry.status} />
                                )}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="status">Status</Label>
                                <Select
                                    value={data.status}
                                    onValueChange={(value) =>
                                        setData('status', value as EntryStatus)
                                    }
                                >
                                    <SelectTrigger id="status">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statuses.map((status) => (
                                            <SelectItem
                                                key={status.value}
                                                value={status.value}
                                            >
                                                {status.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {!can.publish && (
                                    <p className="text-xs text-muted-foreground">
                                        An editor will review and publish it.
                                    </p>
                                )}
                                <InputError message={errors.status} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="published_at">
                                    Publish date
                                </Label>
                                <Input
                                    id="published_at"
                                    type="datetime-local"
                                    value={data.published_at}
                                    onChange={(event) =>
                                        setData(
                                            'published_at',
                                            event.target.value,
                                        )
                                    }
                                />
                                <InputError message={errors.published_at} />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                {entry && can.delete ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive"
                                        onClick={() =>
                                            router.delete(
                                                destroy.url({
                                                    contentType: type,
                                                    entry: entry.id,
                                                }),
                                            )
                                        }
                                    >
                                        <Trash2 />
                                        Trash
                                    </Button>
                                ) : (
                                    <span />
                                )}
                                <Button type="submit" disabled={processing}>
                                    {entry ? 'Save' : 'Create'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {contentType.hierarchical && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Attributes</CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="parent_id">Parent</Label>
                                    <Select
                                        value={data.parent_id}
                                        onValueChange={(value) =>
                                            setData('parent_id', value)
                                        }
                                    >
                                        <SelectTrigger id="parent_id">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={NO_PARENT}>
                                                No parent
                                            </SelectItem>
                                            {parents.map((parent) => (
                                                <SelectItem
                                                    key={parent.id}
                                                    value={String(parent.id)}
                                                >
                                                    {parent.title}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.parent_id} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="menu_order">Order</Label>
                                    <Input
                                        id="menu_order"
                                        type="number"
                                        value={data.menu_order}
                                        onChange={(event) =>
                                            setData(
                                                'menu_order',
                                                Number(event.target.value),
                                            )
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {taxonomies.map((taxonomy) => (
                        <Card key={taxonomy.name}>
                            <CardHeader>
                                <CardTitle>{taxonomy.pluralLabel}</CardTitle>
                            </CardHeader>
                            <CardContent className="grid max-h-60 gap-2 overflow-y-auto">
                                {taxonomy.terms.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        No {taxonomy.pluralLabel.toLowerCase()}{' '}
                                        yet.
                                    </p>
                                )}
                                {taxonomy.terms.map((term) => (
                                    <label
                                        key={term.id}
                                        className="flex items-center gap-2 text-sm"
                                    >
                                        <Checkbox
                                            checked={(
                                                data.terms[taxonomy.name] ?? []
                                            ).includes(term.id)}
                                            onCheckedChange={(checked) =>
                                                toggleTerm(
                                                    taxonomy.name,
                                                    term.id,
                                                    checked === true,
                                                )
                                            }
                                        />
                                        {term.name}
                                    </label>
                                ))}
                            </CardContent>
                        </Card>
                    ))}

                    <Card>
                        <CardHeader>
                            <CardTitle>Discussion</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={commentsOpen}
                                    onCheckedChange={(checked) =>
                                        setCommentsOpen(checked === true)
                                    }
                                />
                                Allow comments
                            </label>
                        </CardContent>
                    </Card>

                    <SeoPanel
                        value={seo}
                        onChange={setSeo}
                        fallbackTitle={data.title}
                        fallbackDescription={data.excerpt}
                        url={entry?.url}
                    />

                    {entry && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <History className="size-4" />
                                    Revisions
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-2">
                                {revisions.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        No revisions yet.
                                    </p>
                                )}
                                {revisions.map((revision) => (
                                    <div
                                        key={revision.id}
                                        className="flex items-center justify-between gap-2 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate">
                                                {revision.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDate(
                                                    revision.created_at,
                                                )}
                                                {revision.author &&
                                                    ` by ${revision.author}`}
                                            </p>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link
                                                href={restoreRevision({
                                                    contentType: type,
                                                    entry: entry.id,
                                                    revision: revision.id,
                                                })}
                                                as="button"
                                                preserveScroll
                                            >
                                                Restore
                                            </Link>
                                        </Button>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </aside>
            </form>
        </>
    );
}

EntryEdit.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: props.contentType.pluralLabel,
            href: index(props.contentType.name),
        },
        {
            title: props.entry ? props.entry.title : 'New',
            href: props.entry
                ? edit({
                      contentType: props.contentType.name,
                      entry: props.entry.id,
                  })
                : create(props.contentType.name),
        },
    ],
});
