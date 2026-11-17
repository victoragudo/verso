import { Head, router, useForm } from '@inertiajs/react';
import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Pagination } from '@/components/verso/content/pagination';
import {
    DataTable,
    EmptyState,
    PageHeader,
    SectionCard,
} from '@/components/verso/ui';
import type { DataTableColumn } from '@/components/verso/ui';
import { destroy, index, store } from '@/routes/admin/site/redirects';
import type { Paginated, RedirectRow } from '@/types';

type Sort = 'recent' | 'hits' | 'path';

type Props = {
    redirects: Paginated<RedirectRow>;
    filters: { search: string; sort: Sort };
    statusCodes: number[];
    defaultStatus: number;
    totalHits: number;
};

const SORT_LABELS: Record<Sort, string> = {
    recent: 'Newest first',
    hits: 'Most hits',
    path: 'Path A to Z',
};

const STATUS_LABELS: Record<number, string> = {
    301: '301 Permanent',
    302: '302 Temporary',
};

// Lists redirects with their hit counts, with a form to add one.
export default function RedirectsIndex({
    redirects,
    filters,
    statusCodes,
    defaultStatus,
    totalHits,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const form = useForm({
        from_path: '',
        to_path: '',
        status_code: String(defaultStatus),
    });
    const { data, setData, errors, processing } = form;

    form.transform((values) => ({
        ...values,
        status_code: Number(values.status_code),
    }));

    const reload = (query: { search?: string; sort?: Sort }) =>
        router.get(
            index.url({ query: { ...filters, ...query } }),
            {},
            { preserveState: true },
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => form.reset('from_path', 'to_path'),
        });
    };

    const remove = (redirect: RedirectRow) => {
        if (window.confirm(`Delete the redirect from ${redirect.from_path}?`)) {
            router.delete(destroy.url(redirect.id), { preserveScroll: true });
        }
    };

    const columns: DataTableColumn<RedirectRow>[] = [
        {
            key: 'from',
            header: 'From',
            primary: true,
            className: 'max-w-0 w-1/2',
            cell: (redirect) => (
                <span className="block truncate font-mono text-xs text-foreground">
                    {redirect.from_path}
                </span>
            ),
        },
        {
            key: 'to',
            header: 'To',
            className: 'max-w-0 w-1/2',
            cell: (redirect) => (
                <span className="flex min-w-0 items-center gap-1 font-mono text-xs">
                    <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
                    <span className="truncate">{redirect.to_path}</span>
                </span>
            ),
        },
        {
            key: 'type',
            header: 'Type',
            className: 'whitespace-nowrap text-muted-foreground',
            cell: (redirect) => redirect.status_code,
        },
        {
            key: 'hits',
            header: 'Hits',
            className: 'whitespace-nowrap md:text-right',
            cell: (redirect) => redirect.hits.toLocaleString(),
        },
    ];

    return (
        <>
            <Head title="Redirects" />
            <PageHeader
                icon="redirects"
                title="Redirects"
                description={
                    <>
                        Send visitors of old links to the right page.{' '}
                        <span className="tabular-nums">
                            {totalHits.toLocaleString()}
                        </span>{' '}
                        hits so far.
                    </>
                }
            />

            <div className="grid items-start gap-4 @3xl/page:grid-cols-[clamp(20rem,22cqi,28rem)_minmax(0,1fr)]">
                <SectionCard
                    title="Add redirect"
                    description="Saving an existing path replaces its target."
                >
                    <form onSubmit={submit} className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="from_path">From path</Label>
                            <Input
                                id="from_path"
                                value={data.from_path}
                                onChange={(event) =>
                                    setData('from_path', event.target.value)
                                }
                                placeholder="/old-post"
                                required
                            />
                            <InputError message={errors.from_path} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="to_path">To</Label>
                            <Input
                                id="to_path"
                                value={data.to_path}
                                onChange={(event) =>
                                    setData('to_path', event.target.value)
                                }
                                placeholder="/blog/new-post or https://"
                                required
                            />
                            <InputError message={errors.to_path} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status_code">Type</Label>
                            <Select
                                value={data.status_code}
                                onValueChange={(value) =>
                                    setData('status_code', value)
                                }
                            >
                                <SelectTrigger
                                    id="status_code"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {statusCodes.map((code) => (
                                        <SelectItem
                                            key={code}
                                            value={String(code)}
                                        >
                                            {STATUS_LABELS[code] ?? code}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.status_code} />
                        </div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-10 md:min-h-9"
                        >
                            Add redirect
                        </Button>
                    </form>
                </SectionCard>

                <div className="flex min-w-0 flex-col gap-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                reload({ search });
                            }}
                            role="search"
                            className="relative w-full sm:w-64"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search paths"
                                aria-label="Search paths"
                                className="pl-9"
                            />
                        </form>
                        <Select
                            value={filters.sort}
                            onValueChange={(value) =>
                                reload({ sort: value as Sort })
                            }
                        >
                            <SelectTrigger
                                className="w-full sm:w-40"
                                aria-label="Sort"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.keys(SORT_LABELS) as Sort[]).map(
                                    (sort) => (
                                        <SelectItem key={sort} value={sort}>
                                            {SORT_LABELS[sort]}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <DataTable
                        rows={redirects.data}
                        columns={columns}
                        rowKey={(redirect) => redirect.id}
                        caption="Redirects"
                        rowLabel={(redirect) => redirect.from_path}
                        rowActions={(redirect) => [
                            {
                                label: 'Delete',
                                destructive: true,
                                onSelect: () => remove(redirect),
                            },
                        ]}
                        empty={
                            <EmptyState
                                icon="redirects"
                                title={
                                    filters.search
                                        ? `No redirects match “${filters.search}”.`
                                        : 'No redirects yet.'
                                }
                                description={
                                    filters.search
                                        ? undefined
                                        : 'Add one with the form to send an old link to a new page.'
                                }
                            />
                        }
                    />
                    <Pagination page={redirects} />
                </div>
            </div>
        </>
    );
}

RedirectsIndex.layout = {
    breadcrumbs: [{ title: 'Redirects', href: index() }],
};
