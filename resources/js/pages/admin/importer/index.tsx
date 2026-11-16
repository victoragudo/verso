import { Head, Link, useForm } from '@inertiajs/react';
import { Upload } from 'lucide-react';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { ImportStatusBadge } from '@/components/verso/importer/import-status-badge';
import { formatDate } from '@/lib/dates';
import { index, show, store } from '@/routes/admin/import';
import type { ImportSummary } from '@/types';

type Props = {
    imports: ImportSummary[];
    maxUploadKb: number;
};

// Upload a WordPress export file and see the latest import runs.
export default function ImportIndex({ imports, maxUploadKb }: Props) {
    const form = useForm<{ file: File | null }>({ file: null });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(store.url(), { forceFormData: true });
    };

    return (
        <>
            <Head title="Import" />
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4">
                <div>
                    <h1 className="text-xl font-semibold">Import</h1>
                    <p className="text-sm text-muted-foreground">
                        Move posts, pages, categories, tags, authors, images and
                        comments from WordPress.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>WordPress</CardTitle>
                        <CardDescription>
                            In WordPress, open Tools &gt; Export, choose All
                            content and download the file. Then upload it here.
                            Running the same file again updates what was
                            imported before, it does not copy it.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={submit}
                            className="flex flex-col gap-4 sm:flex-row sm:items-end"
                        >
                            <div className="grid flex-1 gap-2">
                                <Label htmlFor="file">Export file (.xml)</Label>
                                <Input
                                    id="file"
                                    type="file"
                                    accept=".xml,text/xml,application/xml"
                                    onChange={(event) =>
                                        form.setData(
                                            'file',
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Up to {Math.round(maxUploadKb / 1024)} MB.
                                </p>
                                <InputError message={form.errors.file} />
                            </div>
                            <Button
                                type="submit"
                                disabled={!form.data.file || form.processing}
                                className="min-h-10"
                            >
                                <Upload />
                                {form.processing
                                    ? `Uploading ${form.progress?.percentage ?? 0}%`
                                    : 'Start import'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Recent imports</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {imports.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No imports yet.
                            </p>
                        ) : (
                            <RecentImports imports={imports} />
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function RecentImports({ imports }: { imports: ImportSummary[] }) {
    return (
        <>
            <ul className="flex flex-col divide-y md:hidden">
                {imports.map((item) => (
                    <li key={item.id} className="flex flex-col gap-1 py-3">
                        <Link
                            href={show.url(item.id)}
                            className="truncate font-medium text-blue-600 hover:underline"
                        >
                            {item.original_name}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <ImportStatusBadge
                                status={item.status}
                                label={item.status_label}
                            />
                            <span>{formatDate(item.created_at)}</span>
                        </div>
                    </li>
                ))}
            </ul>
            <Table className="hidden md:table">
                <TableHeader>
                    <TableRow>
                        <TableHead>File</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Started by</TableHead>
                        <TableHead className="text-right">Items</TableHead>
                        <TableHead>Uploaded</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {imports.map((item) => (
                        <TableRow key={item.id}>
                            <TableCell className="max-w-64 truncate">
                                <Link
                                    href={show.url(item.id)}
                                    className="font-medium text-blue-600 hover:underline"
                                >
                                    {item.original_name}
                                </Link>
                            </TableCell>
                            <TableCell>
                                <ImportStatusBadge
                                    status={item.status}
                                    label={item.status_label}
                                />
                            </TableCell>
                            <TableCell>{item.user ?? 'Deleted user'}</TableCell>
                            <TableCell className="text-right tabular-nums">
                                {item.total === null
                                    ? item.processed
                                    : `${item.processed} / ${item.total}`}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                                {formatDate(item.created_at)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </>
    );
}

ImportIndex.layout = {
    breadcrumbs: [{ title: 'Import', href: index() }],
};
