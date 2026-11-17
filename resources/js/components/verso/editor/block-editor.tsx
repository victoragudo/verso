import type { Editor } from '@tiptap/react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ClipboardCopy,
    ClipboardPaste,
    Copy,
    GripVertical,
    ListTree,
    type LucideIcon,
    MoreHorizontal,
    Plus,
    Redo2,
    Trash2,
    Undo2,
    X,
} from 'lucide-react';
import {
    createContext,
    type DragEvent,
    useContext,
    useId,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import { useRovingToolbar } from '@/hooks/use-roving-toolbar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    builder,
    canDrop,
    editorBlockTypes,
    featureEnabled,
    matchesShortcut,
} from '@/builder';
import type { EditorManifest } from '@/builder';
import { DRAG_MIME, dragState, edgeFromPointer } from '@/builder/dnd';
import type { DropSpot } from '@/builder/dnd';
import { prepareBuilder } from '@/builder/setup';
import {
    BLOCKS_MIME,
    blocksFromClipboard,
    blocksToClipboard,
    inTextField,
} from '@/builder/clipboard';
import { recordChange, redo, startHistory, undo } from '@/builder/history';
import type { History } from '@/builder/history';
import { findBlock, insertBlocks, locateBlock } from '@/builder/tree';
import { cn } from '@/lib/utils';
import type { Block, BlockPattern, PluginBlockDefinition } from '@/types';
import { ShortcodeDefinitionsContext } from './shortcode-chip';
import {
    BLOCK_TYPES,
    type BlockTypeDefinition,
    cloneBlock,
    createColumn,
    findBlockType,
    insertBlockAfter,
    moveItem,
    plainText,
    searchBlockTypes,
    TEXT_BLOCK_TYPES,
} from './block-types';
import { InsertToolbar } from './insert-toolbar';
import { PluginBlockFields } from './blocks/plugin-block';
import type { BlockFieldProps } from './blocks/shared';
import { AddPanel } from './add-panel';
import { CodeMode, finishCode, startCode } from './code-mode';
import type { CodeModeState } from './code-mode';
import { OutlineView } from './outline-view';
import { PatternPicker } from './pattern-picker';
import {
    MOVE_LABELS,
    TreeContext,
    useBuilderTree,
    useTree,
} from './tree-context';
import { insertBlocksAfter, patternToBlocks } from './patterns';
import { MarkToolbar } from './mark-toolbar';
import { SlashMenu } from './slash-menu';
// Block editor for entry content. Text blocks use Tiptap, other blocks use simple fields.
export type BlockEditorProps = {
    value: Block[];
    onChange: (blocks: Block[]) => void;
    pluginBlocks?: PluginBlockDefinition[];
    // Block patterns of the active theme, listed by the "Patterns" button.
    patterns?: BlockPattern[];
    // Called when another text block gets focus, so tools outside can read its selection.
    onActiveEditorChange?: (editor: Editor) => void;
    // Builder settings from the server: allowed blocks, features, style options.
    editor?: EditorManifest;
    // Called with the id of the block people click or focus, at any depth.
    onSelectBlock?: (id: string) => void;
    // Keeps an undo history of the whole document. Off where the page has its own.
    history?: boolean;
};

// Undo settings when the server sends none.
const DEFAULT_UNDO_STEPS = 100;
const DEFAULT_UNDO_MERGE_MS = 800;

type NestedBlockEditorProps = {
    value: Block[];
    onChange: (blocks: Block[]) => void;
    types: BlockTypeDefinition[];
};

// Most columns a columns block can have.
const MAX_COLUMNS = 4;

// Lets nested lists report the block people work on, for the Block tab.
const SelectBlockContext = createContext<((id: string) => void) | null>(null);

// Lets nested editors tell the root editor which text block has focus.
const ActiveEditorContext = createContext<((editor: Editor) => void) | null>(
    null,
);

// The slash command typed in a paragraph, like "/ima", or null.
function slashQuery(block: Block): string | null {
    if (block.type !== 'paragraph') {
        return null;
    }

    const text = plainText(block.content);

    return /^\/\S*$/.test(text) ? text.slice(1) : null;
}

// One shared empty list, so the text editors keep the same shortcode extensions.
const NO_PLUGIN_BLOCKS: PluginBlockDefinition[] = [];

export function BlockEditor({
    value,
    onChange,
    pluginBlocks = NO_PLUGIN_BLOCKS,
    patterns = [],
    onActiveEditorChange,
    editor,
    onSelectBlock,
    history = true,
}: BlockEditorProps) {
    const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
    const [cursorBlockId, setCursorBlockId] = useState<string | null>(null);
    const [focusRequestId, setFocusRequestId] = useState<string | null>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    useRovingToolbar(toolbarRef);
    const reportEditor = (editor: Editor) => {
        setActiveEditor(editor);
        onActiveEditorChange?.(editor);
    };
    prepareBuilder(editor, pluginBlocks);
    const types = editorBlockTypes(editor);
    const tree = useBuilderTree(value, onChange);
    const [log, setLog] = useState(() => startHistory(value));
    const historyOptions = {
        limit: editor?.undoSteps ?? DEFAULT_UNDO_STEPS,
        mergeMs: editor?.undoMergeMs ?? DEFAULT_UNDO_MERGE_MS,
    };

    // Every new value, from the canvas or from the sidebar, becomes an undo step.
    if (history && log.value !== value) {
        setLog(recordChange(log, value, performance.now(), historyOptions));
    }

    const travel = (step: (current: History) => History, label: string) => {
        const next = step(log);

        if (next !== log) {
            setLog(next);
            onChange(next.value);
            tree.announce(label);
        }
    };
    const undoChange = () => travel(undo, 'Change undone.');
    const redoChange = () => travel(redo, 'Change redone.');

    // Copies the selected block as JSON, so it can be pasted in another page or tab.
    const copySelected = (data: DataTransfer | null): boolean => {
        const block = findBlock(value, cursorBlockId);

        if (!block) {
            return false;
        }

        const json = blocksToClipboard([block]);

        if (data) {
            data.setData(BLOCKS_MIME, json);
            data.setData('text/plain', json);
        } else {
            void navigator.clipboard?.writeText(json);
        }

        tree.announce(
            `${builder.blocks.get(block.type)?.label ?? block.type} block copied.`,
        );

        return true;
    };

    const pasteText = (text: string): boolean => {
        const pasted = blocksFromClipboard(text);

        if (!pasted || pasted.length === 0) {
            return false;
        }

        insertFromPanel(pasted);
        tree.announce(
            `${pasted.length === 1 ? 'Block' : `${pasted.length} blocks`} pasted.`,
        );

        return true;
    };
    const [panel, setPanel] = useState<'add' | 'outline' | null>(null);
    const [code, setCode] = useState<CodeModeState | null>(null);

    // Visual to Code writes the blocks as code; Code to Visual reads them back or shows the line with a problem.
    const switchMode = async (mode: 'visual' | 'code') => {
        if (mode === 'code') {
            setPanel(null);
            setCode(startCode(value));

            return;
        }

        if (!code || code.busy) {
            return;
        }

        setCode({ ...code, busy: true });
        const result = await finishCode(code);

        if ('error' in result) {
            setCode({ ...code, busy: false, error: result.error });

            return;
        }

        onChange(result.blocks);
        setCode(null);
    };
    const panelId = useId();

    // Panel items go after the selected block when they may go there, otherwise at the end of the page.
    const insertFromPanel = (added: Block[]) => {
        const place = cursorBlockId ? locateBlock(value, cursorBlockId) : null;
        const payload = {
            kind: 'insert',
            key: 'panel',
            blocks: added,
        } as const;
        const next =
            place && tree.accepts(payload, place.parentId)
                ? insertBlocks(value, place.parentId, place.index + 1, added)
                : insertBlocks(value, null, value.length, added);
        onChange(next);

        if (added[0]) {
            setCursorBlockId(added[0].id);
            onSelectBlock?.(added[0].id);
        }
    };

    const treeWithClipboard = {
        ...tree,
        copyBlock(id: string) {
            const block = findBlock(value, id);

            if (block) {
                void navigator.clipboard
                    ?.writeText(blocksToClipboard([block]))
                    .then(() => tree.announce('Block copied.'));
            }
        },
        pasteAfter(id: string) {
            setCursorBlockId(id);
            void navigator.clipboard?.readText().then((text) => {
                const place = locateBlock(value, id);
                const pasted = blocksFromClipboard(text);

                if (!place || !pasted) {
                    tree.announce('There are no copied blocks to paste.');

                    return;
                }

                onChange(
                    insertBlocks(
                        value,
                        place.parentId,
                        place.index + 1,
                        pasted,
                    ),
                );
                tree.announce('Blocks pasted.');
            });
        },
    };

    // Runs the registered keyboard shortcuts, like Alt+Shift+ArrowUp to move a block.
    const runShortcut = (event: React.KeyboardEvent) => {
        const shortcut = builder.shortcuts
            .all()
            .find(
                (item) =>
                    (!item.feature || featureEnabled(editor, item.feature)) &&
                    matchesShortcut(event, item.keys),
            );

        if (
            shortcut &&
            !event.defaultPrevented &&
            (shortcut.inFields || !inTextField(event.target))
        ) {
            event.preventDefault();
            shortcut.run({
                blocks: value,
                selectedId: cursorBlockId,
                setBlocks: onChange,
                move: tree.move,
                undo: undoChange,
                redo: redoChange,
            });
        }
    };

    // Header buttons add the block under the block that has the cursor.
    const insertFromToolbar = (definition: BlockTypeDefinition) => {
        const block = definition.create();
        onChange(insertBlockAfter(value, cursorBlockId, block));
        setCursorBlockId(block.id);
        setFocusRequestId(
            TEXT_BLOCK_TYPES.includes(block.type) ? block.id : null,
        );
    };

    // A pattern adds its blocks, with new ids, under the block that has the cursor.
    const insertPattern = (pattern: BlockPattern) => {
        const added = patternToBlocks(pattern);

        if (added.length === 0) {
            return;
        }

        onChange(insertBlocksAfter(value, cursorBlockId, added));
        setCursorBlockId(added[added.length - 1].id);
        setFocusRequestId(null);
    };

    return (
        <TreeContext.Provider value={treeWithClipboard}>
            <SelectBlockContext.Provider value={onSelectBlock ?? null}>
                <ActiveEditorContext.Provider value={reportEditor}>
                    <ShortcodeDefinitionsContext.Provider value={pluginBlocks}>
                        <div
                            className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-950"
                            data-test="block-editor"
                            onKeyDown={runShortcut}
                            onCopy={(event) => {
                                if (
                                    !code &&
                                    !inTextField(event.target) &&
                                    copySelected(event.clipboardData)
                                ) {
                                    event.preventDefault();
                                }
                            }}
                            onPaste={(event) => {
                                const text =
                                    event.clipboardData.getData(BLOCKS_MIME) ||
                                    event.clipboardData.getData('text/plain');

                                if (
                                    !code &&
                                    !inTextField(event.target) &&
                                    pasteText(text)
                                ) {
                                    event.preventDefault();
                                }
                            }}
                        >
                            <div
                                ref={toolbarRef}
                                role="toolbar"
                                aria-label="Editor"
                                {...({ focusgroup: 'toolbar wrap' } as object)}
                                className="sticky top-0 z-20 flex [scrollbar-width:none] items-center gap-1 overflow-x-auto rounded-t-lg border-b border-zinc-200 bg-white/95 px-2 py-1.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95"
                            >
                                {history && (
                                    <>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="size-8 shrink-0 p-0"
                                            aria-label="Undo"
                                            title="Undo"
                                            disabled={
                                                log.past.length === 0 ||
                                                code !== null
                                            }
                                            onClick={undoChange}
                                        >
                                            <Undo2 />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="size-8 shrink-0 p-0"
                                            aria-label="Redo"
                                            title="Redo"
                                            disabled={
                                                log.future.length === 0 ||
                                                code !== null
                                            }
                                            onClick={redoChange}
                                        >
                                            <Redo2 />
                                        </Button>
                                        <ToolbarSeparator />
                                    </>
                                )}
                                {featureEnabled(editor, 'code_editor') && (
                                    <ModeSwitch
                                        mode={code ? 'code' : 'visual'}
                                        busy={code?.busy ?? false}
                                        onChange={(mode) =>
                                            void switchMode(mode)
                                        }
                                    />
                                )}
                                {!code &&
                                    featureEnabled(editor, 'add_panel') && (
                                        <PanelToggle
                                            label="Add blocks"
                                            icon={Plus}
                                            pressed={panel === 'add'}
                                            controls={panelId}
                                            onClick={() =>
                                                setPanel(
                                                    panel === 'add'
                                                        ? null
                                                        : 'add',
                                                )
                                            }
                                        />
                                    )}
                                {!code &&
                                    featureEnabled(editor, 'list_view') && (
                                        <PanelToggle
                                            label="Outline"
                                            icon={ListTree}
                                            pressed={panel === 'outline'}
                                            controls={panelId}
                                            onClick={() =>
                                                setPanel(
                                                    panel === 'outline'
                                                        ? null
                                                        : 'outline',
                                                )
                                            }
                                        />
                                    )}
                                {!code &&
                                    builder.toolbarButtons
                                        .all()
                                        .filter(
                                            (button) =>
                                                !button.feature ||
                                                featureEnabled(
                                                    editor,
                                                    button.feature,
                                                ),
                                        )
                                        .map((button) => {
                                            const Icon = button.icon;

                                            return (
                                                <Button
                                                    key={button.name}
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 shrink-0 px-2"
                                                    onClick={() =>
                                                        button.run({
                                                            blocks: value,
                                                            selectedId:
                                                                cursorBlockId,
                                                            setBlocks: onChange,
                                                        })
                                                    }
                                                >
                                                    <Icon />
                                                    {button.label}
                                                </Button>
                                            );
                                        })}
                                {!code && (
                                    <>
                                        <ToolbarSeparator />
                                        <MarkToolbar editor={activeEditor} />
                                        <ToolbarSeparator />
                                        <InsertToolbar
                                            types={types}
                                            onInsert={insertFromToolbar}
                                        />
                                        {patterns.length > 0 && (
                                            <>
                                                <ToolbarSeparator className="ml-auto" />
                                                <div className="shrink-0">
                                                    <PatternPicker
                                                        patterns={patterns}
                                                        onInsert={insertPattern}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                            {panel !== null && (
                                <aside
                                    id={panelId}
                                    aria-label={
                                        panel === 'add'
                                            ? 'Add blocks'
                                            : 'Outline'
                                    }
                                    className="fixed inset-y-0 left-0 z-40 flex w-[min(20rem,100vw)] flex-col gap-3 border-r bg-background p-4 pt-16 shadow-lg"
                                    onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                            setPanel(null);
                                        }
                                    }}
                                >
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-sm font-semibold">
                                            {panel === 'add'
                                                ? 'Add blocks'
                                                : 'Outline'}
                                        </h2>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setPanel(null)}
                                        >
                                            <X />
                                            Close
                                        </Button>
                                    </div>
                                    {panel === 'add' ? (
                                        <AddPanel
                                            types={types}
                                            patterns={patterns}
                                            editor={editor}
                                            onInsert={insertFromPanel}
                                        />
                                    ) : (
                                        <div className="min-h-0 flex-1 overflow-y-auto">
                                            <OutlineView
                                                selectedId={cursorBlockId}
                                                onSelect={(id) => {
                                                    setCursorBlockId(id);
                                                    onSelectBlock?.(id);
                                                }}
                                            />
                                        </div>
                                    )}
                                </aside>
                            )}
                            <p aria-live="polite" className="sr-only">
                                {tree.message}
                            </p>
                            <div className="px-2 py-4 sm:px-4">
                                {code ? (
                                    <CodeMode state={code} onChange={setCode} />
                                ) : (
                                    <BlockList
                                        value={value}
                                        onChange={onChange}
                                        types={types}
                                        onBlockFocus={setCursorBlockId}
                                        focusRequestId={focusRequestId}
                                    />
                                )}
                            </div>
                        </div>
                    </ShortcodeDefinitionsContext.Provider>
                </ActiveEditorContext.Provider>
            </SelectBlockContext.Provider>
        </TreeContext.Provider>
    );
}

// Visual and Code buttons; the pressed one is the current view.
function ModeSwitch({
    mode,
    busy,
    onChange,
}: {
    mode: 'visual' | 'code';
    busy: boolean;
    onChange: (mode: 'visual' | 'code') => void;
}) {
    return (
        <div
            role="group"
            aria-label="Editor view"
            className="flex shrink-0 rounded-md bg-muted p-0.5"
        >
            {(['visual', 'code'] as const).map((item) => (
                <button
                    key={item}
                    type="button"
                    aria-pressed={mode === item}
                    disabled={busy}
                    onClick={() => mode !== item && onChange(item)}
                    className="rounded px-2.5 py-1 text-sm text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                >
                    {item === 'visual' ? 'Visual' : 'Code'}
                </button>
            ))}
        </div>
    );
}

// A toolbar button that opens or closes a side panel.
function PanelToggle({
    label,
    icon: Icon,
    pressed,
    controls,
    onClick,
}: {
    label: string;
    icon: LucideIcon;
    pressed: boolean;
    controls: string;
    onClick: () => void;
}) {
    return (
        <Button
            type="button"
            variant={pressed ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={pressed}
            aria-controls={controls}
            onClick={onClick}
            className="h-8 shrink-0 px-2"
        >
            <Icon />
            {label}
        </Button>
    );
}

// A thin vertical line between groups of the editor toolbar.
function ToolbarSeparator({ className }: { className?: string }) {
    return (
        <span
            role="separator"
            aria-orientation="vertical"
            className={cn(
                'mx-1 h-5 w-0 shrink-0 border-l border-zinc-200 dark:border-zinc-800',
                className,
            )}
        />
    );
}

// A dropdown with every block type, used to append a block inside a column.
function AddBlockMenu({
    types,
    onAdd,
    label = 'Add block',
}: {
    types: BlockTypeDefinition[];
    onAdd: (definition: BlockTypeDefinition) => void;
    label?: string;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                    <Plus />
                    {label}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-96 w-60">
                {types.map((definition) => {
                    const Icon = definition.icon;

                    return (
                        <DropdownMenuItem
                            key={definition.type}
                            onSelect={() => onAdd(definition)}
                        >
                            <Icon />
                            {definition.label}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// A list of blocks with drag to reorder, the slash menu and keyboard flow between text blocks.
function BlockList({
    value,
    onChange,
    types,
    onBlockFocus,
    focusRequestId = null,
    parentId = null,
}: NestedBlockEditorProps & {
    parentId?: string | null;
    onBlockFocus?: (id: string) => void;
    focusRequestId?: string | null;
}) {
    const tree = useTree();
    const drag = useSyncExternalStore(
        dragState.subscribe,
        dragState.get,
        dragState.get,
    );
    const reportEditor = useContext(ActiveEditorContext);
    const selectBlock = useContext(SelectBlockContext);
    const [focusId, setFocusId] = useState<string | null>(null);
    const [slashIndex, setSlashIndex] = useState(0);
    const [dismissedSlash, setDismissedSlash] = useState<string | null>(null);

    const replace = (index: number, block: Block) =>
        onChange(value.map((item, i) => (i === index ? block : item)));

    const insertAt = (index: number, block: Block) => {
        const next = [...value];
        next.splice(index, 0, block);
        onChange(next);

        if (TEXT_BLOCK_TYPES.includes(block.type)) {
            setFocusId(block.id);
        }
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
        const previous = value
            .slice(0, index)
            .reverse()
            .find((block) => TEXT_BLOCK_TYPES.includes(block.type));
        setFocusId(previous?.id ?? null);
    };

    const move = (from: number, to: number) =>
        onChange(moveItem(value, from, to));

    const chooseFromSlash = (
        index: number,
        definition: BlockTypeDefinition,
    ) => {
        const block = definition.create();
        replace(index, block);
        setSlashIndex(0);
        setFocusId(TEXT_BLOCK_TYPES.includes(block.type) ? block.id : null);
    };

    // Shows the drop marker for a spot in this list, when the dragged blocks may go there.
    const pointAt = (event: DragEvent, spot: DropSpot) => {
        const payload = dragState.get().payload;

        if (!payload || !tree || !tree.accepts(payload, parentId)) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        const place =
            payload.kind === 'move'
                ? locateBlock(tree.blocks, payload.id)
                : null;
        const noMove =
            place !== null &&
            place.parentId === parentId &&
            (spot.index === place.index || spot.index === place.index + 1);
        dragState.point(noMove ? null : spot);
    };

    const dropHere = (event: DragEvent) => {
        const { payload, spot } = dragState.get();

        if (!payload || !tree) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        if (spot) {
            tree.drop(payload, spot);
        }

        dragState.end();
    };

    if (value.length === 0 && parentId !== null) {
        const active =
            drag.spot?.parentId === parentId && drag.spot.rowId === null;

        return (
            <div
                onDragOver={(event) =>
                    pointAt(event, {
                        parentId,
                        index: 0,
                        rowId: null,
                        edge: 'inside',
                    })
                }
                onDrop={dropHere}
                className={cn(
                    'flex min-h-12 items-center justify-center rounded-md border border-dashed px-2 text-center text-xs text-muted-foreground',
                    active && 'border-primary bg-primary/5 text-foreground',
                )}
            >
                {drag.payload ? 'Drop here' : 'Empty. Drag blocks here.'}
            </div>
        );
    }

    if (value.length === 0) {
        return (
            <button
                onDragOver={(event) =>
                    pointAt(event, {
                        parentId,
                        index: 0,
                        rowId: null,
                        edge: 'inside',
                    })
                }
                onDrop={dropHere}
                type="button"
                onClick={() => insertAt(0, BLOCK_TYPES[0].create())}
                className="flex min-h-10 w-full items-center rounded-md px-2 text-left text-muted-foreground hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
                Start writing, or type / to choose a block
            </button>
        );
    }

    return (
        <div className="space-y-1">
            {value.map((block, index) => {
                const query = slashQuery(block);
                const slashOpen =
                    query !== null && dismissedSlash !== `${block.id}:${query}`;
                const matches = slashOpen ? searchBlockTypes(query, types) : [];
                const definition = findBlockType(block.type, types);
                const isText = TEXT_BLOCK_TYPES.includes(block.type);

                const keys = {
                    onEnter: () => {
                        if (slashOpen) {
                            if (matches[slashIndex]) {
                                chooseFromSlash(index, matches[slashIndex]);
                            }

                            return true;
                        }

                        insertAt(index + 1, BLOCK_TYPES[0].create());

                        return true;
                    },
                    onBackspaceEmpty: () => {
                        if (value.length === 1 && block.type === 'paragraph') {
                            return false;
                        }

                        remove(index);

                        return true;
                    },
                    onArrowUp: () => {
                        if (!slashOpen) {
                            return false;
                        }

                        setSlashIndex((current) =>
                            current <= 0 ? matches.length - 1 : current - 1,
                        );

                        return true;
                    },
                    onArrowDown: () => {
                        if (!slashOpen) {
                            return false;
                        }

                        setSlashIndex((current) =>
                            current >= matches.length - 1 ? 0 : current + 1,
                        );

                        return true;
                    },
                    onEscape: () => {
                        if (!slashOpen) {
                            return false;
                        }

                        setDismissedSlash(`${block.id}:${query}`);

                        return true;
                    },
                };

                const TextFields = builder.blocks.get(block.type)?.textEdit;
                const OtherFields = builder.blocks.get(block.type)?.edit;

                return (
                    <div
                        key={block.id}
                        data-block-id={block.id}
                        onFocusCapture={() => {
                            onBlockFocus?.(block.id);
                            selectBlock?.(block.id);
                        }}
                        onPointerDownCapture={() => {
                            onBlockFocus?.(block.id);
                            selectBlock?.(block.id);
                        }}
                        onDragOver={(event) => {
                            const box =
                                event.currentTarget.getBoundingClientRect();
                            const edge = edgeFromPointer(
                                event.clientY,
                                box,
                                false,
                            );
                            pointAt(event, {
                                parentId,
                                index: index + (edge === 'after' ? 1 : 0),
                                rowId: block.id,
                                edge,
                            });
                        }}
                        onDrop={dropHere}
                        className={cn(
                            'group relative flex gap-1 rounded-md py-1',
                            drag.payload?.kind === 'move' &&
                                drag.payload.id === block.id &&
                                'opacity-40',
                            drag.spot?.rowId === block.id &&
                                (drag.spot.edge === 'after'
                                    ? 'shadow-[0_2px_0_0_var(--color-blue-600)]'
                                    : 'shadow-[0_-2px_0_0_var(--color-blue-600)]'),
                        )}
                    >
                        <div className="flex shrink-0 items-start gap-0.5 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                            <button
                                type="button"
                                draggable
                                data-drag-handle
                                aria-label={`Drag to move ${definition?.label ?? block.type} block`}
                                onDragStart={(event) => {
                                    event.stopPropagation();
                                    event.dataTransfer.effectAllowed = 'move';
                                    event.dataTransfer.setData(
                                        DRAG_MIME,
                                        block.id,
                                    );
                                    dragState.start({
                                        kind: 'move',
                                        id: block.id,
                                        type: block.type,
                                    });
                                }}
                                onDragEnd={() => dragState.end()}
                                className="flex size-7 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-zinc-100 hover:text-zinc-700 active:cursor-grabbing dark:hover:bg-zinc-800"
                            >
                                <GripVertical className="size-4" />
                            </button>
                            <BlockMenu
                                label={definition?.label ?? block.type}
                                isFirst={index === 0}
                                isLast={index === value.length - 1}
                                onMoveUp={() => move(index, index - 1)}
                                onMoveDown={() => move(index, index + 1)}
                                onMoveInto={
                                    tree?.canMove(block.id, 'into')
                                        ? () => tree.move(block.id, 'into')
                                        : undefined
                                }
                                onMoveOut={
                                    tree?.canMove(block.id, 'out')
                                        ? () => tree.move(block.id, 'out')
                                        : undefined
                                }
                                onCopy={() => tree?.copyBlock?.(block.id)}
                                onPaste={() => tree?.pasteAfter?.(block.id)}
                                onDuplicate={() =>
                                    insertAt(index + 1, cloneBlock(block))
                                }
                                onRemove={() => remove(index)}
                            />
                        </div>
                        <div className="relative min-w-0 flex-1">
                            {isText && TextFields ? (
                                <TextFields
                                    block={block}
                                    onChange={(next) => {
                                        replace(index, next);

                                        if (slashQuery(next) !== query) {
                                            setSlashIndex(0);
                                        }
                                    }}
                                    autoFocus={
                                        focusId === block.id ||
                                        focusRequestId === block.id
                                    }
                                    onFocus={(editor) => reportEditor?.(editor)}
                                    {...keys}
                                />
                            ) : (
                                <BlockCard
                                    definition={definition}
                                    type={block.type}
                                >
                                    {block.type === 'columns' ? (
                                        <ColumnsBlockFields
                                            block={block}
                                            onChange={(next) =>
                                                replace(index, next)
                                            }
                                            types={types}
                                        />
                                    ) : definition?.fields ? (
                                        <>
                                            <PluginBlockFields
                                                block={block}
                                                fields={definition.fields}
                                                onChange={(next) =>
                                                    replace(index, next)
                                                }
                                            />
                                            {definition.acceptsChildren && (
                                                <ChildBlocksFields
                                                    block={block}
                                                    onChange={(next) =>
                                                        replace(index, next)
                                                    }
                                                    types={types}
                                                />
                                            )}
                                        </>
                                    ) : OtherFields ? (
                                        <>
                                            <OtherFields
                                                block={block}
                                                onChange={(next) =>
                                                    replace(index, next)
                                                }
                                            />
                                            {builder.blocks.get(block.type)
                                                ?.acceptsChildren && (
                                                <ChildBlocksFields
                                                    block={block}
                                                    onChange={(next) =>
                                                        replace(index, next)
                                                    }
                                                    types={types}
                                                />
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            This block type can not be edited
                                            here.
                                        </p>
                                    )}
                                </BlockCard>
                            )}
                            {slashOpen && (
                                <SlashMenu
                                    items={matches}
                                    activeIndex={Math.min(
                                        slashIndex,
                                        matches.length - 1,
                                    )}
                                    onHover={setSlashIndex}
                                    onSelect={(item) =>
                                        chooseFromSlash(index, item)
                                    }
                                />
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// A titled frame around blocks that are not plain text.
function BlockCard({
    definition,
    type,
    children,
}: {
    definition: BlockTypeDefinition | undefined;
    type: string;
    children: React.ReactNode;
}) {
    const Icon = definition?.icon;

    return (
        <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {Icon && <Icon className="size-3.5" />}
                {definition?.label ?? type}
            </div>
            {children}
        </div>
    );
}

// Move, duplicate and delete actions for one block. Also works with the keyboard.
function BlockMenu({
    label,
    isFirst,
    isLast,
    onMoveUp,
    onMoveDown,
    onMoveInto,
    onMoveOut,
    onCopy,
    onPaste,
    onDuplicate,
    onRemove,
}: {
    label: string;
    isFirst: boolean;
    isLast: boolean;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onMoveInto?: () => void;
    onMoveOut?: () => void;
    onCopy?: () => void;
    onPaste?: () => void;
    onDuplicate: () => void;
    onRemove: () => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`${label} block options`}
                    className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                >
                    <MoreHorizontal className="size-4" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuItem disabled={isFirst} onSelect={onMoveUp}>
                    <ArrowUp /> Move up
                </DropdownMenuItem>
                <DropdownMenuItem disabled={isLast} onSelect={onMoveDown}>
                    <ArrowDown /> Move down
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!onMoveInto} onSelect={onMoveInto}>
                    <ArrowRight /> {MOVE_LABELS.into}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!onMoveOut} onSelect={onMoveOut}>
                    <ArrowLeft /> {MOVE_LABELS.out}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onDuplicate}>
                    <Copy /> Duplicate
                </DropdownMenuItem>
                {onCopy && (
                    <DropdownMenuItem onSelect={onCopy}>
                        <ClipboardCopy /> Copy block
                    </DropdownMenuItem>
                )}
                {onPaste && (
                    <DropdownMenuItem onSelect={onPaste}>
                        <ClipboardPaste /> Paste after this block
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={onRemove}>
                    <Trash2 /> Delete
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// The inner blocks of a plugin block that holds children, like a members only box.
function ChildBlocksFields({
    block,
    onChange,
    types = [],
}: BlockFieldProps & { types?: BlockTypeDefinition[] }) {
    // Plugin boxes keep simple content; other containers follow the drop rules.
    const innerTypes = builder.blocks.get(block.type)?.fields
        ? types.filter(
              (type) => !type.acceptsChildren && type.type !== 'columns',
          )
        : types.filter((type) => canDrop(block.type, type.type));
    const children = block.children ?? [];

    return (
        <div className="mt-3 grid gap-2 rounded-md border border-dashed border-zinc-200 p-2 dark:border-zinc-800">
            <BlockList
                parentId={block.id}
                value={children}
                types={innerTypes}
                onChange={(next) => onChange({ ...block, children: next })}
            />
            <div>
                <AddBlockMenu
                    label="Add inside"
                    types={innerTypes}
                    onAdd={(definition) =>
                        onChange({
                            ...block,
                            children: [...children, definition.create()],
                        })
                    }
                />
            </div>
        </div>
    );
}

// Columns side by side. Each column holds its own list of blocks.
function ColumnsBlockFields({
    block,
    onChange,
    types = [],
}: BlockFieldProps & { types?: BlockTypeDefinition[] }) {
    const columns = (block.children ?? []).filter(
        (child) => child.type === 'column',
    );
    const innerTypes = types.filter((type) => type.type !== 'columns');

    const setColumns = (next: Block[]) =>
        onChange({ ...block, children: next });

    return (
        <div className="grid gap-2">
            <div
                className="grid gap-3 md:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
                style={
                    {
                        '--columns': Math.max(1, columns.length),
                    } as React.CSSProperties
                }
            >
                {columns.map((column, index) => (
                    <div
                        key={column.id}
                        className="min-w-0 rounded-md border border-dashed border-zinc-200 p-2 dark:border-zinc-800"
                    >
                        <BlockList
                            parentId={column.id}
                            value={column.children ?? []}
                            types={innerTypes}
                            onChange={(children) =>
                                setColumns(
                                    columns.map((item, i) =>
                                        i === index
                                            ? { ...item, children }
                                            : item,
                                    ),
                                )
                            }
                        />
                        <div className="mt-2">
                            <AddBlockMenu
                                label="Add"
                                types={innerTypes}
                                onAdd={(definition) =>
                                    setColumns(
                                        columns.map((item, i) =>
                                            i === index
                                                ? {
                                                      ...item,
                                                      children: [
                                                          ...(item.children ??
                                                              []),
                                                          definition.create(),
                                                      ],
                                                  }
                                                : item,
                                        ),
                                    )
                                }
                            />
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={columns.length >= MAX_COLUMNS}
                    onClick={() => setColumns([...columns, createColumn()])}
                >
                    <Plus /> Column
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={columns.length <= 1}
                    onClick={() => setColumns(columns.slice(0, -1))}
                >
                    Remove last column
                </Button>
            </div>
        </div>
    );
}

export default BlockEditor;
