import { Head, Link, router } from '@inertiajs/react';
import { Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/components/verso/content/pagination';
import { EntryStatusBadge } from '@/components/verso/content/status-badge';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import {
    bulk,
    create,
    destroy,
    edit,
    index,
    restore,
} from '@/routes/admin/entries';
import type {
    ContentTypeInfo,
    EntryAuthor,
    EntryStatus,
    Paginated,
} from '@/types';

type EntryRow = {
    id: number;
    title: string;
    slug: string;
    status: EntryStatus;
    author: EntryAuthor | null;
    published_at: string | null;
    updated_at: string | null;
    url: string;
    can: { update: boolean; delete: boolean; restore: boolean };
};

type Props = {
    contentType: ContentTypeInfo;
    entries: Paginated<EntryRow>;
    filters: { status: EntryStatus | null; search: string };
    counts: Record<'all' | EntryStatus, number>;
    can: { create: boolean };
};

const TABS: { key: 'all' | EntryStatus; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Published' },
    { key: 'scheduled', label: 'Scheduled' },
    { key: 'draft', label: 'Drafts' },
    { key: 'trash', label: 'Trash' },
];

// Lists the entries of one content type with filters, search and bulk actions.
export default function EntriesIndex({
    contentType,
    entries,
    filters,
    counts,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [selected, setSelected] = useState<number[]>([]);
    const type = contentType.name;
    const inTrash = filters.status === 'trash';
    const allSelected =
        entries.data.length > 0 && selected.length === entries.data.length;

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url(type, {
                query: { status: filters.status ?? undefined, search },
            }),
            {},
            { preserveState: true },
        );
    };

    const toggle = (id: number, checked: boolean) => {
        setSelected((current) =>
            checked
                ? [...current, id]
                : current.filter((value) => value !== id),
        );
    };

    const runBulk = (action: 'trash' | 'restore') => {
        router.post(
            bulk.url(type),
            { action, ids: selected },
            { preserveScroll: true, onSuccess: () => setSelected([]) },
        );
    };

    return (
        <>
            <Head title={contentType.pluralLabel} />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-xl font-semibold">
                        {contentType.pluralLabel}
                    </h1>
                    {can.create && (
                        <Button asChild>
                            <Link href={create(type)}>
                                <Plus />
                                Add {contentType.label.toLowerCase()}
                            </Link>
                        </Button>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <nav className="flex flex-wrap gap-1 text-sm">
                        {TABS.map((tab) => {
                            const active =
                                (filters.status ?? 'all') === tab.key;

                            return (
                                <Link
                                    key={tab.key}
                                    href={index.url(type, {
                                        query: {
                                            status:
                                                tab.key === 'all'
                                                    ? undefined
                                                    : tab.key,
                                        },
                                    })}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 hover:bg-accent',
                                        active && 'bg-accent font-medium',
                                    )}
                                >
                                    {tab.label}{' '}
                                    <span className="text-muted-foreground">
                                        ({counts[tab.key]})
                                    </span>
                                </Link>
                            );
                        })}
                    </nav>
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={`Search ${contentType.pluralLabel.toLowerCase()}`}
                            aria-label="Search"
                            className="w-56"
                        />
                        <Button type="submit" variant="outline" size="icon">
                            <Search />
                            <span className="sr-only">Search</span>
                        </Button>
                    </form>
                </div>

                {selected.length > 0 && (
                    <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                        <span>{selected.length} selected</span>
                        {inTrash ? (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => runBulk('restore')}
                            >
                                <RotateCcw />
                                Restore
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => runBulk('trash')}
                            >
                                <Trash2 />
                                Move to trash
                            </Button>
                        )}
                    </div>
                )}

                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-10 pl-3">
                                    <Checkbox
                                        aria-label="Select all"
                                        checked={allSelected}
                                        onCheckedChange={(checked) =>
                                            setSelected(
                                                checked === true
                                                    ? entries.data.map(
                                                          (entry) => entry.id,
                                                      )
                                                    : [],
                                            )
                                        }
                                    />
                                </TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Author</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        No{' '}
                                        {contentType.pluralLabel.toLowerCase()}{' '}
                                        found.
                                    </TableCell>
                                </TableRow>
                            )}
                            {entries.data.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell className="pl-3">
                                        <Checkbox
                                            aria-label={`Select ${entry.title}`}
                                            checked={selected.includes(
                                                entry.id,
                                            )}
                                            onCheckedChange={(checked) =>
                                                toggle(
                                                    entry.id,
                                                    checked === true,
                                                )
                                            }
                                        />
                                    </TableCell>
                                    <TableCell className="max-w-md truncate font-medium">
                                        {entry.can.update ? (
                                            <Link
                                                href={edit({
                                                    contentType: type,
                                                    entry: entry.id,
                                                })}
                                                className="hover:underline"
                                            >
                                                {entry.title}
                                            </Link>
                                        ) : (
                                            entry.title
                                        )}
                                    </TableCell>
                                    <TableCell>{entry.author?.name}</TableCell>
                                    <TableCell>
                                        <EntryStatusBadge status={entry.status} />
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {formatDate(
                                            entry.published_at ??
                                                entry.updated_at,
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <RowActions type={type} entry={entry} />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <Pagination page={entries} />
            </div>
        </>
    );
}

function RowActions({ type, entry }: { type: string; entry: EntryRow }) {
    const params = { contentType: type, entry: entry.id };

    return (
        <div className="flex justify-end gap-1">
            {entry.status === 'published' && (
                <Button variant="ghost" size="sm" asChild>
                    <a href={entry.url} target="_blank" rel="noreferrer">
                        View
                    </a>
                </Button>
            )}
            {entry.can.update && (
                <Button variant="ghost" size="sm" asChild>
                    <Link href={edit(params)}>Edit</Link>
                </Button>
            )}
            {entry.can.delete && (
                <Button variant="ghost" size="sm" asChild>
                    <Link
                        href={destroy(params)}
                        as="button"
                        preserveScroll
                        className="text-destructive"
                    >
                        Trash
                    </Link>
                </Button>
            )}
            {entry.can.restore && (
                <Button variant="ghost" size="sm" asChild>
                    <Link href={restore(params)} as="button" preserveScroll>
                        Restore
                    </Link>
                </Button>
            )}
        </div>
    );
}

EntriesIndex.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: props.contentType.pluralLabel,
            href: index(props.contentType.name),
        },
    ],
});
