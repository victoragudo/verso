import { Head, Link, router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STATUS_TONES, statusLabel } from '@/components/verso/forms/status';
import type {
    SubmissionRow,
    SubmissionStatus,
} from '@/components/verso/forms/types';
import {
    PageHeader,
    SectionCard,
    SiteDate,
    StatusBadge,
} from '@/components/verso/ui';

type Answer = {
    name: string;
    label: string;
    type: string;
    value: string;
    file: { name: string; size: number; url: string } | null;
};

type Props = {
    submission: SubmissionRow & {
        fields: Answer[];
        page_url: string | null;
        spam_reason: string | null;
        user_agent: string | null;
    };
    urls: { index: string; status: string; destroy: string; erase: string };
};

const MOVES: { status: SubmissionStatus; label: string }[] = [
    { status: 'new', label: 'Mark as new' },
    { status: 'archived', label: 'Archive' },
    { status: 'spam', label: 'Spam' },
];

const SPAM_REASONS: Record<string, string> = {
    honeypot: 'A hidden field only bots fill in was filled in.',
    too_fast: 'The form was sent faster than a person can type.',
    missing_timer: 'The form was sent without its time check.',
    links: 'The message has many links.',
    blocked_word: 'The message has a blocked word.',
};

const KILOBYTE = 1024;

function fileSize(bytes: number): string {
    return bytes >= KILOBYTE * KILOBYTE
        ? `${(bytes / KILOBYTE / KILOBYTE).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / KILOBYTE))} KB`;
}

// One message: every answer, its status and the actions on it.
export default function SubmissionShow({ submission, urls }: Props) {
    const sender = submission.name || submission.email || 'Someone';
    const visible = submission.fields.filter(
        (field) => field.type !== 'hidden',
    );
    const hidden = submission.fields.filter((field) => field.type === 'hidden');

    const move = (status: SubmissionStatus) =>
        router.put(urls.status, { status }, { preserveScroll: true });

    const remove = () => {
        if (window.confirm(`Delete this message from ${sender}?`)) {
            router.delete(urls.destroy);
        }
    };

    return (
        <>
            <Head title={`Message from ${sender}`} />
            <PageHeader
                icon="forms"
                title={`Message from ${sender}`}
                description={submission.form.title}
                actions={
                    <>
                        {submission.email && (
                            <Button asChild>
                                <a href={`mailto:${submission.email}`}>
                                    Reply by email
                                </a>
                            </Button>
                        )}
                        <Button asChild variant="outline">
                            <Link href={urls.index}>Back to inbox</Link>
                        </Button>
                    </>
                }
            />
            <div className="grid gap-6 form-width @3xl/page:grid-cols-[minmax(0,1fr)_clamp(20rem,24cqi,30rem)]">
                <SectionCard title="Answers">
                    <dl className="grid gap-4">
                        {visible.map((field) => (
                            <div key={field.name} className="grid gap-1">
                                <dt className="text-sm font-medium text-muted-foreground">
                                    {field.label}
                                </dt>
                                <dd className="text-sm [overflow-wrap:anywhere] whitespace-pre-wrap text-foreground">
                                    {field.file ? (
                                        <a
                                            href={field.file.url}
                                            className="inline-flex items-center gap-1.5 text-info-text underline-offset-4 hover:underline"
                                        >
                                            <Download className="size-4" />
                                            {field.file.name} (
                                            {fileSize(field.file.size)})
                                        </a>
                                    ) : (
                                        field.value || (
                                            <span className="text-muted-foreground">
                                                No answer
                                            </span>
                                        )
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </SectionCard>

                <div className="grid content-start gap-4">
                    <SectionCard title="Status">
                        <div className="grid gap-3">
                            <div>
                                <StatusBadge
                                    tone={STATUS_TONES[submission.status]}
                                >
                                    {statusLabel(submission.status)}
                                </StatusBadge>
                            </div>
                            {submission.status === 'spam' &&
                                submission.spam_reason && (
                                    <p className="text-sm text-muted-foreground">
                                        {SPAM_REASONS[submission.spam_reason] ??
                                            submission.spam_reason}
                                    </p>
                                )}
                            <div className="flex flex-wrap gap-2">
                                {MOVES.filter(
                                    (item) => item.status !== submission.status,
                                ).map((item) => (
                                    <Button
                                        key={item.status}
                                        size="sm"
                                        variant="outline"
                                        onClick={() => move(item.status)}
                                    >
                                        {item.label}
                                    </Button>
                                ))}
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-danger-text"
                                    onClick={remove}
                                >
                                    Delete
                                </Button>
                            </div>
                        </div>
                    </SectionCard>
                    <SectionCard title="Details">
                        <dl className="grid gap-3 text-sm">
                            <div className="grid gap-0.5">
                                <dt className="text-muted-foreground">Sent</dt>
                                <dd>
                                    <SiteDate iso={submission.created_at} />
                                </dd>
                            </div>
                            {submission.page_url && (
                                <div className="grid gap-0.5">
                                    <dt className="text-muted-foreground">
                                        Page
                                    </dt>
                                    <dd className="break-all">
                                        <a
                                            href={submission.page_url}
                                            className="underline-offset-4 hover:underline"
                                        >
                                            {submission.page_url}
                                        </a>
                                    </dd>
                                </div>
                            )}
                            {hidden.map((field) => (
                                <div key={field.name} className="grid gap-0.5">
                                    <dt className="text-muted-foreground">
                                        {field.label}
                                    </dt>
                                    <dd>{field.value}</dd>
                                </div>
                            ))}
                            {submission.user_agent && (
                                <div className="grid gap-0.5">
                                    <dt className="text-muted-foreground">
                                        Browser
                                    </dt>
                                    <dd className="text-xs break-words text-muted-foreground">
                                        {submission.user_agent}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}

SubmissionShow.layout = {
    breadcrumbs: [
        { title: 'Forms', href: '/admin/forms' },
        { title: 'Inbox', href: '/admin/forms/submissions' },
    ],
};
