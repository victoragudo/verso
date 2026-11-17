import { Head, Link, router, useForm } from '@inertiajs/react';
import { Download, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/verso/content/pagination';
import { STATUS_TONES, statusLabel } from '@/components/verso/forms/status';
import type {
    SubmissionRow,
    SubmissionStatus,
} from '@/components/verso/forms/types';
import {
    chooserColumns,
    ColumnChooser,
    DataTable,
    DatePicker,
    EmptyState,
    FilterTabs,
    ListCell,
    PageHeader,
    SearchableSelect,
    SiteDate,
    StatusBadge,
    useListView,
} from '@/components/verso/ui';
import type { DataTableColumn, ListViewState } from '@/components/verso/ui';
import type { Paginated } from '@/types';

type Tab = 'inbox' | SubmissionStatus;

type Props = {
    submissions: Paginated<SubmissionRow>;
    filters: {
        status: Tab;
        search: string;
        form: number | null;
        since: string;
    };
    counts: Record<Tab, number>;
    forms: { value: string; label: string }[];
    urls: {
        index: string;
        forms: string;
        bulk: string;
        erase: string;
        export: string | null;
    };
    listView: ListViewState;
};

const ALL_FORMS = 'all';

const TABS: { key: Tab; label: string }[] = [
    { key: 'inbox', label: 'Inbox' },
    { key: 'new', label: 'New' },
    { key: 'read', label: 'Read' },
    { key: 'archived', label: 'Archived' },
    { key: 'spam', label: 'Spam' },
];

const BULK_ACTIONS: { action: SubmissionStatus | 'delete'; label: string }[] = [
    { action: 'read', label: 'Mark read' },
    { action: 'archived', label: 'Archive' },
    { action: 'spam', label: 'Spam' },
    { action: 'new', label: 'Not spam' },
    { action: 'delete', label: 'Delete' },
];

// The messages people sent with the forms: filters, bulk actions, export and privacy requests.
export default function SubmissionsIndex({
    submissions,
    filters,
    counts,
    forms,
    urls,
    listView,
}: Props) {
    const view = useListView(listView);
    const [search, setSearch] = useState(filters.search);
    const [selected, setSelected] = useState<number[]>([]);
    const [eraseOpen, setEraseOpen] = useState(false);
    const erase = useForm({ email: '' });

    const query = (changes: Record<string, string | number | null>) => {
        const params = new URLSearchParams();
        const merged = {
            status: filters.status === 'inbox' ? null : filters.status,
            search: filters.search || null,
            form: filters.form,
            since: filters.since || null,
            ...changes,
        };

        Object.entries(merged).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== 'inbox') {
                params.set(key, String(value));
            }
        });

        const text = params.toString();

        return text ? `${urls.index}?${text}` : urls.index;
    };

    const visit = (changes: Record<string, string | number | null>) =>
        router.get(query(changes), {}, { preserveState: true });

    const runBulk = (action: SubmissionStatus | 'delete') => {
        if (
            action === 'delete' &&
            !window.confirm(
                `Delete ${selected.length} messages and their files?`,
            )
        ) {
            return;
        }

        router.post(
            urls.bulk,
            { ids: selected, action },
            { preserveScroll: true, onSuccess: () => setSelected([]) },
        );
    };

    const submitErase = (event: FormEvent) => {
        event.preventDefault();
        erase.post(urls.erase, {
            onSuccess: () => {
                setEraseOpen(false);
                erase.reset();
            },
        });
    };

    const columns: DataTableColumn<SubmissionRow>[] = [
        {
            key: 'sender',
            header: 'From',
            primary: true,
            className: 'max-w-0 w-1/3',
            cell: (row) => (
                <Link href={row.url} className="block min-w-0">
                    <span
                        className={
                            row.status === 'new'
                                ? 'block truncate font-semibold text-foreground'
                                : 'block truncate font-medium text-foreground'
                        }
                    >
                        {row.name || row.email || 'No name'}
                    </span>
                    {row.name && row.email && (
                        <span className="block truncate text-xs text-muted-foreground">
                            {row.email}
                        </span>
                    )}
                </Link>
            ),
        },
        {
            key: 'preview',
            header: 'Message',
            className: 'max-w-0 w-1/2 text-muted-foreground',
            cell: (row) => (
                <span className="block truncate">
                    <span className="text-foreground">{row.form.title}</span>
                    {row.preview && ` · ${row.preview}`}
                </span>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            cell: (row) => (
                <StatusBadge tone={STATUS_TONES[row.status]}>
                    {statusLabel(row.status)}
                </StatusBadge>
            ),
        },
        {
            key: 'date',
            header: 'Sent',
            hideOnMobile: true,
            className: 'whitespace-nowrap text-muted-foreground',
            cell: (row) => <SiteDate iso={row.created_at} />,
        },
        {
            key: 'form',
            header: 'Form',
            label: 'Form',
            optional: true,
            defaultFrom: 'xl',
            className: 'whitespace-nowrap',
            cell: (row) => row.form.title,
        },
        {
            key: 'email',
            header: 'Email',
            label: 'Email',
            optional: true,
            defaultFrom: '2xl',
            className: 'whitespace-nowrap',
            cell: (row) => <ListCell kind="text" value={row.email} />,
        },
        {
            key: 'files',
            header: 'Files',
            label: 'Files',
            optional: true,
            defaultFrom: '2xl',
            className: 'text-right whitespace-nowrap',
            cell: (row) => <ListCell kind="number" value={row.files ?? 0} />,
        },
    ];

    return (
        <>
            <Head title="Form inbox" />
            <PageHeader
                icon="forms"
                title="Form inbox"
                description="Messages sent with your forms. Spam stays apart from the inbox."
                actions={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setEraseOpen(true)}
                        >
                            Privacy request
                        </Button>
                        {urls.export ? (
                            <Button asChild variant="outline">
                                <a href={urls.export}>
                                    <Download className="size-4" />
                                    Export CSV
                                </a>
                            </Button>
                        ) : null}
                        <Button asChild variant="outline">
                            <Link href={urls.forms}>Forms</Link>
                        </Button>
                        <ColumnChooser
                            columns={chooserColumns(columns)}
                            visible={view.columns}
                            onChange={view.setColumns}
                            density={view.density}
                            onDensityChange={view.setDensity}
                        />
                    </>
                }
            />

            <div className="flex min-w-0 flex-col gap-4">
                <FilterTabs
                    active={filters.status}
                    tabs={TABS.map((tab) => ({
                        ...tab,
                        href: query({
                            status: tab.key === 'inbox' ? null : tab.key,
                        }),
                        count: counts[tab.key],
                    }))}
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[14rem_12rem_minmax(0,40rem)]">
                    <div className="grid gap-1.5">
                        <Label htmlFor="filter-form">Form</Label>
                        <SearchableSelect
                            id="filter-form"
                            value={
                                filters.form ? String(filters.form) : ALL_FORMS
                            }
                            onValueChange={(value) =>
                                visit({
                                    form: value === ALL_FORMS ? null : value,
                                    page: null,
                                })
                            }
                            options={[
                                { value: ALL_FORMS, label: 'All forms' },
                                ...forms,
                            ]}
                            searchPlaceholder="Search forms"
                            className="w-full"
                        />
                    </div>
                    <div className="grid gap-1.5">
                        <Label htmlFor="filter-since">Sent since</Label>
                        <DatePicker
                            id="filter-since"
                            value={filters.since}
                            onChange={(value) =>
                                visit({
                                    since: value.slice(0, 10) || null,
                                    page: null,
                                })
                            }
                            placeholder="Any day"
                            className="w-full"
                        />
                    </div>
                    <form
                        role="search"
                        className="grid gap-1.5 sm:col-span-2 lg:col-span-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            visit({ search: search || null, page: null });
                        }}
                    >
                        <Label htmlFor="filter-search">Search</Label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="filter-search"
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Name, email or words in the message"
                                className="pl-9"
                            />
                        </div>
                    </form>
                </div>

                {selected.length > 0 && (
                    <div
                        className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2 shadow-xs"
                        role="region"
                        aria-label="Actions for the chosen messages"
                    >
                        <span className="mr-1 text-sm tabular-nums">
                            {selected.length} chosen
                        </span>
                        {BULK_ACTIONS.map((item) => (
                            <Button
                                key={item.action}
                                size="sm"
                                variant={
                                    item.action === 'delete'
                                        ? 'ghost'
                                        : 'outline'
                                }
                                className={
                                    item.action === 'delete'
                                        ? 'text-danger-text'
                                        : undefined
                                }
                                onClick={() => runBulk(item.action)}
                            >
                                {item.label}
                            </Button>
                        ))}
                    </div>
                )}

                <DataTable
                    rows={submissions.data}
                    columns={columns}
                    visibleColumns={view.columns}
                    density={view.density}
                    rowKey={(row) => row.id}
                    caption="Form messages"
                    rowLabel={(row) =>
                        row.name || row.email || `Message ${row.id}`
                    }
                    selection={{
                        selected,
                        onChange: setSelected,
                        label: (row) =>
                            `Choose the message from ${row.name || row.email || row.id}`,
                    }}
                    rowActions={(row) => [
                        { label: 'Open', href: row.url },
                        {
                            label: row.status === 'spam' ? 'Not spam' : 'Spam',
                            onSelect: () =>
                                router.post(
                                    urls.bulk,
                                    {
                                        ids: [row.id],
                                        action:
                                            row.status === 'spam'
                                                ? 'new'
                                                : 'spam',
                                    },
                                    { preserveScroll: true },
                                ),
                        },
                    ]}
                    empty={
                        <EmptyState
                            icon="forms"
                            title={
                                filters.search
                                    ? `No messages match “${filters.search}”.`
                                    : 'No messages here.'
                            }
                            description="Messages show up here when people send your forms."
                        />
                    }
                />
                <Pagination page={submissions} />
            </div>

            <Dialog open={eraseOpen} onOpenChange={setEraseOpen}>
                <DialogContent>
                    <form onSubmit={submitErase} className="grid gap-4">
                        <DialogHeader>
                            <DialogTitle>
                                Delete a person’s messages
                            </DialogTitle>
                            <DialogDescription>
                                For privacy requests: every message sent from
                                this email, with its files, is deleted for good.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-2">
                            <Label htmlFor="erase-email">Email</Label>
                            <Input
                                id="erase-email"
                                type="email"
                                required
                                autoComplete="off"
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck={false}
                                value={erase.data.email}
                                onChange={(event) =>
                                    erase.setData('email', event.target.value)
                                }
                                aria-invalid={Boolean(erase.errors.email)}
                            />
                            <InputError message={erase.errors.email} />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEraseOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={erase.processing}
                            >
                                Delete messages
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

SubmissionsIndex.layout = {
    breadcrumbs: [
        { title: 'Forms', href: '/admin/forms' },
        { title: 'Inbox', href: '/admin/forms/submissions' },
    ],
};
