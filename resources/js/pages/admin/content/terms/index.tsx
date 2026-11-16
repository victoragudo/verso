import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Pagination } from '@/components/verso/content/pagination';
import {
    DataTable,
    EmptyState,
    PageHeader,
    SectionCard,
} from '@/components/verso/ui';
import type { DataTableColumn, RowAction } from '@/components/verso/ui';
import { destroy, index, store, update } from '@/routes/admin/terms';
import type { Paginated, TaxonomyInfo, Term } from '@/types';

type ParentOption = { id: number; name: string; parent_id: number | null };

type Props = {
    taxonomy: TaxonomyInfo;
    terms: Paginated<Term>;
    parents: ParentOption[];
    filters: { search: string };
};

type TermForm = {
    name: string;
    slug: string;
    description: string;
    parent_id: string;
};

const NO_PARENT = 'none';
const NEW_TERM_PREFIX = 'new-term';

const focusNewTerm = () =>
    document.getElementById(`${NEW_TERM_PREFIX}-name`)?.focus();

// Lists the terms of one taxonomy, with forms to add, edit and delete them.
export default function TermsIndex({
    taxonomy,
    terms,
    parents,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [editing, setEditing] = useState<Term | null>(null);
    const parentName = (id: number | null) =>
        parents.find((parent) => parent.id === id)?.name ?? '';

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url(taxonomy.name, { query: { search } }),
            {},
            { preserveState: true },
        );
    };

    const remove = (term: Term) => {
        if (window.confirm(`Delete "${term.name}"?`)) {
            router.delete(
                destroy.url({ taxonomy: taxonomy.name, term: term.id }),
                { preserveScroll: true },
            );
        }
    };

    const singular = taxonomy.label.toLowerCase();
    const plural = taxonomy.pluralLabel.toLowerCase();

    const columns: DataTableColumn<Term>[] = [
        {
            key: 'name',
            header: 'Name',
            primary: true,
            className: 'max-w-0 w-full',
            cell: (term) => (
                <button
                    type="button"
                    onClick={() => setEditing(term)}
                    className="block max-w-full truncate text-left font-medium text-foreground hover:text-brand"
                >
                    {term.name}
                </button>
            ),
        },
        {
            key: 'slug',
            header: 'Slug',
            className: 'whitespace-nowrap text-muted-foreground',
            cell: (term) => term.slug,
        },
        ...(taxonomy.hierarchical
            ? [
                  {
                      key: 'parent',
                      header: 'Parent',
                      className: 'whitespace-nowrap',
                      cell: (term: Term) =>
                          parentName(term.parent_id) || (
                              <span className="text-muted-foreground">
                                  None
                              </span>
                          ),
                  },
              ]
            : []),
        {
            key: 'entries',
            header: 'Entries',
            className: 'whitespace-nowrap md:text-right',
            cell: (term) => term.entries_count ?? 0,
        },
    ];

    const rowActions = (term: Term): RowAction[] => [
        { label: 'Edit', onSelect: () => setEditing(term) },
        { label: 'Delete', onSelect: () => remove(term), destructive: true },
    ];

    return (
        <>
            <Head title={taxonomy.pluralLabel} />
            <PageHeader
                icon={taxonomy.icon}
                title={taxonomy.pluralLabel}
                description={`Group your entries with ${plural}.`}
            />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
                <SectionCard
                    title={`Add ${singular}`}
                    className="lg:sticky lg:top-20 lg:order-last"
                >
                    <TermFormFields
                        taxonomy={taxonomy}
                        parents={parents}
                        term={null}
                    />
                </SectionCard>

                <div className="flex min-w-0 flex-col gap-4">
                    <form
                        onSubmit={submitSearch}
                        role="search"
                        className="relative w-full sm:max-w-72"
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={`Search ${plural}`}
                            aria-label={`Search ${plural}`}
                            className="pl-9"
                        />
                    </form>

                    <DataTable
                        rows={terms.data}
                        columns={columns}
                        rowKey={(term) => term.id}
                        caption={taxonomy.pluralLabel}
                        rowActions={rowActions}
                        empty={
                            <EmptyState
                                icon={taxonomy.icon}
                                title={
                                    filters.search
                                        ? `No ${plural} match “${filters.search}”.`
                                        : `No ${plural} yet.`
                                }
                                action={
                                    !filters.search && (
                                        <Button
                                            variant="outline"
                                            onClick={focusNewTerm}
                                        >
                                            <Plus />
                                            Add {singular}
                                        </Button>
                                    )
                                }
                            />
                        }
                    />

                    <Pagination page={terms} />
                </div>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit {singular}</DialogTitle>
                    </DialogHeader>
                    {editing && (
                        <TermFormFields
                            key={editing.id}
                            taxonomy={taxonomy}
                            parents={parents.filter(
                                (parent) => parent.id !== editing.id,
                            )}
                            term={editing}
                            onSaved={() => setEditing(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

// Fields to add a new term or edit one.
function TermFormFields({
    taxonomy,
    parents,
    term,
    onSaved,
}: {
    taxonomy: TaxonomyInfo;
    parents: ParentOption[];
    term: Term | null;
    onSaved?: () => void;
}) {
    const form = useForm<TermForm>({
        name: term?.name ?? '',
        slug: term?.slug ?? '',
        description: term?.description ?? '',
        parent_id: term?.parent_id ? String(term.parent_id) : NO_PARENT,
    });
    const { data, setData, errors, processing } = form;
    const prefix = term ? `term-${term.id}` : NEW_TERM_PREFIX;

    form.transform((values) => ({
        ...values,
        parent_id:
            !taxonomy.hierarchical || values.parent_id === NO_PARENT
                ? null
                : Number(values.parent_id),
    }));

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (term) {
            form.put(update.url({ taxonomy: taxonomy.name, term: term.id }), {
                preserveScroll: true,
                onSuccess: () => onSaved?.(),
            });
        } else {
            form.post(store.url(taxonomy.name), {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
                <Label htmlFor={`${prefix}-name`}>Name</Label>
                <Input
                    id={`${prefix}-name`}
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    required
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor={`${prefix}-slug`}>Slug</Label>
                <Input
                    id={`${prefix}-slug`}
                    value={data.slug}
                    onChange={(event) => setData('slug', event.target.value)}
                    placeholder="Made from the name when empty"
                />
                <InputError message={errors.slug} />
            </div>
            {taxonomy.hierarchical && (
                <div className="grid gap-2">
                    <Label htmlFor={`${prefix}-parent`}>Parent</Label>
                    <Select
                        value={data.parent_id}
                        onValueChange={(value) => setData('parent_id', value)}
                    >
                        <SelectTrigger id={`${prefix}-parent`}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NO_PARENT}>No parent</SelectItem>
                            {parents.map((parent) => (
                                <SelectItem
                                    key={parent.id}
                                    value={String(parent.id)}
                                >
                                    {parent.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <InputError message={errors.parent_id} />
                </div>
            )}
            <div className="grid gap-2">
                <Label htmlFor={`${prefix}-description`}>Description</Label>
                <Textarea
                    id={`${prefix}-description`}
                    value={data.description}
                    onChange={(event) =>
                        setData('description', event.target.value)
                    }
                    rows={3}
                />
                <InputError message={errors.description} />
            </div>
            <Button type="submit" disabled={processing}>
                {term ? 'Save' : `Add ${taxonomy.label.toLowerCase()}`}
            </Button>
        </form>
    );
}

TermsIndex.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: props.taxonomy.pluralLabel,
            href: index(props.taxonomy.name),
        },
    ],
});
