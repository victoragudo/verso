import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Pagination } from '@/components/verso/content/pagination';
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

    return (
        <>
            <Head title={taxonomy.pluralLabel} />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-semibold">
                    {taxonomy.pluralLabel}
                </h1>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <Card className="w-full lg:w-80">
                        <CardHeader>
                            <CardTitle>
                                Add {taxonomy.label.toLowerCase()}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <TermFormFields
                                taxonomy={taxonomy}
                                parents={parents}
                                term={null}
                            />
                        </CardContent>
                    </Card>

                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                        <form
                            onSubmit={submitSearch}
                            className="flex justify-end gap-2"
                        >
                            <Input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder={`Search ${taxonomy.pluralLabel.toLowerCase()}`}
                                aria-label="Search"
                                className="w-56"
                            />
                            <Button type="submit" variant="outline" size="icon">
                                <Search />
                                <span className="sr-only">Search</span>
                            </Button>
                        </form>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-3">
                                            Name
                                        </TableHead>
                                        <TableHead>Slug</TableHead>
                                        {taxonomy.hierarchical && (
                                            <TableHead>Parent</TableHead>
                                        )}
                                        <TableHead className="text-right">
                                            Entries
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {terms.data.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="py-10 text-center text-muted-foreground"
                                            >
                                                No{' '}
                                                {taxonomy.pluralLabel.toLowerCase()}{' '}
                                                found.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {terms.data.map((term) => (
                                        <TableRow key={term.id}>
                                            <TableCell className="pl-3 font-medium">
                                                {term.name}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {term.slug}
                                            </TableCell>
                                            {taxonomy.hierarchical && (
                                                <TableCell>
                                                    {parentName(term.parent_id)}
                                                </TableCell>
                                            )}
                                            <TableCell className="text-right tabular-nums">
                                                {term.entries_count ?? 0}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() =>
                                                        setEditing(term)
                                                    }
                                                    aria-label={`Edit ${term.name}`}
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive"
                                                    onClick={() => remove(term)}
                                                    aria-label={`Delete ${term.name}`}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <Pagination page={terms} />
                    </div>
                </div>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Edit {taxonomy.label.toLowerCase()}
                        </DialogTitle>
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
    const prefix = term ? `term-${term.id}` : 'new-term';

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
