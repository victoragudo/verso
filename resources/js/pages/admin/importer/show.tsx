import { Head, Link, usePoll } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    ImportProgress,
    ImportStatusBadge,
} from '@/components/verso/importer/import-status-badge';
import { formatDate } from '@/lib/dates';
import { index, show } from '@/routes/admin/import';
import type { ImportDetail } from '@/types';

type Props = {
    import: ImportDetail;
    pollInterval: number;
};

const KIND_LABELS: Record<string, string> = {
    authors: 'Authors',
    terms: 'Categories and tags',
    media: 'Images and files',
    entries: 'Posts and pages',
    comments: 'Comments',
    redirects: 'Redirects',
};

// Follows one import run: progress while it runs, then the report.
export default function ImportShow({ import: run, pollInterval }: Props) {
    const finished = run.status === 'completed' || run.status === 'failed';
    const { stop } = usePoll(pollInterval, { only: ['import'] });

    useEffect(() => {
        if (finished) {
            stop();
        }
    }, [finished, stop]);

    return (
        <>
            <Head title={`Import ${run.original_name}`} />
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className="truncate text-xl font-semibold">
                            {run.original_name}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Uploaded {formatDate(run.created_at)}
                            {run.user ? ` by ${run.user}` : ''}
                        </p>
                    </div>
                    <Button variant="outline" asChild className="min-h-10">
                        <Link href={index.url()}>
                            <ArrowLeft />
                            All imports
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-4">
                        <CardTitle>Status</CardTitle>
                        <ImportStatusBadge
                            status={run.status}
                            label={run.status_label}
                        />
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <ImportProgress
                            percent={run.status === 'pending' ? 0 : run.percent}
                        />
                        <p className="text-sm text-muted-foreground tabular-nums">
                            {statusLine(run)}
                        </p>
                        {run.error && (
                            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                                {run.error}
                            </p>
                        )}
                    </CardContent>
                </Card>

                {run.report && <ReportCard run={run} />}
            </div>
        </>
    );
}

function statusLine(run: ImportDetail): string {
    switch (run.status) {
        case 'pending':
            return 'Waiting for the queue to start the import.';
        case 'running':
            return run.total
                ? `${run.processed} of ${run.total} items done.`
                : 'Reading the file.';
        case 'completed':
            return `Finished ${formatDate(run.finished_at)}${run.duration !== null ? ` in ${run.duration} s` : ''}.`;
        case 'failed':
            return `Stopped ${formatDate(run.finished_at)}.`;
    }
}

function ReportCard({ run }: { run: ImportDetail }) {
    const report = run.report;

    if (!report) {
        return null;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Report</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>What</TableHead>
                                <TableHead className="text-right">
                                    Created
                                </TableHead>
                                <TableHead className="text-right">
                                    Updated
                                </TableHead>
                                <TableHead className="text-right">
                                    Skipped
                                </TableHead>
                                <TableHead className="text-right">
                                    Failed
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(report.rows ?? []).map((row) => (
                                <TableRow key={row.kind}>
                                    <TableCell>
                                        {KIND_LABELS[row.kind] ?? row.kind}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {row.created}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {row.updated}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {row.skipped}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {row.failed > 0 ? (
                                            <span className="text-red-700">
                                                {row.failed}
                                            </span>
                                        ) : (
                                            row.failed
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {(report.messages ?? []).length > 0 && (
                    <div className="flex flex-col gap-2">
                        <h2 className="text-sm font-medium">Warnings</h2>
                        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                            {report.messages.map((message, position) => (
                                <li
                                    key={position}
                                    className="rounded-md bg-amber-50 px-3 py-2 text-amber-700"
                                >
                                    {message}
                                </li>
                            ))}
                        </ul>
                        {report.dropped_messages > 0 && (
                            <p className="text-xs text-muted-foreground">
                                {report.dropped_messages} more warnings were not
                                shown.
                            </p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

ImportShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Import', href: index() },
        { title: props.import.original_name, href: show(props.import.id) },
    ],
});
