import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    DataTable,
    EmptyState,
    PageHeader,
    SectionCard,
} from '@/components/verso/ui';
import type { DataTableColumn } from '@/components/verso/ui';

type PlanRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    level: number;
    members: number;
};

type Props = {
    plans: PlanRow[];
    settings: { join_url: string; teaser_message: string };
    urls: { store: string; plan: string; settings: string; members: string };
};

type PlanForm = {
    name: string;
    slug: string;
    description: string;
    level: string;
};

const EMPTY_PLAN: PlanForm = {
    name: '',
    slug: '',
    description: '',
    level: '1',
};

// Membership plans with access levels, and the teaser shown to visitors.
export default function PlansIndex({ plans, settings, urls }: Props) {
    const [editing, setEditing] = useState<PlanRow | null>(null);
    const form = useForm<PlanForm>(EMPTY_PLAN);
    const teaser = useForm(settings);
    const planUrl = (id: number) => urls.plan.replace('__ID__', String(id));

    form.transform((values) => ({ ...values, level: Number(values.level) }));

    const edit = (plan: PlanRow) => {
        setEditing(plan);
        form.setData({
            name: plan.name,
            slug: plan.slug,
            description: plan.description ?? '',
            level: String(plan.level),
        });
    };

    const reset = () => {
        setEditing(null);
        form.setData(EMPTY_PLAN);
        form.clearErrors();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: reset };

        if (editing) {
            form.put(planUrl(editing.id), options);
        } else {
            form.post(urls.store, options);
        }
    };

    const remove = (plan: PlanRow) => {
        if (window.confirm(`Delete the ${plan.name} plan?`)) {
            router.delete(planUrl(plan.id), { preserveScroll: true });
        }
    };

    const columns: DataTableColumn<PlanRow>[] = [
        {
            key: 'name',
            header: 'Plan',
            primary: true,
            cell: (plan) => (
                <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">
                        {plan.name}
                    </div>
                    {plan.description && (
                        <div className="truncate text-xs text-muted-foreground">
                            {plan.description}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'level',
            header: 'Level',
            className: 'tabular-nums',
            cell: (plan) => plan.level,
        },
        {
            key: 'members',
            header: 'Active members',
            className: 'tabular-nums md:text-right',
            cell: (plan) => plan.members.toLocaleString(),
        },
    ];

    return (
        <>
            <Head title="Membership plans" />
            <PageHeader
                icon="memberships"
                title="Membership plans"
                description="A plan with a higher level opens everything that lower levels open."
                actions={
                    <Button asChild variant="outline">
                        <Link href={urls.members}>Members</Link>
                    </Button>
                }
            />

            <div className="grid items-start gap-4 @3xl/page:grid-cols-[clamp(20rem,22cqi,28rem)_minmax(0,1fr)]">
                <div className="grid gap-4">
                    <SectionCard
                        title={editing ? `Edit ${editing.name}` : 'New plan'}
                    >
                        <form onSubmit={submit} className="grid gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData('name', event.target.value)
                                    }
                                    placeholder="Supporter"
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    value={form.data.slug}
                                    onChange={(event) =>
                                        form.setData('slug', event.target.value)
                                    }
                                    placeholder="Made from the name"
                                />
                                <InputError message={form.errors.slug} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="level">Access level</Label>
                                <Input
                                    id="level"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    className="tabular-nums"
                                    value={form.data.level}
                                    onChange={(event) =>
                                        form.setData(
                                            'level',
                                            event.target.value,
                                        )
                                    }
                                    required
                                />
                                <InputError message={form.errors.level} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    rows={3}
                                    value={form.data.description}
                                    onChange={(event) =>
                                        form.setData(
                                            'description',
                                            event.target.value,
                                        )
                                    }
                                />
                                <InputError message={form.errors.description} />
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-10 flex-1 md:min-h-9"
                                >
                                    {editing ? 'Save plan' : 'Add plan'}
                                </Button>
                                {editing && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={reset}
                                    >
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </form>
                    </SectionCard>

                    <SectionCard
                        title="Teaser"
                        description="Shown to visitors in place of members only content."
                    >
                        <form
                            className="grid gap-4"
                            onSubmit={(event) => {
                                event.preventDefault();
                                teaser.put(urls.settings, {
                                    preserveScroll: true,
                                });
                            }}
                        >
                            <div className="grid gap-2">
                                <Label htmlFor="teaser_message">Message</Label>
                                <Textarea
                                    id="teaser_message"
                                    rows={3}
                                    value={teaser.data.teaser_message}
                                    onChange={(event) =>
                                        teaser.setData(
                                            'teaser_message',
                                            event.target.value,
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={teaser.errors.teaser_message}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="join_url">Join link</Label>
                                <Input
                                    id="join_url"
                                    value={teaser.data.join_url}
                                    onChange={(event) =>
                                        teaser.setData(
                                            'join_url',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="/join or https://"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Empty hides the “Become a member” button.
                                </p>
                                <InputError message={teaser.errors.join_url} />
                            </div>
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={teaser.processing}
                            >
                                Save teaser
                            </Button>
                        </form>
                    </SectionCard>
                </div>

                <DataTable
                    rows={plans}
                    columns={columns}
                    rowKey={(plan) => plan.id}
                    caption="Membership plans"
                    rowLabel={(plan) => plan.name}
                    rowActions={(plan) => [
                        { label: 'Edit', onSelect: () => edit(plan) },
                        {
                            label: 'Delete',
                            destructive: true,
                            onSelect: () => remove(plan),
                        },
                    ]}
                    empty={
                        <EmptyState
                            icon="memberships"
                            title="No plans yet."
                            description="Add a plan with the form, like Reader at level 1 and Patron at level 5."
                        />
                    }
                />
            </div>
        </>
    );
}

PlansIndex.layout = {
    breadcrumbs: [
        { title: 'Membership plans', href: '/admin/plugins/memberships/plans' },
    ],
};
