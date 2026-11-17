import type { RequestPayload } from '@inertiajs/core';
import { Head, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Monitor,
    MoreVertical,
    Plus,
    Redo2,
    Smartphone,
    Tablet,
    Undo2,
} from 'lucide-react';
import {
    useCallback,
    useEffect,
    useMemo,
    useReducer,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import { toast } from 'sonner';
import { builder } from '@/builder';
import type { EditorManifest } from '@/builder';
import { setupBuilder } from '@/builder/setup';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { EditorFrame } from '@/components/verso/easy/editor-frame';
import { SectionGallery } from '@/components/verso/easy/section-gallery';
import { MediaPicker } from '@/components/verso/media/media-picker';
import { Slot } from '@/components/verso/slots';
import { StatusBadge } from '@/components/verso/ui';
import { CORE_SECTION_ACTIONS } from '@/lib/easy/frame-bridge';
import type { FrameFocus, FrameSection } from '@/lib/easy/frame-bridge';
import {
    duplicateSection,
    insertSections,
    isHidden,
    moveSection,
    removeSection,
    sectionName,
    setImage,
    setText,
    toggleHidden,
} from '@/lib/easy/page-blocks';
import type { ImageTarget, TextField } from '@/lib/easy/page-blocks';
import type { PageEditorContext } from '@/lib/easy/page-editor-registry';
import {
    canRedo,
    canUndo,
    isDirty,
    pageEditorReducer,
    startPageEditor,
} from '@/lib/easy/page-history';
import {
    buildSection,
    drawPage,
    PageEditorError,
} from '@/lib/easy/page-requests';
import type { SectionInfo } from '@/lib/easy/sections';
import { build as buildRoute } from '@/routes/admin/easy/sections';
import { frame as frameRoute, update } from '@/routes/admin/easy/pages';
import type { Block, MediaItem, SitePreviewWidths } from '@/types';

export type PageEditorEntry = {
    id: number;
    title: string;
    type: string;
    typeLabel: string;
    status: string;
    url: string | null;
    backUrl: string;
    advancedUrl: string;
    canPublish: boolean;
};

type Props = {
    entry: PageEditorEntry;
    blocks: Block[];
    sections: SectionInfo[];
    editor?: EditorManifest;
    previewWidths: SitePreviewWidths;
    renderDelay: number;
    undoSteps: number;
    undoSeconds: number;
};

type Device = keyof SitePreviewWidths;

const DEVICES: { value: Device; label: string; Icon: typeof Monitor }[] = [
    { value: 'desktop', label: 'Computer', Icon: Monitor },
    { value: 'tablet', label: 'Tablet', Icon: Tablet },
    { value: 'phone', label: 'Phone', Icon: Smartphone },
];

const STATUS_LABELS: Record<string, string> = {
    published: 'Published',
    draft: 'Draft',
    scheduled: 'Scheduled',
};

const ICON_BUTTON = 'size-11 shrink-0';

// The items of a builder registry, read again when a plugin adds or removes one.
function useRegistryItems<T>(registry: {
    all: () => T[];
    subscribe: (listener: () => void) => () => void;
}): T[] {
    return useSyncExternalStore(registry.subscribe, registry.all, registry.all);
}

// What the page last drew, with the blocks it was drawn from.
type Drawn = { html: string; blocks: Block[] };

// Visual page editor: the real page in a frame, with click to edit text and pictures, and ready sections.
export default function PageEditor({
    entry,
    blocks: initialBlocks,
    sections,
    editor,
    previewWidths,
    renderDelay,
    undoSteps,
    undoSeconds,
}: Props) {
    const reducer = useMemo(() => pageEditorReducer(undoSteps), [undoSteps]);
    const [state, dispatch] = useReducer(
        reducer,
        initialBlocks,
        startPageEditor,
    );
    const blocks = state.history.value;
    const dirty = isDirty(state);
    const [drawn, setDrawn] = useState<Drawn | null>(null);
    const [drawError, setDrawError] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState<'save' | 'publish' | null>(null);
    const [device, setDevice] = useState<Device>('desktop');
    const [announcement, setAnnouncement] = useState('');
    const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
    const [busyKey, setBusyKey] = useState<string | null>(null);
    const [galleryError, setGalleryError] = useState<string | null>(null);
    const [imageTarget, setImageTarget] = useState<ImageTarget | null>(null);
    const blocksRef = useRef(blocks);
    const focusRef = useRef<FrameFocus | null>(null);
    const firstDraw = useRef(true);

    useState(() => setupBuilder(undefined, editor?.modules ?? []));

    useEffect(() => {
        blocksRef.current = blocks;
    }, [blocks]);

    const announce = useCallback((message: string) => {
        setAnnouncement('');
        window.setTimeout(() => setAnnouncement(message), 50);
    }, []);

    const change = useCallback(
        (next: Block[], message?: string, focus?: FrameFocus) => {
            if (next === blocksRef.current) {
                return;
            }

            focusRef.current = focus ?? null;
            blocksRef.current = next;
            dispatch({ type: 'change', blocks: next });

            if (message) {
                announce(message);
            }
        },
        [announce],
    );

    // Draws the page again a moment after the last change. Older requests are cancelled.
    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(
            () => {
                drawPage(frameRoute(entry.id).url, blocks, controller.signal)
                    .then((html) => {
                        setDrawn({ html, blocks });
                        setDrawError(null);
                    })
                    .catch((error: unknown) => {
                        if (error instanceof PageEditorError) {
                            setDrawError(error.message);
                        }
                    });
            },
            firstDraw.current ? 0 : renderDelay,
        );
        firstDraw.current = false;

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [blocks, entry.id, renderDelay]);

    const undoChange = useCallback(() => {
        if (canUndo(state)) {
            dispatch({ type: 'undo' });
            announce('Change undone');
        }
    }, [state, announce]);

    const redoChange = useCallback(() => {
        if (canRedo(state)) {
            dispatch({ type: 'redo' });
            announce('Change done again');
        }
    }, [state, announce]);

    const save = useCallback(
        (publish: boolean) => {
            setSaving(publish ? 'publish' : 'save');
            setSaveError(null);
            const sent = blocksRef.current;

            router.put(
                update(entry.id).url,
                { blocks: sent, publish } as unknown as RequestPayload,
                {
                    preserveState: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        dispatch({ type: 'saved', blocks: sent });
                        announce(publish ? 'Page published' : 'Page saved');
                    },
                    onError: (errors) => {
                        const message =
                            errors.blocks ??
                            Object.values(errors)[0] ??
                            'The page could not be saved. Try again.';
                        setSaveError(message);
                        announce(message);
                    },
                    onFinish: () => setSaving(null),
                },
            );
        },
        [entry.id, announce],
    );

    // Undo, redo and save from the keyboard.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;

            if (
                !(event.metaKey || event.ctrlKey) ||
                target?.closest('input, textarea, [contenteditable="true"]')
            ) {
                return;
            }

            const key = event.key.toLowerCase();

            if (key === 'z') {
                event.preventDefault();

                if (event.shiftKey) {
                    redoChange();
                } else {
                    undoChange();
                }
            } else if (key === 'y') {
                event.preventDefault();
                redoChange();
            } else if (key === 's') {
                event.preventDefault();
                save(false);
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [undoChange, redoChange, save]);

    // Warns before leaving with unsaved changes.
    useEffect(() => {
        if (!dirty) {
            return;
        }

        const onLeave = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', onLeave);

        return () => window.removeEventListener('beforeunload', onLeave);
    }, [dirty]);

    const context = useCallback(
        (): PageEditorContext => ({
            entry: { id: entry.id, title: entry.title, type: entry.type },
            blocks: blocksRef.current,
            change: (next, message) => change(next, message),
            announce,
        }),
        [entry.id, entry.title, entry.type, change, announce],
    );

    const restore = useCallback(
        (removed: Block, index: number) => {
            change(
                insertSections(blocksRef.current, index, [removed]),
                'Section put back',
                {
                    kind: 'section',
                    sectionId: removed.id,
                },
            );
        },
        [change],
    );

    const onSectionAction = useCallback(
        (id: string, action: string) => {
            const current = blocksRef.current;

            switch (action) {
                case 'move-up':
                case 'move-down': {
                    const direction = action === 'move-up' ? 'up' : 'down';
                    change(
                        moveSection(current, id, direction),
                        `Section moved ${direction}`,
                        { kind: 'action', sectionId: id, action },
                    );
                    break;
                }
                case 'duplicate':
                    change(
                        duplicateSection(current, id),
                        'Section duplicated',
                        { kind: 'action', sectionId: id, action },
                    );
                    break;
                case 'toggle-hidden': {
                    const hidden = current.some(
                        (block) => block.id === id && isHidden(block),
                    );
                    change(
                        toggleHidden(current, id),
                        hidden
                            ? 'Section shown on your site'
                            : 'Section hidden. Visitors will not see it.',
                        { kind: 'action', sectionId: id, action },
                    );
                    break;
                }
                case 'delete': {
                    const {
                        blocks: next,
                        removed,
                        index,
                    } = removeSection(current, id);

                    if (!removed) {
                        break;
                    }

                    change(next, 'Section deleted', { kind: 'add', index });
                    toast('Section deleted.', {
                        duration: undoSeconds * 1000,
                        action: {
                            label: 'Undo',
                            onClick: () => restore(removed, index),
                        },
                    });
                    break;
                }
                default: {
                    const extra = builder.pageSectionActions.get(action);
                    const section = current.find((block) => block.id === id);

                    if (extra && section) {
                        extra.run({ ...context(), section });
                    }
                }
            }
        },
        [change, context, restore, undoSeconds],
    );

    const onText = useCallback(
        (blockId: string, field: TextField, value: string) =>
            change(setText(blocksRef.current, blockId, field, value)),
        [change],
    );

    const pickSection = async (key: string) => {
        if (galleryIndex === null) {
            return;
        }

        setBusyKey(key);
        setGalleryError(null);

        try {
            const built = await buildSection(buildRoute(key).url);

            if (built.length > 0) {
                change(
                    insertSections(blocksRef.current, galleryIndex, built),
                    'Section added',
                    {
                        kind: 'section',
                        sectionId: built[0].id,
                    },
                );
            }

            setGalleryIndex(null);
        } catch (error) {
            setGalleryError(
                error instanceof Error
                    ? error.message
                    : 'This section could not be added.',
            );
        } finally {
            setBusyKey(null);
        }
    };

    const pickImage = (media: MediaItem) => {
        if (imageTarget) {
            change(
                setImage(blocksRef.current, imageTarget, media),
                'Picture replaced',
            );
        }

        setImageTarget(null);
    };

    const extraActions = useRegistryItems(builder.pageSectionActions);
    const frameSections: FrameSection[] = (drawn?.blocks ?? []).map(
        (block) => ({
            id: block.id,
            name: sectionName(drawn?.blocks ?? [], block.id),
            hidden: isHidden(block),
            skip: extraActions
                .filter((action) => action.shows && !action.shows(block))
                .map((action) => action.name),
        }),
    );
    const actions = [
        ...CORE_SECTION_ACTIONS,
        ...extraActions.map(({ name, label }) => ({ name, label })),
    ];
    const buttons = useRegistryItems(builder.pageEditorButtons);
    const published = entry.status === 'published';
    const typeLabel = entry.typeLabel.toLowerCase();
    const backLabel = published ? 'Back to site' : 'Back';
    const saveLabel = published ? 'Save changes' : 'Save draft';
    const saveState = saving
        ? saving === 'publish'
            ? 'Publishing…'
            : 'Saving…'
        : dirty
          ? 'Unsaved changes'
          : 'All changes saved';

    return (
        <>
            <Head title={`Edit ${entry.title}`} />
            <div
                className="flex h-dvh flex-col bg-background"
                data-test="page-editor"
            >
                <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-2 py-1.5 sm:px-3">
                    <Button
                        asChild
                        variant="ghost"
                        className="h-11 shrink-0 px-3"
                    >
                        <a href={entry.backUrl} aria-label={backLabel}>
                            <ArrowLeft aria-hidden="true" />
                            <span
                                className="hidden sm:inline"
                                aria-hidden="true"
                            >
                                {backLabel}
                            </span>
                        </a>
                    </Button>

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                        <h1 className="truncate text-sm font-semibold">
                            {entry.title}
                        </h1>
                        <StatusBadge tone={published ? 'success' : 'neutral'}>
                            {STATUS_LABELS[entry.status] ?? entry.status}
                        </StatusBadge>
                        <span
                            className="hidden truncate text-xs text-muted-foreground lg:inline"
                            data-test="save-state"
                        >
                            {saveState}
                        </span>
                    </div>

                    <ToggleGroup
                        type="single"
                        variant="outline"
                        value={device}
                        onValueChange={(value) =>
                            value && setDevice(value as Device)
                        }
                        aria-label="Screen size"
                        className="hidden md:flex"
                    >
                        {DEVICES.map(({ value, label, Icon }) => (
                            <ToggleGroupItem
                                key={value}
                                value={value}
                                aria-label={label}
                                title={label}
                                className="h-11 px-3"
                            >
                                <Icon aria-hidden="true" />
                                <span className="hidden xl:inline">
                                    {label}
                                </span>
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>

                    <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={ICON_BUTTON}
                            aria-label="Undo"
                            title="Undo"
                            aria-disabled={!canUndo(state)}
                            onClick={undoChange}
                        >
                            <Undo2 aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={ICON_BUTTON}
                            aria-label="Redo"
                            title="Redo"
                            aria-disabled={!canRedo(state)}
                            onClick={redoChange}
                        >
                            <Redo2 aria-hidden="true" />
                        </Button>
                        {buttons.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Button
                                    key={item.name}
                                    type="button"
                                    variant="outline"
                                    className="h-11"
                                    onClick={() => item.run(context())}
                                    aria-label={item.label}
                                    title={item.label}
                                    data-test={`page-button-${item.name}`}
                                >
                                    {Icon && <Icon aria-hidden="true" />}
                                    <span
                                        className={
                                            Icon
                                                ? 'hidden sm:inline'
                                                : undefined
                                        }
                                        aria-hidden="true"
                                    >
                                        {item.label}
                                    </span>
                                </Button>
                            );
                        })}
                        <Button
                            type="button"
                            variant="outline"
                            className="hidden h-11 sm:inline-flex"
                            disabled={saving !== null}
                            onClick={() => save(false)}
                        >
                            {saveLabel}
                        </Button>
                        {entry.canPublish && !published && (
                            <Button
                                type="button"
                                className="h-11"
                                disabled={saving !== null}
                                onClick={() => save(true)}
                                data-test="publish-page"
                            >
                                Publish
                            </Button>
                        )}
                        <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className={ICON_BUTTON}
                                    aria-label="More actions"
                                    title="More actions"
                                >
                                    <MoreVertical aria-hidden="true" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-60">
                                <DropdownMenuItem
                                    className="min-h-11 sm:hidden"
                                    onSelect={() => save(false)}
                                >
                                    {saveLabel}
                                </DropdownMenuItem>
                                {DEVICES.map(({ value, label, Icon }) => (
                                    <DropdownMenuItem
                                        key={value}
                                        className="min-h-11 md:hidden"
                                        onSelect={() => setDevice(value)}
                                    >
                                        <Icon aria-hidden="true" />
                                        Show on {label.toLowerCase()}
                                    </DropdownMenuItem>
                                ))}
                                <DropdownMenuItem asChild className="min-h-11">
                                    <a href={entry.advancedUrl}>
                                        Advanced editor
                                    </a>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                {(saveError || drawError) && (
                    <div
                        role="alert"
                        className="shrink-0 border-b bg-danger-soft px-4 py-2 text-sm text-danger-text"
                    >
                        {saveError ?? drawError}
                    </div>
                )}

                <main className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-hidden bg-muted/40 p-0 md:p-4">
                    {blocks.length === 0 && (
                        <div className="flex flex-col items-center gap-3 p-6 text-center">
                            <p className="text-sm text-muted-foreground">
                                This {typeLabel} is empty. Start with a ready
                                section.
                            </p>
                            <Button
                                type="button"
                                className="h-11"
                                onClick={() => setGalleryIndex(0)}
                            >
                                <Plus aria-hidden="true" />
                                Add your first section
                            </Button>
                        </div>
                    )}
                    <EditorFrame
                        html={drawn?.html ?? null}
                        width={previewWidths[device]}
                        title={`Your ${typeLabel} "${entry.title}", click a text or a picture to change it`}
                        takeFocus={() => {
                            const focus = focusRef.current;
                            focusRef.current = null;

                            return focus;
                        }}
                        bridge={{
                            sections: frameSections,
                            actions,
                            onText,
                            onImage: setImageTarget,
                            onSectionAction,
                            onAddSection: (index) => {
                                setGalleryError(null);
                                setGalleryIndex(index);
                            },
                        }}
                        onUndo={undoChange}
                        onRedo={redoChange}
                    />
                </main>

                <p role="status" className="sr-only" data-test="announcer">
                    {announcement}
                </p>
            </div>

            <SectionGallery
                open={galleryIndex !== null}
                onOpenChange={(open) =>
                    !open && busyKey === null && setGalleryIndex(null)
                }
                sections={sections}
                busyKey={busyKey}
                error={galleryError}
                onPick={pickSection}
            />
            <MediaPicker
                open={imageTarget !== null}
                onOpenChange={(open) => !open && setImageTarget(null)}
                onSelect={pickImage}
                accept="image"
            />
            <Slot name="page-editor" context={{}} />
        </>
    );
}
