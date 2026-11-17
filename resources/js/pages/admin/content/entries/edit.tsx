import { Head, Link, router, useForm } from '@inertiajs/react';
import type { Editor } from '@tiptap/react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
    PluginPanel,
    panelValuesFromMeta,
} from '@/components/verso/content/plugin-panel';
import {
    DEFAULT_TEMPLATE,
    templateFromMeta,
    templateOptions,
} from '@/components/verso/content/page-template';
import { EntryStatusBadge } from '@/components/verso/content/status-badge';
import { FieldGroupsPanel } from '@/components/verso/fields/field-groups-panel';
import { groupMatches, initialValues } from '@/components/verso/fields/logic';
import type {
    FieldGroupDefinition,
    FieldValues,
} from '@/components/verso/fields/types';
import { BlockEditor } from '@/components/verso/editor/block-editor';
import {
    Slot,
    SlotItemView,
    slotComponentOptions,
    useSlotItems,
} from '@/components/verso/slots';
import type { EntryEditorContext, SlotItem } from '@/components/verso/slots';
import {
    DateTimePicker,
    PageHeader,
    SearchableSelect,
    SectionCard,
} from '@/components/verso/ui';
import { useSiteDates } from '@/hooks/use-site-dates';
import {
    create,
    destroy,
    edit,
    index,
    store,
    update,
} from '@/routes/admin/entries';
import { restore as restoreRevision } from '@/routes/admin/entries/revisions';
import type {
    Block,
    BlockPattern,
    ContentTypeInfo,
    Entry,
    EntryStatus,
    PageTemplateOption,
    PluginBlockDefinition,
    PluginEntryPanel,
    RevisionSummary,
    TaxonomyInfo,
} from '@/types';

type TermOption = { id: number; name: string; parent_id: number | null };

type Props = {
    contentType: ContentTypeInfo;
    entry: Entry | null;
    taxonomies: (TaxonomyInfo & { terms: TermOption[] })[];
    parents: { id: number; title: string; parent_id: number | null }[];
    statuses: { value: EntryStatus; label: string }[];
    revisions: RevisionSummary[];
    pluginBlocks: PluginBlockDefinition[];
    pluginPanels?: PluginEntryPanel[];
    fieldGroups?: FieldGroupDefinition[];
    pageTemplates?: PageTemplateOption[];
    blockPatterns?: BlockPattern[];
    can: { publish: boolean; delete: boolean };
};

type EntryForm = {
    title: string;
    slug: string;
    status: EntryStatus;
    published_at: string;
    excerpt: string;
    parent_id: string;
    menu_order: number;
    terms: Record<string, number[]>;
};

const NO_PARENT = 'none';
const FORM_ID = 'entry-form';

// Places of the core cards in the side panel. Cards from the entry-sidebar slot sit between them by order.
const SIDEBAR_ORDER = {
    publish: 0,
    template: 15,
    attributes: 20,
    taxonomies: 30,
    fields: 35,
    panels: 40,
    revisions: 100,
};

type SidebarSection = { key: string; order: number; node: ReactNode };

// The entry meta with the values that slot components add when the editor opens.
function initialMeta(
    meta: Record<string, unknown> | undefined,
    items: SlotItem[],
): Record<string, unknown> {
    const base = { ...meta };

    return items.reduce(
        (current, item) => ({
            ...current,
            ...slotComponentOptions(item.component).initialMeta?.(
                base,
                item.props,
            ),
        }),
        base,
    );
}

// Creates or edits one entry. The key gives a fresh form when "create"
// redirects to "edit", because Inertia keeps the same page component.
export default function EntryEdit(props: Props) {
    return <EntryEditor key={props.entry?.id ?? 'new'} {...props} />;
}

// The entry form: content, status, terms, parent and revisions.
function EntryEditor({
    contentType,
    entry,
    taxonomies,
    parents,
    statuses,
    revisions,
    pluginBlocks,
    pluginPanels = [],
    fieldGroups = [],
    pageTemplates = [],
    blockPatterns = [],
    can,
}: Props) {
    const type = contentType.name;
    const { formatDate, toLocalInput, fromLocalInput, timeZone } =
        useSiteDates();
    const form = useForm<EntryForm>({
        title: entry?.title ?? '',
        slug: entry?.slug ?? '',
        status: entry?.status ?? 'draft',
        published_at: toLocalInput(entry?.published_at ?? null),
        excerpt: entry?.excerpt ?? '',
        parent_id: entry?.parent_id ? String(entry.parent_id) : NO_PARENT,
        menu_order: entry?.menu_order ?? 0,
        terms: Object.fromEntries(
            taxonomies.map((taxonomy) => [
                taxonomy.name,
                entry?.terms?.[taxonomy.name] ?? [],
            ]),
        ),
    });
    const { data, setData, errors, processing } = form;
    // Blocks live outside useForm because their attrs are free-form JSON.
    const [blocks, setBlocks] = useState<Block[]>(entry?.blocks ?? []);
    const blockError = (errors as Record<string, string | undefined>).blocks;
    const sidebarItems = useSlotItems('entry-sidebar');
    const publishItems = useSlotItems('entry-publish');
    const toolbarItems = useSlotItems('entry-toolbar');
    const [meta, setMetaState] = useState(() =>
        initialMeta(entry?.meta, [
            ...sidebarItems,
            ...publishItems,
            ...toolbarItems,
        ]),
    );
    const [template, setTemplate] = useState(() =>
        templateFromMeta(entry?.meta),
    );
    const pageTemplateOptions = useMemo(
        () => templateOptions(pageTemplates, template),
        [pageTemplates, template],
    );
    const templateError = (errors as Record<string, string | undefined>)[
        'meta.template'
    ];
    const parentOptions = useMemo(
        () => [
            { value: NO_PARENT, label: 'No parent' },
            ...parents.map((parent) => ({
                value: String(parent.id),
                label: parent.title,
            })),
        ],
        [parents],
    );
    // Custom field values, saved in meta.fields. Values of groups that do not show stay as they were.
    const [fieldValues, setFieldValues] = useState<FieldValues>(() => {
        const saved = (entry?.meta?.fields ?? {}) as FieldValues;

        return {
            ...saved,
            ...initialValues(
                fieldGroups.flatMap((group) => group.fields),
                saved,
            ),
        };
    });
    const activeTemplate = template === DEFAULT_TEMPLATE ? '' : template;
    const termIds = Object.values(data.terms).flat();
    const activeFieldGroups = fieldGroups.filter((group) =>
        groupMatches(group, {
            contentType: type,
            template: activeTemplate,
            termIds,
        }),
    );
    const [panelValues, setPanelValues] = useState(() =>
        panelValuesFromMeta(pluginPanels, entry?.meta),
    );
    const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
    // A new key remounts the block editor so it shows blocks replaced from outside.
    const [editorVersion, setEditorVersion] = useState(0);

    const updateMeta = (key: string, update: (current: unknown) => unknown) =>
        setMetaState((current) => ({
            ...current,
            [key]: update(current[key]),
        }));

    // Everything slot components can read and change in the editor.
    const editorContext: EntryEditorContext = {
        entry,
        contentType,
        title: data.title,
        setTitle: (value) => setData('title', value),
        excerpt: data.excerpt,
        setExcerpt: (value) => setData('excerpt', value),
        blocks,
        setBlocks,
        replaceBlocks: (value) => {
            setBlocks(value);
            setEditorVersion((version) => version + 1);
        },
        meta,
        setMeta: (key, value) => updateMeta(key, () => value),
        updateMeta,
        activeEditor,
    };

    form.transform((values) => ({
        ...values,
        blocks,
        meta: {
            ...meta,
            ...panelValues,
            ...(fieldGroups.length > 0 || entry?.meta?.fields
                ? { fields: fieldValues }
                : {}),
            template: activeTemplate === '' ? undefined : activeTemplate,
        },
        published_at: fromLocalInput(values.published_at),
        parent_id:
            values.parent_id === NO_PARENT ? null : Number(values.parent_id),
    }));

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (entry) {
            form.put(update.url({ contentType: type, entry: entry.id }), {
                preserveScroll: true,
            });
        } else {
            form.post(store.url(type));
        }
    };

    const toggleTerm = (taxonomy: string, id: number, checked: boolean) => {
        const current = data.terms[taxonomy] ?? [];
        setData('terms', {
            ...data.terms,
            [taxonomy]: checked
                ? [...current, id]
                : current.filter((value) => value !== id),
        });
    };

    const label = contentType.label.toLowerCase();
    const title = entry ? `Edit ${label}` : `New ${label}`;
    const termCount = (taxonomy: string) => (data.terms[taxonomy] ?? []).length;

    const sidebar: SidebarSection[] = [
        {
            key: 'publish',
            order: SIDEBAR_ORDER.publish,
            node: (
                <SectionCard
                    title="Publish"
                    actions={
                        entry && <EntryStatusBadge status={entry.status} />
                    }
                    contentClassName="grid gap-4"
                    footer={
                        <>
                            {entry && can.delete && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="mr-auto text-destructive-foreground"
                                    onClick={() =>
                                        router.delete(
                                            destroy.url({
                                                contentType: type,
                                                entry: entry.id,
                                            }),
                                        )
                                    }
                                >
                                    <Trash2 />
                                    Move to trash
                                </Button>
                            )}
                            <Button
                                type="submit"
                                size="sm"
                                disabled={processing}
                            >
                                {entry ? 'Save' : 'Create'}
                            </Button>
                        </>
                    }
                >
                    <div className="grid gap-2">
                        <Label htmlFor="status">Status</Label>
                        <Select
                            value={data.status}
                            onValueChange={(value) =>
                                setData('status', value as EntryStatus)
                            }
                        >
                            <SelectTrigger id="status" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {statuses.map((status) => (
                                    <SelectItem
                                        key={status.value}
                                        value={status.value}
                                    >
                                        {status.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {!can.publish && (
                            <p className="text-xs text-muted-foreground">
                                An editor will review and publish it.
                            </p>
                        )}
                        <InputError message={errors.status} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="published_at">Publish date</Label>
                        <DateTimePicker
                            id="published_at"
                            value={data.published_at}
                            onChange={(value) => setData('published_at', value)}
                            placeholder="Not set"
                            min={
                                data.status === 'scheduled'
                                    ? toLocalInput(new Date().toISOString())
                                    : undefined
                            }
                            aria-invalid={Boolean(errors.published_at)}
                        />
                        <p className="text-xs text-muted-foreground">
                            Time zone: {timeZone}
                        </p>
                        <InputError message={errors.published_at} />
                    </div>
                    <Slot name="entry-publish" context={editorContext} />
                </SectionCard>
            ),
        },
        {
            key: 'attributes',
            order: SIDEBAR_ORDER.attributes,
            node: contentType.hierarchical && (
                <SectionCard
                    title="Page attributes"
                    icon="pages"
                    contentClassName="grid gap-4"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="parent_id">Parent</Label>
                        <SearchableSelect
                            id="parent_id"
                            value={data.parent_id}
                            onValueChange={(value) =>
                                setData('parent_id', value)
                            }
                            options={parentOptions}
                            searchPlaceholder="Search pages"
                            emptyText="No page matches."
                            aria-invalid={Boolean(errors.parent_id)}
                            className="w-full"
                        />
                        <InputError message={errors.parent_id} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="menu_order">Order</Label>
                        <Input
                            id="menu_order"
                            type="number"
                            value={data.menu_order}
                            onChange={(event) =>
                                setData(
                                    'menu_order',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </div>
                </SectionCard>
            ),
        },
        {
            key: 'taxonomies',
            order: SIDEBAR_ORDER.taxonomies,
            node: taxonomies.map((taxonomy) => (
                <SectionCard
                    key={taxonomy.name}
                    title={taxonomy.pluralLabel}
                    icon={taxonomy.icon}
                    actions={
                        termCount(taxonomy.name) > 0 && (
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {termCount(taxonomy.name)} selected
                            </span>
                        )
                    }
                    contentClassName="max-h-64 overflow-y-auto overscroll-contain px-2 py-2 sm:px-2"
                >
                    {taxonomy.terms.length === 0 ? (
                        <p className="px-2 py-2 text-sm text-muted-foreground">
                            No {taxonomy.pluralLabel.toLowerCase()} yet.
                        </p>
                    ) : (
                        <ul>
                            {taxonomy.terms.map((term) => (
                                <li key={term.id}>
                                    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm hover:bg-muted/60 md:min-h-8">
                                        <Checkbox
                                            checked={(
                                                data.terms[taxonomy.name] ?? []
                                            ).includes(term.id)}
                                            onCheckedChange={(checked) =>
                                                toggleTerm(
                                                    taxonomy.name,
                                                    term.id,
                                                    checked === true,
                                                )
                                            }
                                        />
                                        <span className="truncate">
                                            {term.name}
                                        </span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            )),
        },
        {
            key: 'template',
            order: SIDEBAR_ORDER.template,
            node: pageTemplates.length > 0 && (
                <SectionCard
                    title="Template"
                    icon="themes"
                    contentClassName="grid gap-2"
                >
                    <Label htmlFor="template">Page template</Label>
                    <SearchableSelect
                        id="template"
                        value={template}
                        onValueChange={setTemplate}
                        options={pageTemplateOptions}
                        searchPlaceholder="Search templates"
                        emptyText="No template matches."
                        aria-invalid={Boolean(templateError)}
                        className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                        Templates come from the active theme.
                    </p>
                    <InputError message={templateError} />
                </SectionCard>
            ),
        },
        {
            key: 'fields',
            order: SIDEBAR_ORDER.fields,
            node: (
                <FieldGroupsPanel
                    groups={activeFieldGroups}
                    position="sidebar"
                    values={fieldValues}
                    onChange={setFieldValues}
                    errors={errors}
                />
            ),
        },
        {
            key: 'panels',
            order: SIDEBAR_ORDER.panels,
            node: pluginPanels.map((panel) => (
                <PluginPanel
                    key={panel.key}
                    panel={panel}
                    value={panelValues[panel.key] ?? {}}
                    onChange={(value) =>
                        setPanelValues((current) => ({
                            ...current,
                            [panel.key]: value,
                        }))
                    }
                />
            )),
        },
        {
            key: 'revisions',
            order: SIDEBAR_ORDER.revisions,
            node: entry && (
                <SectionCard
                    title="Revisions"
                    icon="entries"
                    contentClassName="p-0 sm:p-0"
                >
                    {revisions.length === 0 ? (
                        <p className="px-4 py-4 text-sm text-muted-foreground sm:px-5">
                            No revisions yet.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {revisions.map((revision) => (
                                <li
                                    key={revision.id}
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-foreground">
                                            {revision.title}
                                        </p>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {formatDate(revision.created_at)}
                                            {revision.author &&
                                                ` by ${revision.author}`}
                                        </p>
                                    </div>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link
                                            href={restoreRevision({
                                                contentType: type,
                                                entry: entry.id,
                                                revision: revision.id,
                                            })}
                                            as="button"
                                            preserveScroll
                                        >
                                            Restore
                                        </Link>
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            ),
        },
        ...sidebarItems.map((item) => ({
            key: `slot-${item.key}`,
            order: item.order,
            node: (
                <SlotItemView<'entry-sidebar'>
                    item={item}
                    context={editorContext}
                />
            ),
        })),
    ].sort((first, second) => first.order - second.order);

    return (
        <>
            <Head title={title} />
            <PageHeader
                icon={contentType.icon}
                title={entry ? entry.title || 'Untitled' : title}
                description={
                    entry
                        ? `Last saved ${formatDate(entry.updated_at)}.`
                        : `Write a new ${label} and publish it when it is ready.`
                }
                actions={
                    <>
                        {entry && entry.status === 'published' && (
                            <Button variant="outline" asChild>
                                <a
                                    href={entry.url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <ExternalLink />
                                    View
                                </a>
                            </Button>
                        )}
                        <Slot name="entry-toolbar" context={editorContext} />
                        <Button
                            type="submit"
                            form={FORM_ID}
                            disabled={processing}
                        >
                            {entry ? 'Save changes' : `Create ${label}`}
                        </Button>
                    </>
                }
            />

            <form
                id={FORM_ID}
                onSubmit={submit}
                className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
            >
                <div className="grid min-w-0 gap-4">
                    <SectionCard contentClassName="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="title">Title</Label>
                            <Input
                                id="title"
                                value={data.title}
                                onChange={(event) =>
                                    setData('title', event.target.value)
                                }
                                placeholder={`Give your ${label} a title`}
                                className="h-11 text-lg font-medium md:h-11 md:text-lg"
                                required
                            />
                            <InputError message={errors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="slug">Slug</Label>
                            <Input
                                id="slug"
                                value={data.slug}
                                onChange={(event) =>
                                    setData('slug', event.target.value)
                                }
                                placeholder="Made from the title when empty"
                            />
                            <InputError message={errors.slug} />
                        </div>

                        <div className="grid min-w-0 gap-2">
                            <Label>Content</Label>
                            <BlockEditor
                                key={editorVersion}
                                value={blocks}
                                onChange={setBlocks}
                                pluginBlocks={pluginBlocks}
                                patterns={blockPatterns}
                                onActiveEditorChange={setActiveEditor}
                            />
                            <InputError message={blockError} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="excerpt">Excerpt</Label>
                            <Textarea
                                id="excerpt"
                                value={data.excerpt}
                                onChange={(event) =>
                                    setData('excerpt', event.target.value)
                                }
                                placeholder="A short summary for lists and search results"
                                rows={3}
                            />
                            <InputError message={errors.excerpt} />
                        </div>
                    </SectionCard>

                    <FieldGroupsPanel
                        groups={activeFieldGroups}
                        position="main"
                        values={fieldValues}
                        onChange={setFieldValues}
                        errors={errors}
                    />
                </div>

                <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                    {sidebar.map((section) => (
                        <Fragment key={section.key}>{section.node}</Fragment>
                    ))}
                </aside>
            </form>
        </>
    );
}

EntryEdit.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: props.contentType.pluralLabel,
            href: index(props.contentType.name),
        },
        {
            title: props.entry ? props.entry.title : 'New',
            href: props.entry
                ? edit({
                      contentType: props.contentType.name,
                      entry: props.entry.id,
                  })
                : create(props.contentType.name),
        },
    ],
});
