import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    CopyShortcode,
    DataTable,
    EmptyState,
    PageHeader,
    SiteDate,
    StatusBadge,
} from '@/components/verso/ui';
import type { DataTableColumn } from '@/components/verso/ui';

type FormRow = {
    id: number;
    title: string;
    slug: string;
    shortcode: string;
    fields_count: number;
    submissions_count: number;
    new_count: number;
    updated_at: string | null;
    edit_url: string;
    destroy_url: string;
    submissions_url: string;
};

type Props = {
    forms: FormRow[];
    urls: {
        index: string;
        create: string;
        inbox: string;
        settings: string | null;
    };
};

// The list of forms with their message counts.
export default function FormsIndex({ forms, urls }: Props) {
    const columns: DataTableColumn<FormRow>[] = [
        {
            key: 'title',
            header: 'Form',
            primary: true,
            className: 'max-w-0 w-1/2',
            cell: (row) => (
                <div className="min-w-0">
                    <Link
                        href={row.edit_url}
                        className="block truncate font-medium text-foreground hover:underline"
                    >
                        {row.title}
                    </Link>
                    <div className="truncate font-mono text-xs text-muted-foreground">
                        {row.slug}
                    </div>
                </div>
            ),
        },
        {
            key: 'shortcode',
            header: 'Shortcode',
            hideOnMobile: true,
            className: 'w-64',
            cell: (row) => (
                <CopyShortcode
                    value={row.shortcode}
                    label={`Copy the shortcode of ${row.title}`}
                    compact
                />
            ),
        },
        {
            key: 'fields',
            header: 'Fields',
            hideOnMobile: true,
            className: 'tabular-nums text-muted-foreground',
            cell: (row) => row.fields_count,
        },
        {
            key: 'messages',
            header: 'Messages',
            cell: (row) => (
                <span className="flex items-center gap-2 tabular-nums">
                    <Link
                        href={row.submissions_url}
                        className="hover:underline"
                    >
                        {row.submissions_count}
                    </Link>
                    {row.new_count > 0 && (
                        <StatusBadge tone="info">
                            {row.new_count} new
                        </StatusBadge>
                    )}
                </span>
            ),
        },
        {
            key: 'updated',
            header: 'Changed',
            hideOnMobile: true,
            className: 'text-muted-foreground',
            cell: (row) => <SiteDate iso={row.updated_at} dayOnly />,
        },
    ];

    return (
        <>
            <Head title="Forms" />
            <PageHeader
                icon="forms"
                title="Forms"
                description="Contact forms and other forms for your pages. Messages arrive in the inbox."
                actions={
                    <>
                        {urls.settings && (
                            <Button asChild variant="outline">
                                <Link href={urls.settings}>Settings</Link>
                            </Button>
                        )}
                        <Button asChild variant="outline">
                            <Link href={urls.inbox}>Inbox</Link>
                        </Button>
                        <Button asChild>
                            <Link href={urls.create}>
                                <Plus className="size-4" />
                                New form
                            </Link>
                        </Button>
                    </>
                }
            />
            <DataTable
                rows={forms}
                columns={columns}
                rowKey={(row) => row.id}
                caption="Forms"
                rowLabel={(row) => row.title}
                rowActions={(row) => [
                    { label: 'Edit', href: row.edit_url },
                    { label: 'Messages', href: row.submissions_url },
                    {
                        label: 'Delete',
                        destructive: true,
                        onSelect: () => {
                            if (
                                window.confirm(
                                    `Delete ${row.title}? Its messages and uploaded files are deleted too.`,
                                )
                            ) {
                                router.delete(row.destroy_url, {
                                    preserveScroll: true,
                                });
                            }
                        },
                    },
                ]}
                empty={
                    <EmptyState
                        icon="forms"
                        title="No forms yet."
                        description="Build a contact form, then add the Form block to a page."
                        action={
                            <Button asChild>
                                <Link href={urls.create}>New form</Link>
                            </Button>
                        }
                    />
                }
            />
        </>
    );
}

FormsIndex.layout = {
    breadcrumbs: [{ title: 'Forms', href: '/admin/forms' }],
};
