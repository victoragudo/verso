import type { Editor } from '@tiptap/react';
import {
    ArrowDown,
    ArrowUp,
    Copy,
    GripVertical,
    MoreHorizontal,
    Plus,
    Trash2,
} from 'lucide-react';
import {
    createContext,
    type DragEvent,
    useContext,
    useId,
    useRef,
    useState,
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
    pluginBlockTypes,
    searchBlockTypes,
    TEXT_BLOCK_TYPES,
} from './block-types';
import { EmbedBlockFields } from './blocks/embed-block';
import {
    GalleryBlockFields,
    ImageBlockFields,
    VideoBlockFields,
} from './blocks/media-blocks';
import { PluginBlockFields } from './blocks/plugin-block';
import type { BlockFieldProps } from './blocks/shared';
import {
    ButtonBlockFields,
    CodeBlockFields,
    HtmlBlockFields,
    SeparatorBlockFields,
} from './blocks/simple-blocks';
import { TableBlockFields } from './blocks/table-block';
import { InsertToolbar } from './insert-toolbar';
import { PatternPicker } from './pattern-picker';
import { insertBlocksAfter, patternToBlocks } from './patterns';
import { MarkToolbar } from './mark-toolbar';
import { SlashMenu } from './slash-menu';
import {
    HeadingBlockFields,
    ListBlockFields,
    ParagraphBlockFields,
    QuoteBlockFields,
    type TextBlockProps,
} from './text-blocks';

// Block editor for entry content. Text blocks use Tiptap, other blocks use simple fields.
export type BlockEditorProps = {
    value: Block[];
    onChange: (blocks: Block[]) => void;
    pluginBlocks?: PluginBlockDefinition[];
    // Block patterns of the active theme, listed by the "Patterns" button.
    patterns?: BlockPattern[];
    // Called when another text block gets focus, so tools outside can read its selection.
    onActiveEditorChange?: (editor: Editor) => void;
};

type NestedBlockEditorProps = {
    value: Block[];
    onChange: (blocks: Block[]) => void;
    types: BlockTypeDefinition[];
};

type DropTarget = { index: number; after: boolean };

// Most columns a columns block can have.
const MAX_COLUMNS = 4;

const DRAG_TYPE = 'application/x-verso-block';

const TEXT_FIELDS: Record<string, (props: TextBlockProps) => React.ReactNode> =
    {
        paragraph: ParagraphBlockFields,
        heading: HeadingBlockFields,
        list: ListBlockFields,
        quote: QuoteBlockFields,
    };

const OTHER_FIELDS: Record<
    string,
    (props: BlockFieldProps) => React.ReactNode
> = {
    code: CodeBlockFields,
    image: ImageBlockFields,
    gallery: GalleryBlockFields,
    embed: EmbedBlockFields,
    video: VideoBlockFields,
    table: TableBlockFields,
    button: ButtonBlockFields,
    html: HtmlBlockFields,
    separator: SeparatorBlockFields,
    columns: ColumnsBlockFields,
};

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
    const types = [
        ...BLOCK_TYPES.filter((type) => type.type !== 'column'),
        ...pluginBlockTypes(pluginBlocks),
    ];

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
        <ActiveEditorContext.Provider value={reportEditor}>
            <ShortcodeDefinitionsContext.Provider value={pluginBlocks}>
                <div
                    className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-950"
                    data-test="block-editor"
                >
                    <div
                        ref={toolbarRef}
                        role="toolbar"
                        aria-label="Editor"
                        {...({ focusgroup: 'toolbar wrap' } as object)}
                        className="sticky top-0 z-20 flex [scrollbar-width:none] items-center gap-1 overflow-x-auto rounded-t-lg border-b border-zinc-200 bg-white/95 px-2 py-1.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95"
                    >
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
                    </div>
                    <div className="px-2 py-4 sm:px-4">
                        <BlockList
                            value={value}
                            onChange={onChange}
                            types={types}
                            onBlockFocus={setCursorBlockId}
                            focusRequestId={focusRequestId}
                        />
                    </div>
                </div>
            </ShortcodeDefinitionsContext.Provider>
        </ActiveEditorContext.Provider>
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
}: NestedBlockEditorProps & {
    onBlockFocus?: (id: string) => void;
    focusRequestId?: string | null;
}) {
    const listId = useId();
    const reportEditor = useContext(ActiveEditorContext);
    const [focusId, setFocusId] = useState<string | null>(null);
    const [slashIndex, setSlashIndex] = useState(0);
    const [dismissedSlash, setDismissedSlash] = useState<string | null>(null);
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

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

    const handleDrop = (event: DragEvent) => {
        event.preventDefault();

        if (dragIndex !== null && dropTarget !== null) {
            const target = dropTarget.index + (dropTarget.after ? 1 : 0);
            move(dragIndex, dragIndex < target ? target - 1 : target);
        }

        setDragIndex(null);
        setDropTarget(null);
    };

    if (value.length === 0) {
        return (
            <button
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

                const TextFields = TEXT_FIELDS[block.type];
                const OtherFields = OTHER_FIELDS[block.type];

                return (
                    <div
                        key={block.id}
                        onFocusCapture={() => onBlockFocus?.(block.id)}
                        onDragOver={(event) => {
                            if (
                                dragIndex === null ||
                                !event.dataTransfer.types.includes(DRAG_TYPE)
                            ) {
                                return;
                            }

                            event.preventDefault();
                            event.stopPropagation();
                            const box =
                                event.currentTarget.getBoundingClientRect();
                            setDropTarget({
                                index,
                                after: event.clientY > box.top + box.height / 2,
                            });
                        }}
                        onDrop={(event) => {
                            if (dragIndex !== null) {
                                event.stopPropagation();
                                handleDrop(event);
                            }
                        }}
                        className={cn(
                            'group relative flex gap-1 rounded-md py-1',
                            dragIndex === index && 'opacity-40',
                            dropTarget?.index === index &&
                                (dropTarget.after
                                    ? 'shadow-[0_2px_0_0_var(--color-blue-600)]'
                                    : 'shadow-[0_-2px_0_0_var(--color-blue-600)]'),
                        )}
                    >
                        <div className="flex shrink-0 items-start gap-0.5 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                            <button
                                type="button"
                                draggable
                                aria-label={`Drag to move ${definition?.label ?? block.type} block`}
                                onDragStart={(event) => {
                                    event.dataTransfer.effectAllowed = 'move';
                                    event.dataTransfer.setData(
                                        DRAG_TYPE,
                                        listId,
                                    );
                                    setDragIndex(index);
                                }}
                                onDragEnd={() => {
                                    setDragIndex(null);
                                    setDropTarget(null);
                                }}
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
                                        <OtherFields
                                            block={block}
                                            onChange={(next) =>
                                                replace(index, next)
                                            }
                                        />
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
    onDuplicate,
    onRemove,
}: {
    label: string;
    isFirst: boolean;
    isLast: boolean;
    onMoveUp: () => void;
    onMoveDown: () => void;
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
                <DropdownMenuItem onSelect={onDuplicate}>
                    <Copy /> Duplicate
                </DropdownMenuItem>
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
    const innerTypes = types.filter(
        (type) => !type.acceptsChildren && type.type !== 'columns',
    );
    const children = block.children ?? [];

    return (
        <div className="mt-3 grid gap-2 rounded-md border border-dashed border-zinc-200 p-2 dark:border-zinc-800">
            <BlockList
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
