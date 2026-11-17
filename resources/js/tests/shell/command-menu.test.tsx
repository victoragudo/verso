import {
    act,
    fireEvent,
    render,
    renderHook,
    screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    CommandMenu,
    useCommandShortcut,
} from '@/components/verso/shell/command-menu';
import type { VersoNavItem } from '@/types';
import { resetPageProps, router, setPageProps } from '@/tests/mocks/inertia';

vi.mock(
    '@inertiajs/react',
    async () => (await import('@/tests/mocks/inertia')).inertiaMock,
);

vi.mock('@/routes/profile', () => ({
    edit: () => ({ url: '/settings/profile', method: 'get' }),
}));

const nav: VersoNavItem[] = [
    {
        key: 'dashboard',
        label: 'Dashboard',
        href: '/admin',
        icon: 'dashboard',
        group: 'main',
    },
    {
        key: 'entries.post',
        label: 'Posts',
        href: '/admin/entries/post',
        icon: 'posts',
        group: 'content',
    },
    {
        key: 'entries.page',
        label: 'Pages',
        href: '/admin/entries/page',
        icon: 'pages',
        group: 'content',
    },
    {
        key: 'media',
        label: 'Media',
        href: '/admin/media',
        icon: 'media',
        group: 'content',
    },
    {
        key: 'menus',
        label: 'Menus',
        href: '/admin/menus',
        icon: 'menus',
        group: 'site',
    },
    {
        key: 'settings.general',
        label: 'General',
        href: '/admin/settings',
        icon: 'settings',
        group: 'settings',
    },
];

function renderMenu() {
    const onOpenChange = vi.fn<(open: boolean) => void>();

    render(<CommandMenu open onOpenChange={onOpenChange} />);

    return { onOpenChange, input: screen.getByRole('combobox') };
}

const optionLabels = () =>
    screen.queryAllByRole('option').map((option) => option.textContent);

beforeEach(() => setPageProps({ versoNav: nav }));

afterEach(() => resetPageProps());

describe('CommandMenu', () => {
    it('lists every page the user can see plus the profile', () => {
        renderMenu();

        expect(optionLabels()).toEqual([
            'Dashboard',
            'Posts',
            'Pages',
            'Media',
            'Menus',
            'General',
            'Your profile',
        ]);
    });

    it('shows a section label above each group', () => {
        renderMenu();

        ['General', 'Content', 'Site', 'Settings', 'Account'].forEach(
            (label) => {
                expect(
                    screen.getAllByText(label, { selector: 'p' }),
                ).toHaveLength(1);
            },
        );
    });

    it('filters by label without caring about case', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'MEDIA');

        expect(optionLabels()).toEqual(['Media']);
    });

    it('filters by section name too', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'content');

        expect(optionLabels()).toEqual(['Posts', 'Pages', 'Media']);
    });

    it('matches part of a word', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'ag');

        expect(optionLabels()).toEqual(['Pages']);
    });

    it('ignores spaces around the query', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, '  menus  ');

        expect(optionLabels()).toEqual(['Menus']);
    });

    it('finds the profile in the account section', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'account');

        expect(optionLabels()).toEqual(['Your profile']);
    });

    it('says when nothing matches', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'invoices');

        expect(optionLabels()).toEqual([]);
        expect(screen.getByText('No pages match “invoices”.')).toBeVisible();
    });

    it('marks the first result as active after each change', async () => {
        const { input } = renderMenu();

        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        await userEvent.type(input, 'p');

        expect(screen.getAllByRole('option')[0]).toHaveAttribute(
            'aria-selected',
            'true',
        );
        expect(input).toHaveAttribute(
            'aria-activedescendant',
            `verso-command-${'entries.post'}`,
        );
    });

    it('moves the active result with the arrow keys and wraps around', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'content');

        fireEvent.keyDown(input, { key: 'ArrowDown' });
        expect(input).toHaveAttribute(
            'aria-activedescendant',
            'verso-command-entries.page',
        );

        fireEvent.keyDown(input, { key: 'ArrowDown' });
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        expect(input).toHaveAttribute(
            'aria-activedescendant',
            'verso-command-entries.post',
        );

        fireEvent.keyDown(input, { key: 'ArrowUp' });
        expect(input).toHaveAttribute(
            'aria-activedescendant',
            'verso-command-media',
        );
    });

    it('opens the active result with Enter and closes', async () => {
        const { input, onOpenChange } = renderMenu();

        await userEvent.type(input, 'set');
        fireEvent.keyDown(input, { key: 'Enter' });

        expect(router.visit).toHaveBeenCalledWith('/admin/settings');
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('does nothing on Enter when nothing matches', async () => {
        const { input } = renderMenu();

        await userEvent.type(input, 'invoices');
        fireEvent.keyDown(input, { key: 'Enter' });

        expect(router.visit).not.toHaveBeenCalled();
    });

    it('opens a result on click', async () => {
        renderMenu();

        await userEvent.click(screen.getByRole('option', { name: 'Menus' }));

        expect(router.visit).toHaveBeenCalledWith('/admin/menus');
    });

    it('opens the profile page', async () => {
        renderMenu();

        await userEvent.click(
            screen.getByRole('option', { name: 'Your profile' }),
        );

        expect(router.visit).toHaveBeenCalledWith('/settings/profile');
    });

    it('clears the query when it closes', async () => {
        const onOpenChange = vi.fn();
        const { rerender } = render(
            <CommandMenu open onOpenChange={onOpenChange} />,
        );

        await userEvent.type(screen.getByRole('combobox'), 'media');
        await userEvent.keyboard('{Escape}');

        expect(onOpenChange).toHaveBeenCalledWith(false);

        rerender(<CommandMenu open={false} onOpenChange={onOpenChange} />);
        rerender(<CommandMenu open onOpenChange={onOpenChange} />);

        expect(screen.getByRole('combobox')).toHaveValue('');
        expect(optionLabels()).toHaveLength(7);
    });

    it('shows only the profile when the user has no nav items', () => {
        setPageProps({ versoNav: [] });

        renderMenu();

        expect(optionLabels()).toEqual(['Your profile']);
    });
});

describe('useCommandShortcut', () => {
    it.each([
        ['Cmd+K', { metaKey: true }],
        ['Ctrl+K', { ctrlKey: true }],
    ])('opens with %s', (_, modifier) => {
        const onOpen = vi.fn();
        renderHook(() => useCommandShortcut(onOpen));

        const event = new KeyboardEvent('keydown', {
            key: 'k',
            cancelable: true,
            ...modifier,
        });

        act(() => {
            window.dispatchEvent(event);
        });

        expect(onOpen).toHaveBeenCalledOnce();
        expect(event.defaultPrevented).toBe(true);
    });

    it('also works with caps lock on', () => {
        const onOpen = vi.fn();
        renderHook(() => useCommandShortcut(onOpen));

        fireEvent.keyDown(window, { key: 'K', metaKey: true });

        expect(onOpen).toHaveBeenCalledOnce();
    });

    it('ignores K without a modifier', () => {
        const onOpen = vi.fn();
        renderHook(() => useCommandShortcut(onOpen));

        fireEvent.keyDown(window, { key: 'k' });
        fireEvent.keyDown(window, { key: 'j', metaKey: true });

        expect(onOpen).not.toHaveBeenCalled();
    });

    it('stops listening after unmount', () => {
        const onOpen = vi.fn();
        const { unmount } = renderHook(() => useCommandShortcut(onOpen));

        unmount();
        fireEvent.keyDown(window, { key: 'k', metaKey: true });

        expect(onOpen).not.toHaveBeenCalled();
    });
});
