import { router, usePage } from '@inertiajs/react';
import { CornerDownLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { VersoIcon } from '@/components/verso/icons';
import { cn } from '@/lib/utils';
import { edit as profile } from '@/routes/profile';
import type { VersoNavItem } from '@/types';
import { groupNavItems } from './nav-groups';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCloseAutoFocus?: (event: Event) => void;
};

type Command = {
    key: string;
    label: string;
    section: string;
    href: string;
    icon: string;
};

const extraCommands: Command[] = [
    {
        key: 'account.profile',
        label: 'Your profile',
        section: 'Account',
        href: profile().url,
        icon: 'users',
    },
];

function toCommands(items: VersoNavItem[]): Command[] {
    return groupNavItems(items).flatMap((section) =>
        section.items.map((item) => ({
            key: item.key,
            label: item.label,
            section: section.label ?? 'General',
            href: item.href,
            icon: item.icon,
        })),
    );
}

// Opens the command menu with Cmd+K or Ctrl+K from anywhere in the admin.
export function useCommandShortcut(onOpen: () => void) {
    useEffect(() => {
        const handler = (event: globalThis.KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                onOpen();
            }
        };

        window.addEventListener('keydown', handler);

        return () => window.removeEventListener('keydown', handler);
    }, [onOpen]);
}

// Search box that jumps to any admin page the user can see.
export function CommandMenu({ open, onOpenChange, onCloseAutoFocus }: Props) {
    const { versoNav } = usePage().props;
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const listRef = useRef<HTMLUListElement>(null);

    const commands = useMemo(
        () => [...toCommands(versoNav), ...extraCommands],
        [versoNav],
    );

    const results = useMemo(() => {
        const needle = query.trim().toLowerCase();

        if (needle === '') {
            return commands;
        }

        return commands.filter((command) =>
            `${command.label} ${command.section}`
                .toLowerCase()
                .includes(needle),
        );
    }, [commands, query]);

    const changeOpen = (next: boolean) => {
        if (!next) {
            setQuery('');
            setActiveIndex(0);
        }

        onOpenChange(next);
    };

    const go = (command: Command) => {
        changeOpen(false);
        router.visit(command.href);
    };

    const moveTo = (index: number) => {
        const count = results.length;

        if (count === 0) {
            return;
        }

        const next = (index + count) % count;
        setActiveIndex(next);
        listRef.current
            ?.querySelector(`[data-index="${next}"]`)
            ?.scrollIntoView({ block: 'nearest' });
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            moveTo(activeIndex + 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            moveTo(activeIndex - 1);
        } else if (event.key === 'Enter' && results[activeIndex]) {
            event.preventDefault();
            go(results[activeIndex]);
        }
    };

    return (
        <Dialog open={open} onOpenChange={changeOpen}>
            <DialogContent
                onCloseAutoFocus={onCloseAutoFocus}
                className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 text-[clamp(0.875rem,0.78rem+0.22vw,1.125rem)] sm:max-w-[clamp(32rem,40vw,60rem)] [&>button:last-child]:hidden"
            >
                <DialogTitle className="sr-only">
                    Search admin pages
                </DialogTitle>
                <DialogDescription className="sr-only">
                    Type to filter, use the arrow keys to move and Enter to
                    open.
                </DialogDescription>
                <div className="flex items-center gap-2 border-b px-4">
                    <VersoIcon
                        name="search"
                        size={18}
                        className="shrink-0 text-muted-foreground"
                    />
                    <input
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        onKeyDown={onKeyDown}
                        placeholder="Search pages"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls="verso-command-list"
                        aria-activedescendant={
                            results[activeIndex]
                                ? `verso-command-${results[activeIndex].key}`
                                : undefined
                        }
                        className="h-[clamp(3rem,2.6rem+1vw,4rem)] w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-[1em]"
                    />
                    <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline">
                        Esc
                    </kbd>
                </div>
                <ul
                    ref={listRef}
                    id="verso-command-list"
                    role="listbox"
                    className="max-h-[clamp(20rem,60dvh,48rem)] overflow-y-auto overscroll-contain p-2"
                >
                    {results.length === 0 && (
                        <li className="px-3 py-8 text-center text-sm text-muted-foreground">
                            No pages match “{query}”.
                        </li>
                    )}
                    {results.map((command, index) => {
                        const showSection =
                            index === 0 ||
                            results[index - 1].section !== command.section;
                        const isActive = index === activeIndex;

                        return (
                            <li key={command.key} role="presentation">
                                {showSection && (
                                    <p className="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        {command.section}
                                    </p>
                                )}
                                <div
                                    id={`verso-command-${command.key}`}
                                    role="option"
                                    aria-selected={isActive}
                                    data-index={index}
                                    onMouseMove={() => setActiveIndex(index)}
                                    onClick={() => go(command)}
                                    className={cn(
                                        'flex min-h-[clamp(2.5rem,2.2rem+0.6vw,3.25rem)] cursor-pointer items-center gap-3 rounded-md px-2',
                                        isActive
                                            ? 'bg-accent text-foreground'
                                            : 'text-body',
                                    )}
                                >
                                    <VersoIcon
                                        name={command.icon}
                                        size={18}
                                        className={
                                            isActive
                                                ? 'text-brand'
                                                : 'text-muted-foreground'
                                        }
                                    />
                                    <span className="flex-1 truncate">
                                        {command.label}
                                    </span>
                                    {isActive && (
                                        <CornerDownLeft className="size-3.5 text-muted-foreground" />
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
