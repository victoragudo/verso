import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    DataTable,
    EmptyState,
    PageHeader,
    SectionCard,
    SiteDate,
    StatCard,
} from '@/components/verso/ui';
import type { DataTableColumn } from '@/components/verso/ui';
import { QueueNotice } from '@/components/verso/newsletter/queue-notice';
import type { QueueNoticeData } from '@/components/verso/newsletter/queue-notice';

type Stats = {
    recipients: number;
    sent: number;
    failed: number;
    queued: number;
    opens: number;
    clicks: number;
};

type LinkRow = { id: number; url: string; clicks: number };

type Props = {
    queueNotice?: QueueNoticeData | null;
    campaign: {
        id: number;
        subject: string;
        status: 'draft' | 'sending' | 'sent';
        list: string | null;
        track_opens: boolean;
        track_clicks: boolean;
        started_at: string | null;
        sent_at: string | null;
    };
    stats: Stats;
    links: LinkRow[];
    urls: { index: string; edit: string };
};

// A share of the sent emails, like "42%".
function rate(part: number, total: number): string {
    return total === 0 ? '0%' : `${Math.round((part / total) * 100)}%`;
}

// Delivery, open and click numbers of one campaign.
export default function CampaignStats({
    campaign,
    stats,
    links,
    urls,
    queueNotice = null,
}: Props) {
    const columns: DataTableColumn<LinkRow>[] = [
        {
            key: 'url',
            header: 'Link',
            primary: true,
            className: 'max-w-0 w-full',
            cell: (link) => (
                <span className="block truncate font-mono text-xs">
                    {link.url}
                </span>
            ),
        },
        {
            key: 'clicks',
            header: 'Clicks',
            className: 'tabular-nums md:text-right',
            cell: (link) => link.clicks.toLocaleString(),
        },
    ];

    return (
        <>
            <Head title={campaign.subject} />
            <PageHeader
                icon="newsletter"
                title={campaign.subject}
                description={
                    <>
                        Sent to {campaign.list ?? 'all subscribers'}
                        {campaign.sent_at ? (
                            <>
                                {' '}
                                on <SiteDate iso={campaign.sent_at} />
                            </>
                        ) : (
                            ', still sending in batches'
                        )}
                        .
                    </>
                }
                actions={
                    <Button asChild variant="outline">
                        <Link href={urls.index}>All campaigns</Link>
                    </Button>
                }
            />
            <QueueNotice notice={queueNotice} />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Recipients"
                    value={stats.recipients.toLocaleString()}
                    icon="users"
                />
                <StatCard
                    label="Delivered"
                    value={stats.sent.toLocaleString()}
                    hint={`${stats.queued.toLocaleString()} waiting, ${stats.failed.toLocaleString()} failed`}
                    icon="newsletter"
                />
                <StatCard
                    label="Opens"
                    value={
                        campaign.track_opens
                            ? rate(stats.opens, stats.sent)
                            : 'Off'
                    }
                    hint={
                        campaign.track_opens
                            ? `${stats.opens.toLocaleString()} people`
                            : 'Open tracking was off'
                    }
                    icon="dashboard"
                />
                <StatCard
                    label="Clicks"
                    value={
                        campaign.track_clicks
                            ? rate(stats.clicks, stats.sent)
                            : 'Off'
                    }
                    hint={
                        campaign.track_clicks
                            ? `${stats.clicks.toLocaleString()} people`
                            : 'Click tracking was off'
                    }
                    icon="redirects"
                />
            </div>

            {campaign.track_clicks && (
                <SectionCard
                    title="Links"
                    className="mt-4"
                    contentClassName="p-0 sm:p-0"
                >
                    <DataTable
                        rows={links}
                        columns={columns}
                        rowKey={(link) => link.id}
                        caption="Clicks per link"
                        empty={
                            <EmptyState
                                icon="redirects"
                                title="This campaign has no links."
                            />
                        }
                    />
                </SectionCard>
            )}
        </>
    );
}

CampaignStats.layout = {
    breadcrumbs: [
        { title: 'Newsletter', href: '/admin/plugins/newsletter/campaigns' },
    ],
};
