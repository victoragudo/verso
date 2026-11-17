import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import type { BlockTypeDefinition } from './block-types';

type InsertToolbarProps = {
    types: BlockTypeDefinition[];
    onInsert: (definition: BlockTypeDefinition) => void;
};

// Block types that get their own button; every other type goes to the "More blocks" menu.
export const PRIMARY_BLOCK_TYPES = [
    'paragraph',
    'heading',
    'list',
    'quote',
    'image',
    'gallery',
    'embed',
];

// Shared look of every icon button in the editor toolbar.
export const TOOLBAR_BUTTON_CLASS =
    'size-8 shrink-0 p-0 text-zinc-600 hover:text-zinc-900 pointer-coarse:size-10 dark:text-zinc-400 dark:hover:text-zinc-100';

// Splits block types into toolbar buttons and the overflow menu, keeping their order.
export function splitBlockTypes(types: BlockTypeDefinition[]): {
    primary: BlockTypeDefinition[];
    core: BlockTypeDefinition[];
    plugins: BlockTypeDefinition[];
} {
    return {
        primary: types.filter((type) =>
            PRIMARY_BLOCK_TYPES.includes(type.type),
        ),
        core: types.filter(
            (type) => !PRIMARY_BLOCK_TYPES.includes(type.type) && !type.fields,
        ),
        plugins: types.filter(
            (type) => !PRIMARY_BLOCK_TYPES.includes(type.type) && type.fields,
        ),
    };
}

// Header buttons that add a block under the cursor, with the less common blocks in a menu.
export function InsertToolbar({ types, onInsert }: InsertToolbarProps) {
    const { primary, core, plugins } = splitBlockTypes(types);

    const menuItem = (definition: BlockTypeDefinition) => {
        const Icon = definition.icon;

        return (
            <DropdownMenuItem
                key={definition.type}
                data-test={`insert-${definition.type}`}
                onSelect={() => onInsert(definition)}
            >
                <Icon aria-hidden="true" />
                {definition.label}
            </DropdownMenuItem>
        );
    };

    return (
        <TooltipProvider delayDuration={300}>
            <div
                role="group"
                aria-label="Insert block"
                className="flex shrink-0 items-center gap-0.5"
            >
                {primary.map((definition) => {
                    const Icon = definition.icon;

                    return (
                        <Tooltip key={definition.type}>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Insert ${definition.label.toLowerCase()}`}
                                    data-test={`insert-${definition.type}`}
                                    className={TOOLBAR_BUTTON_CLASS}
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onClick={() => onInsert(definition)}
                                >
                                    <Icon aria-hidden="true" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                {definition.label}
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
                {core.length + plugins.length > 0 && (
                    <DropdownMenu>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-label="More blocks"
                                        data-test="insert-more"
                                        className={TOOLBAR_BUTTON_CLASS}
                                        onMouseDown={(event) =>
                                            event.preventDefault()
                                        }
                                    >
                                        <EllipsisVertical aria-hidden="true" />
                                    </Button>
                                </DropdownMenuTrigger>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                More blocks
                            </TooltipContent>
                        </Tooltip>
                        <DropdownMenuContent
                            align="start"
                            className="max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-56"
                            onCloseAutoFocus={(event) => event.preventDefault()}
                        >
                            {core.map(menuItem)}
                            {plugins.length > 0 && (
                                <>
                                    {core.length > 0 && (
                                        <DropdownMenuSeparator />
                                    )}
                                    <DropdownMenuLabel className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
                                        Plugins
                                    </DropdownMenuLabel>
                                    {plugins.map(menuItem)}
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </TooltipProvider>
    );
}

export default InsertToolbar;
