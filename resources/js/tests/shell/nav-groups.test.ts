import { describe, expect, it } from 'vitest';
import {
    activeNavKey,
    groupNavItems,
} from '@/components/verso/shell/nav-groups';
import type { VersoNavItem } from '@/types';

function item(
    key: string,
    href: string,
    group: VersoNavItem['group'],
): VersoNavItem {
    return { key, label: key, href, icon: key, group };
}

const nav: VersoNavItem[] = [
    item('settings', '/admin/settings', 'settings'),
    item('dashboard', '/admin', 'main'),
    item('posts', '/admin/entries/post', 'content'),
    item('categories', '/admin/terms/category', 'content'),
    item('menus', '/admin/menus', 'site'),
    item('redirects', '/admin/redirects', 'site'),
];

describe('groupNavItems', () => {
    it('puts sections in sidebar order and keeps the server order inside', () => {
        expect(
            groupNavItems(nav).map((section) => [
                section.group,
                section.label,
                section.items.map((entry) => entry.key),
            ]),
        ).toEqual([
            ['main', null, ['dashboard']],
            ['content', 'Content', ['posts', 'categories']],
            ['site', 'Site', ['menus', 'redirects']],
            ['settings', 'Settings', ['settings']],
        ]);
    });

    it('leaves out empty sections', () => {
        expect(groupNavItems([nav[2]]).map((section) => section.group)).toEqual(
            ['content'],
        );
    });

    it('puts items without a group in Content', () => {
        const loose = {
            ...item('newsletter', '/admin/plugins/newsletter', 'content'),
            group: undefined,
        } as unknown as VersoNavItem;

        expect(groupNavItems([loose])[0].group).toBe('content');
    });
});

describe('activeNavKey', () => {
    it('matches the exact path', () => {
        expect(activeNavKey(nav, '/admin/menus')).toBe('menus');
    });

    it('matches child pages', () => {
        expect(activeNavKey(nav, '/admin/entries/post/12/edit')).toBe('posts');
    });

    it('does not treat the dashboard as the parent of every page', () => {
        expect(activeNavKey(nav, '/admin/unknown-page')).toBeNull();
    });

    it('marks the dashboard only on its own path', () => {
        expect(activeNavKey(nav, '/admin')).toBe('dashboard');
        expect(activeNavKey(nav, '/admin/')).toBe('dashboard');
    });

    it('ignores the query string and the hash', () => {
        expect(activeNavKey(nav, '/admin/redirects?page=2#list')).toBe(
            'redirects',
        );
    });

    it('does not match a path that only starts with the same letters', () => {
        expect(activeNavKey(nav, '/admin/menus-archive')).toBeNull();
    });

    it('prefers the longest matching link', () => {
        const withChild = [
            ...nav,
            item('menu-locations', '/admin/menus/locations', 'site'),
        ];

        expect(activeNavKey(withChild, '/admin/menus/locations/footer')).toBe(
            'menu-locations',
        );
    });
});
