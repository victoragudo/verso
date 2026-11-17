import type { DashboardPanel, DashboardStat, VersoNavItem } from '@/types';

// The dashboard in simple mode: only numbers and lists that lead to pages in the menu, with plain names.

// Plain names for dashboard parts whose usual name is technical, by key.
export const PLAIN_DASHBOARD_LABELS: Record<string, string> = {
    'recent-entries': 'Latest pages and posts',
    media: 'Photos and files',
    drafts: 'Not published yet',
};

export const PLAIN_EMPTY_TEXTS: Record<string, string> = {
    'recent-entries':
        'Nothing written yet. Your new pages and posts show here.',
};

function pathOf(href: string): string {
    return href.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

// True when the link leads to a page the menu shows, or when there is no link.
export function leadsToMenuPage(
    href: string | null,
    nav: VersoNavItem[],
): boolean {
    if (href === null) {
        return true;
    }

    const path = pathOf(href);

    return nav.some((item) => pathOf(item.href) === path);
}

// Numbers stay only when they open a page of the menu, so "Users" and other counts without a page go.
export function simpleStats(
    stats: DashboardStat[],
    nav: VersoNavItem[],
): DashboardStat[] {
    return stats
        .filter((stat) => stat.href !== null && leadsToMenuPage(stat.href, nav))
        .map((stat) => ({
            ...stat,
            label: PLAIN_DASHBOARD_LABELS[stat.key] ?? stat.label,
        }));
}

export function simplePanels(
    panels: DashboardPanel[],
    nav: VersoNavItem[],
): DashboardPanel[] {
    return panels
        .filter((panel) => leadsToMenuPage(panel.href, nav))
        .map((panel) => ({
            ...panel,
            label: PLAIN_DASHBOARD_LABELS[panel.key] ?? panel.label,
            emptyText: PLAIN_EMPTY_TEXTS[panel.key] ?? panel.emptyText,
        }));
}
