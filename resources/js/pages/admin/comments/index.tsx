import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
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
import { CommentStatusBadge } from '@/components/verso/comments/comment-status-badge';
import { Pagination } from '@/components/verso/content/pagination';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { bulk, index } from '@/routes/admin/comments';
import type { AdminComment, CommentStatus, Paginated } from '@/types';

type BulkAction =
    | 'approve'
    | 'unapprove'
    | 'spam'
    | 'trash'
    | 'restore'
    | 'delete';

type Props = {
    comments: Paginated<AdminComment>;
    filters: { status: CommentStatus | null; search: string };
    counts: Record<'all' | CommentStatus, number>;
};

const TABS: { key: 'all' | CommentStatus; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'spam', label: 'Spam' },
    { key: 'trash', label: 'Trash' },
];

const ACTION_LABELS: Record<BulkAction, string> = {
    approve: 'Approve',
    unapprove: 'Unapprove',
    spam: 'Spam',
    trash: 'Trash',
    restore: 'Restore',
    delete: 'Delete for good',
};

// The bulk actions that make sense in each tab.
function actionsFor(status: CommentStatus | null): BulkAction[] {
    switch (status) {
        case 'spam':
            return ['approve', 'restore', 'delete'];
        case 'trash':
            return ['restore', 'delete'];
        case 'approved':
            return ['unapprove', 'spam', 'trash'];
        default:
            return ['approve', 'spam', 'trash'];
    }
}

// Moderation page: comments by status with counts, search and bulk actions.
export default function CommentsIndex({ comments, filters, counts }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [selected, setSelected] = useState<number[]>([]);
    const actions = actionsFor(filters.status);
    const allSelected =
        comments.data.length > 0 && selected.length === comments.data.length;

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url({
                query: { status: filters.status ?? undefined, search },
            }),
            {},
            { preserveState: true },
        );
    };

    const run = (action: BulkAction, ids: number[]) => {
        if (
            action === 'delete' &&
            !window.confirm('Delete these comments for good?')
        ) {
            return;
        }

        router.post(
            bulk.url(),
            { action, ids },
            { preserveScroll: true, onSuccess: () => setSelected([]) },
        );
    };

    const toggle = (id: number, checked: boolean) => {
        setSelected((current) =>
            checked
                ? [...current, id]
                : current.filter((value) => value !== id),
        );
    };

    return (
        <>
            <Head title="Comments" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-xl font-semibold">Comments</h1>
                    <p className="text-sm text-muted-foreground">
                        Approve, mark as spam or trash what readers write.
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <nav className="flex flex-wrap gap-1 text-sm">
                        {TABS.map((tab) => (
                            <Link
                                key={tab.key}
                                href={index.url({
                                    query: {
                                        status:
                                            tab.key === 'all'
                                                ? undefined
                                                : tab.key,
                                    },
                                })}
                                className={cn(
                                    'rounded-md px-3 py-1.5 hover:bg-accent',
                                    (filters.status ?? 'all') === tab.key &&
                                        'bg-accent font-medium',
                                )}
                            >
                                {tab.label}{' '}
                                <span className="text-muted-foreground tabular-nums">
                                    ({counts[tab.key]})
                                </span>
                            </Link>
                        ))}
                    </nav>
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search comments"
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
                    <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                        <span>{selected.length} selected</span>
                        {actions.map((action) => (
                            <Button
                                key={action}
                                size="sm"
                                variant={
                                    action === 'delete'
                                        ? 'destructive'
                                        : 'outline'
                                }
                                onClick={() => run(action, selected)}
                            >
                                {ACTION_LABELS[action]}
                            </Button>
                        ))}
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
                                                    ? comments.data.map(
                                                          (comment) =>
                                                              comment.id,
                                                      )
                                                    : [],
                                            )
                                        }
                                    />
                                </TableHead>
                                <TableHead>Author</TableHead>
                                <TableHead>Comment</TableHead>
                                <TableHead>In reply to</TableHead>
                                <TableHead>Date</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {comments.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        No comments here.
                                    </TableCell>
                                </TableRow>
                            )}
                            {comments.data.map((comment) => (
                                <TableRow key={comment.id}>
                                    <TableCell className="pl-3 align-top">
                                        <Checkbox
                                            aria-label={`Select comment by ${comment.author_name}`}
                                            checked={selected.includes(
                                                comment.id,
                                            )}
                                            onCheckedChange={(checked) =>
                                                toggle(
                                                    comment.id,
                                                    checked === true,
                                                )
                                            }
                                        />
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="font-medium">
                                            {comment.author_name}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {comment.author_email}
                                        </div>
                                        <div className="mt-1">
                                            <CommentStatusBadge
                                                status={comment.status}
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="max-w-md align-top whitespace-normal">
                                        <p className="text-sm">
                                            {comment.excerpt}
                                        </p>
                                        <div className="mt-1 flex flex-wrap gap-1">
                                            {actions
                                                .filter(
                                                    (action) =>
                                                        action !== 'delete',
                                                )
                                                .map((action) => (
                                                    <Button
                                                        key={action}
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            run(action, [
                                                                comment.id,
                                                            ])
                                                        }
                                                    >
                                                        {ACTION_LABELS[action]}
                                                    </Button>
                                                ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        {comment.entry?.url ? (
                                            <a
                                                href={comment.entry.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="hover:underline"
                                            >
                                                {comment.entry.title}
                                            </a>
                                        ) : (
                                            comment.entry?.title
                                        )}
                                    </TableCell>
                                    <TableCell className="align-top text-muted-foreground">
                                        {formatDate(comment.created_at)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <Pagination page={comments} />
            </div>
        </>
    );
}

CommentsIndex.layout = () => ({
    breadcrumbs: [{ title: 'Comments', href: index() }],
});
