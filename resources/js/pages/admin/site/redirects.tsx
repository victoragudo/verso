import { Head, router, useForm } from '@inertiajs/react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/components/verso/content/pagination';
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

    return (
        <>
            <Head title="Redirects" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-xl font-semibold">Redirects</h1>
                    <p className="text-sm text-muted-foreground">
                        Send visitors of old links to the right page.{' '}
                        <span className="tabular-nums">
                            {totalHits.toLocaleString()}
                        </span>{' '}
                        hits so far.
                    </p>
                </div>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <Card className="w-full lg:w-80">
                        <CardHeader>
                            <CardTitle>Add redirect</CardTitle>
                            <CardDescription>
                                Saving an existing path replaces its target.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="grid gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="from_path">From path</Label>
                                    <Input
                                        id="from_path"
                                        value={data.from_path}
                                        onChange={(event) =>
                                            setData(
                                                'from_path',
                                                event.target.value,
                                            )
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
                                            setData(
                                                'to_path',
                                                event.target.value,
                                            )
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
                                        <SelectTrigger id="status_code">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statusCodes.map((code) => (
                                                <SelectItem
                                                    key={code}
                                                    value={String(code)}
                                                >
                                                    {STATUS_LABELS[code] ??
                                                        code}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.status_code} />
                                </div>
                                <Button type="submit" disabled={processing}>
                                    Add redirect
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                        <div className="flex flex-wrap justify-end gap-2">
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    reload({ search });
                                }}
                                className="flex gap-2"
                            >
                                <Input
                                    type="search"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search paths"
                                    aria-label="Search"
                                    className="w-56"
                                />
                                <Button
                                    type="submit"
                                    variant="outline"
                                    size="icon"
                                >
                                    <Search />
                                    <span className="sr-only">Search</span>
                                </Button>
                            </form>
                            <Select
                                value={filters.sort}
                                onValueChange={(value) =>
                                    reload({ sort: value as Sort })
                                }
                            >
                                <SelectTrigger
                                    className="w-40"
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

                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-3">
                                            From
                                        </TableHead>
                                        <TableHead>To</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead className="text-right">
                                            Hits
                                        </TableHead>
                                        <TableHead className="text-right">
                                            <span className="sr-only">
                                                Actions
                                            </span>
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {redirects.data.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="py-10 text-center text-muted-foreground"
                                            >
                                                No redirects yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {redirects.data.map((redirect) => (
                                        <TableRow key={redirect.id}>
                                            <TableCell className="max-w-56 truncate pl-3 font-mono text-xs">
                                                {redirect.from_path}
                                            </TableCell>
                                            <TableCell className="max-w-72 truncate font-mono text-xs">
                                                <ArrowRight className="mr-1 inline size-3 text-muted-foreground" />
                                                {redirect.to_path}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground tabular-nums">
                                                {redirect.status_code}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {redirect.hits.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive"
                                                    onClick={() =>
                                                        remove(redirect)
                                                    }
                                                    aria-label={`Delete the redirect from ${redirect.from_path}`}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <Pagination page={redirects} />
                    </div>
                </div>
            </div>
        </>
    );
}

RedirectsIndex.layout = {
    breadcrumbs: [{ title: 'Redirects', href: index() }],
};
