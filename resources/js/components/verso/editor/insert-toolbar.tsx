import { Button } from '@/components/ui/button';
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

// Header buttons that add one block of each type to the end of the content.
export function InsertToolbar({ types, onInsert }: InsertToolbarProps) {
    return (
        <TooltipProvider delayDuration={200}>
            <div
                role="toolbar"
                aria-label="Insert block"
                className="flex flex-wrap items-center gap-0.5"
            >
                {types.map((definition) => {
                    const Icon = definition.icon;
                    const label = `Insert ${definition.label.toLowerCase()}`;

                    return (
                        <Tooltip key={definition.type}>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={label}
                                    data-test={`insert-${definition.type}`}
                                    className="size-8 p-0 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onClick={() => onInsert(definition)}
                                >
                                    <Icon />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                {definition.label}
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </TooltipProvider>
    );
}

export default InsertToolbar;
