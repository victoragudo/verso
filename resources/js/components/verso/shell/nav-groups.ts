import type { VersoNavGroup, VersoNavItem } from '@/types';

export type NavSection = {
    group: VersoNavGroup;
    label: string | null;
    items: VersoNavItem[];
};

const groupLabels: Record<VersoNavGroup, string | null> = {
    main: null,
    content: 'Content',
    site: 'Site',
    settings: 'Settings',
};

const groupOrder: VersoNavGroup[] = ['main', 'content', 'site', 'settings'];

// Splits the flat nav list into sidebar sections, keeping the server order.
export function groupNavItems(items: VersoNavItem[]): NavSection[] {
    return groupOrder
        .map((group) => ({
            group,
            label: groupLabels[group],
            items: items.filter((item) => (item.group ?? 'content') === group),
        }))
        .filter((section) => section.items.length > 0);
}

function pathOf(href: string): string {
    return href.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

// Finds the nav item for the current path: the longest link that matches.
export function activeNavKey(
    items: VersoNavItem[],
    currentPath: string,
): string | null {
    const current = pathOf(currentPath);
    let best: { key: string; length: number } | null = null;

    for (const item of items) {
        const path = pathOf(item.href);
        const matches =
            current === path ||
            (item.group !== 'main' && current.startsWith(`${path}/`));

        if (matches && (best === null || path.length > best.length)) {
            best = { key: item.key, length: path.length };
        }
    }

    return best?.key ?? null;
}
