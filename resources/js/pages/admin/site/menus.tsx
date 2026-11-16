import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
    canIndent,
    flatten,
    indent,
    moveDown,
    moveUp,
    newKey,
    outdent,
    remove,
    toTree,
} from '@/components/verso/site/menu-tree';
import type { FlatMenuItem } from '@/components/verso/site/menu-tree';
import {
    destroy,
    index,
    items as saveItems,
    store,
    update,
} from '@/routes/admin/site/menus';
import type {
    MenuItemNode,
    MenuItemType,
    MenuLocation,
    MenuSource,
    MenuSummary,
} from '@/types';

type SelectedMenu = {
    id: number;
    name: string;
    location: string | null;
    items: MenuItemNode[];
};

type Props = {
    menus: MenuSummary[];
    menu: SelectedMenu | null;
    locations: MenuLocation[];
    sources: { entries: MenuSource[]; terms: MenuSource[] };
    maxDepth: number;
};

type MenuItemPayload = {
    type: MenuItemType;
    entry_id: number | null;
    term_id: number | null;
    label: string | null;
    url: string | null;
    open_in_new_tab: boolean;
    children: MenuItemPayload[];
};

const NO_LOCATION = 'none';

const TYPE_LABELS: Record<MenuItemType, string> = {
    entry: 'Entry',
    term: 'Term',
    custom: 'Link',
};

// Menu builder: pick a menu, add entries, terms and links, then nest and order them.
export default function MenusIndex({
    menus,
    menu,
    locations,
    sources,
    maxDepth,
}: Props) {
    const [creating, setCreating] = useState(false);

    return (
        <>
            <Head title="Menus" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="text-xl font-semibold">Menus</h1>
                        <p className="text-sm text-muted-foreground">
                            Build the navigation your theme shows.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {menus.length > 0 && menu && (
                            <Select
                                value={String(menu.id)}
                                onValueChange={(value) =>
                                    router.get(
                                        index.url({ query: { menu: value } }),
                                    )
                                }
                            >
                                <SelectTrigger
                                    className="w-56"
                                    aria-label="Menu to edit"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {menus.map((item) => (
                                        <SelectItem
                                            key={item.id}
                                            value={String(item.id)}
                                        >
                                            {item.name}
                                            {item.location &&
                                                ` (${locationLabel(locations, item.location)})`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                        <Button onClick={() => setCreating(true)}>
                            <Plus />
                            New menu
                        </Button>
                    </div>
                </div>

                {menu ? (
                    <MenuBuilder
                        key={menu.id}
                        menu={menu}
                        locations={locations}
                        sources={sources}
                        maxDepth={maxDepth}
                    />
                ) : (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                            <p className="text-sm text-muted-foreground">
                                No menus yet. Create one to start.
                            </p>
                            <Button onClick={() => setCreating(true)}>
                                <Plus />
                                New menu
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>

            <Dialog open={creating} onOpenChange={setCreating}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New menu</DialogTitle>
                    </DialogHeader>
                    <MenuSettingsForm
                        menu={null}
                        locations={locations}
                        onSaved={() => setCreating(false)}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
}

function locationLabel(locations: MenuLocation[], name: string): string {
    return locations.find((location) => location.name === name)?.label ?? name;
}

// Name and location of a menu. Creates a menu when menu is null.
function MenuSettingsForm({
    menu,
    locations,
    onSaved,
}: {
    menu: SelectedMenu | null;
    locations: MenuLocation[];
    onSaved?: () => void;
}) {
    const form = useForm({
        name: menu?.name ?? '',
        location: menu?.location ?? NO_LOCATION,
    });
    const { data, setData, errors, processing } = form;
    const prefix = menu ? `menu-${menu.id}` : 'new-menu';

    form.transform((values) => ({
        ...values,
        location: values.location === NO_LOCATION ? null : values.location,
    }));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onSaved?.() };

        if (menu) {
            form.put(update.url(menu.id), options);
        } else {
            form.post(store.url(), options);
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
                    placeholder="Main navigation"
                    required
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor={`${prefix}-location`}>Show in</Label>
                <Select
                    value={data.location}
                    onValueChange={(value) => setData('location', value)}
                >
                    <SelectTrigger id={`${prefix}-location`}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NO_LOCATION}>Nowhere yet</SelectItem>
                        {locations.map((location) => (
                            <SelectItem
                                key={location.name}
                                value={location.name}
                            >
                                {location.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <InputError message={errors.location} />
            </div>
            <Button type="submit" disabled={processing}>
                {menu ? 'Save menu' : 'Create menu'}
            </Button>
        </form>
    );
}

// The add panel and the item structure of one menu.
function MenuBuilder({
    menu,
    locations,
    sources,
    maxDepth,
}: {
    menu: SelectedMenu;
    locations: MenuLocation[];
    sources: { entries: MenuSource[]; terms: MenuSource[] };
    maxDepth: number;
}) {
    const [items, setItems] = useState<FlatMenuItem[]>(() =>
        flatten(menu.items),
    );
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState<string | null>(null);
    const { errors } = usePage().props as { errors: Record<string, string> };
    const itemErrors = Object.entries(errors).filter(([key]) =>
        key.startsWith('items'),
    );

    const change = (next: FlatMenuItem[]) => {
        setItems(next);
        setDirty(true);
    };

    const add = (added: Omit<FlatMenuItem, 'key' | 'depth'>[]) =>
        change([
            ...items,
            ...added.map((item) => ({ ...item, key: newKey(), depth: 0 })),
        ]);

    const patch = (key: string, values: Partial<FlatMenuItem>) =>
        change(
            items.map((item) =>
                item.key === key ? { ...item, ...values } : item,
            ),
        );

    const save = () => {
        router.put(
            saveItems.url(menu.id),
            { items: toPayload(toTree(items)) },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
                onSuccess: () => setDirty(false),
            },
        );
    };

    const removeMenu = () => {
        if (window.confirm(`Delete the menu "${menu.name}"?`)) {
            router.delete(destroy.url(menu.id));
        }
    };

    return (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <div className="flex w-full flex-col gap-4 lg:w-80">
                {[...sources.entries, ...sources.terms].map((source) => (
                    <SourcePicker
                        key={`${sourceType(sources, source)}-${source.name}`}
                        source={source}
                        onAdd={(picked) =>
                            add(
                                picked.map((item) =>
                                    sourceType(sources, source) === 'entry'
                                        ? linkItem('entry', item, {
                                              entry_id: item.id,
                                          })
                                        : linkItem('term', item, {
                                              term_id: item.id,
                                          }),
                                ),
                            )
                        }
                    />
                ))}
                <CustomLinkForm
                    onAdd={(label, url) =>
                        add([
                            linkItem(
                                'custom',
                                { id: 0, title: label },
                                { label, url },
                            ),
                        ])
                    }
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Menu settings</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <MenuSettingsForm menu={menu} locations={locations} />
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="justify-self-start text-destructive"
                            onClick={removeMenu}
                        >
                            <Trash2 />
                            Delete menu
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <div className="grid gap-1">
                            <CardTitle>Structure</CardTitle>
                            <CardDescription>
                                Use the arrows to order and nest items, up to{' '}
                                {maxDepth} levels.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-3">
                            {dirty && (
                                <span className="text-xs text-amber-700">
                                    Unsaved changes
                                </span>
                            )}
                            <Button onClick={save} disabled={saving}>
                                Save items
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                        {itemErrors.length > 0 && (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                {itemErrors.map(([key, message]) => (
                                    <p key={key}>{message}</p>
                                ))}
                            </div>
                        )}
                        {items.length === 0 && (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                This menu is empty. Add entries, terms or links
                                from the left.
                            </p>
                        )}
                        {items.map((item, position) => (
                            <MenuItemRow
                                key={item.key}
                                item={item}
                                editing={editing === item.key}
                                onEdit={() =>
                                    setEditing(
                                        editing === item.key ? null : item.key,
                                    )
                                }
                                onChange={(values) => patch(item.key, values)}
                                onUp={() => change(moveUp(items, position))}
                                onDown={() => change(moveDown(items, position))}
                                onIndent={
                                    canIndent(items, position, maxDepth)
                                        ? () =>
                                              change(
                                                  indent(
                                                      items,
                                                      position,
                                                      maxDepth,
                                                  ),
                                              )
                                        : undefined
                                }
                                onOutdent={
                                    item.depth > 0
                                        ? () => change(outdent(items, position))
                                        : undefined
                                }
                                onRemove={() => change(remove(items, position))}
                            />
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function sourceType(
    sources: { entries: MenuSource[] },
    source: MenuSource,
): MenuItemType {
    return sources.entries.includes(source) ? 'entry' : 'term';
}

function linkItem(
    type: MenuItemType,
    source: { id: number; title: string },
    values: Partial<FlatMenuItem>,
): Omit<FlatMenuItem, 'key' | 'depth'> {
    return {
        id: null,
        type,
        entry_id: null,
        term_id: null,
        label: null,
        url: null,
        open_in_new_tab: false,
        title: source.title,
        visible: true,
        ...values,
    };
}

// Only the fields the server stores.
function toPayload(nodes: MenuItemNode[]): MenuItemPayload[] {
    return nodes.map((node) => ({
        type: node.type,
        entry_id: node.entry_id,
        term_id: node.term_id,
        label: node.label,
        url: node.url,
        open_in_new_tab: node.open_in_new_tab,
        children: toPayload(node.children),
    }));
}

// A checkbox list of entries or terms with an "Add to menu" button.
function SourcePicker({
    source,
    onAdd,
}: {
    source: MenuSource;
    onAdd: (items: { id: number; title: string }[]) => void;
}) {
    const [picked, setPicked] = useState<number[]>([]);
    const [filter, setFilter] = useState('');
    const visible = source.items.filter((item) =>
        item.title.toLowerCase().includes(filter.trim().toLowerCase()),
    );

    const toggle = (id: number, checked: boolean) =>
        setPicked(
            checked ? [...picked, id] : picked.filter((value) => value !== id),
        );

    return (
        <Card>
            <CardHeader>
                <CardTitle>{source.label}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
                {source.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Nothing published yet.
                    </p>
                ) : (
                    <>
                        {source.items.length > 8 && (
                            <Input
                                type="search"
                                value={filter}
                                onChange={(event) =>
                                    setFilter(event.target.value)
                                }
                                placeholder={`Filter ${source.label.toLowerCase()}`}
                                aria-label={`Filter ${source.label.toLowerCase()}`}
                            />
                        )}
                        <div className="grid max-h-52 gap-2 overflow-y-auto">
                            {visible.map((item) => (
                                <label
                                    key={item.id}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <Checkbox
                                        checked={picked.includes(item.id)}
                                        onCheckedChange={(checked) =>
                                            toggle(item.id, checked === true)
                                        }
                                    />
                                    <span className="truncate">
                                        {item.title}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={picked.length === 0}
                            onClick={() => {
                                onAdd(
                                    source.items.filter((item) =>
                                        picked.includes(item.id),
                                    ),
                                );
                                setPicked([]);
                            }}
                        >
                            Add to menu
                        </Button>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

// Form to add a link to any URL.
function CustomLinkForm({
    onAdd,
}: {
    onAdd: (label: string, url: string) => void;
}) {
    const [label, setLabel] = useState('');
    const [url, setUrl] = useState('');

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (label.trim() === '' || url.trim() === '') {
            return;
        }

        onAdd(label.trim(), url.trim());
        setLabel('');
        setUrl('');
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Custom link</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="grid gap-3">
                    <div className="grid gap-2">
                        <Label htmlFor="custom-url">URL</Label>
                        <Input
                            id="custom-url"
                            value={url}
                            onChange={(event) => setUrl(event.target.value)}
                            placeholder="https:// or /contact"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="custom-label">Link text</Label>
                        <Input
                            id="custom-label"
                            value={label}
                            onChange={(event) => setLabel(event.target.value)}
                        />
                    </div>
                    <Button type="submit" variant="outline" size="sm">
                        Add to menu
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

// One item in the structure list, with order and nesting controls.
function MenuItemRow({
    item,
    editing,
    onEdit,
    onChange,
    onUp,
    onDown,
    onIndent,
    onOutdent,
    onRemove,
}: {
    item: FlatMenuItem;
    editing: boolean;
    onEdit: () => void;
    onChange: (values: Partial<FlatMenuItem>) => void;
    onUp: () => void;
    onDown: () => void;
    onIndent?: () => void;
    onOutdent?: () => void;
    onRemove: () => void;
}) {
    const name = item.label || item.title;

    return (
        <div
            className="rounded-md border bg-card"
            style={{ marginLeft: `${item.depth * 1.5}rem` }}
        >
            <div className="flex flex-wrap items-center gap-2 p-2 pl-3">
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {name}
                </span>
                {!item.visible && (
                    <Badge
                        variant="outline"
                        className="border-amber-200 bg-amber-50 text-amber-700"
                    >
                        Hidden
                    </Badge>
                )}
                <Badge variant="secondary">{TYPE_LABELS[item.type]}</Badge>
                <div className="flex items-center">
                    <IconButton label={`Move ${name} up`} onClick={onUp}>
                        <ChevronUp />
                    </IconButton>
                    <IconButton label={`Move ${name} down`} onClick={onDown}>
                        <ChevronDown />
                    </IconButton>
                    <IconButton
                        label={`Move ${name} out one level`}
                        onClick={onOutdent}
                    >
                        <ChevronLeft />
                    </IconButton>
                    <IconButton
                        label={`Nest ${name} under the item above`}
                        onClick={onIndent}
                    >
                        <ChevronRight />
                    </IconButton>
                    <IconButton label={`Edit ${name}`} onClick={onEdit}>
                        <Pencil />
                    </IconButton>
                    <IconButton
                        label={`Remove ${name}`}
                        onClick={onRemove}
                        className="text-destructive"
                    >
                        <Trash2 />
                    </IconButton>
                </div>
            </div>
            {editing && (
                <div className="grid gap-3 border-t p-3 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor={`${item.key}-label`}>Link text</Label>
                        <Input
                            id={`${item.key}-label`}
                            value={item.label ?? ''}
                            placeholder={item.title}
                            onChange={(event) =>
                                onChange({
                                    label: event.target.value || null,
                                })
                            }
                        />
                    </div>
                    {item.type === 'custom' && (
                        <div className="grid gap-2">
                            <Label htmlFor={`${item.key}-url`}>URL</Label>
                            <Input
                                id={`${item.key}-url`}
                                value={item.url ?? ''}
                                onChange={(event) =>
                                    onChange({ url: event.target.value })
                                }
                            />
                        </div>
                    )}
                    <label className="flex items-center gap-2 text-sm sm:col-span-2">
                        <Checkbox
                            checked={item.open_in_new_tab}
                            onCheckedChange={(checked) =>
                                onChange({ open_in_new_tab: checked === true })
                            }
                        />
                        Open in a new tab
                    </label>
                </div>
            )}
        </div>
    );
}

function IconButton({
    label,
    onClick,
    className,
    children,
}: {
    label: string;
    onClick?: () => void;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className={`size-10 sm:size-8 ${className ?? ''}`}
            onClick={onClick}
            disabled={!onClick}
            aria-label={label}
            title={label}
        >
            {children}
        </Button>
    );
}

MenusIndex.layout = {
    breadcrumbs: [{ title: 'Menus', href: index() }],
};
